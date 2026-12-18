import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PaymentProvider } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import {
  buildVietQrPaymentInfo,
  calculateCouponDiscount,
  getEffectiveUnitPrice,
  getWebhookSecret,
  signWebhookPayload,
} from '@/modules/ecommerce/billing';
import {
  formatOrderContactNote,
  isValidZaloPhone,
  normalizeZaloPhone,
} from '@/modules/ecommerce/zalo-helper';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createOrderSchema = z.object({
  provider: z
    .enum(['VIETQR', 'VNPAY', 'MOMO', 'ZALOPAY', 'BANK_TRANSFER', 'STRIPE', 'SANDBOX'])
    .default('VIETQR'),
  couponCode: z.string().trim().max(40).optional().nullable(),
  directProductSlug: z.string().trim().max(120).optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
  zaloPhone: z
    .string()
    .trim()
    .min(9, 'Vui lòng nhập số Zalo hợp lệ (10–11 chữ số) để Admin gửi tài khoản.')
    .max(20)
    .refine((val) => isValidZaloPhone(val), {
      message: 'Số Zalo không hợp lệ (VD: 0912345678).',
    }),
  note: z.string().trim().max(300).optional().nullable(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const [orders, entitlements, deliveredAccounts] = await Promise.all([
      db.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          items: true,
          payments: { orderBy: { createdAt: 'desc' }, take: 1 },
          accountStocks: { select: { id: true, credential: true, deliveredAt: true, product: { select: { title: true, warrantyLabel: true } } } },
        },
      }),
      db.entitlement.findMany({
        where: { userId: user.id, revokedAt: null },
        orderBy: { grantedAt: 'desc' },
        include: { product: { select: { title: true, slug: true, fileVersion: true } } },
      }),
      db.accountStock.findMany({
        where: { buyerId: user.id, status: 'SOLD' },
        orderBy: { deliveredAt: 'desc' },
        take: 100,
        include: { product: { select: { title: true, durationLabel: true, warrantyLabel: true } }, order: { select: { orderCode: true } } },
      }),
    ]);

    return ok({ orders, entitlements, deliveredAccounts });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để đặt hàng.', 401);

    const input = createOrderSchema.parse(await req.json());
    const formattedContactNote = formatOrderContactNote(normalizeZaloPhone(input.zaloPhone), input.note);

    let lineItems: Array<{ productId: string; title: string; unitPriceVnd: number; quantity: number }> = [];

    if (input.directProductSlug) {
      const p = await db.product.findUnique({ where: { slug: input.directProductSlug } });
      if (!p) return fail('NOT_FOUND', 'Sản phẩm không tồn tại.', 404);
      const qty = input.quantity || 1;
      lineItems = [{ productId: p.id, title: p.title, unitPriceVnd: getEffectiveUnitPrice(p, qty), quantity: qty }];
    } else {
      const cart = await db.cart.findUnique({
        where: { userId: user.id },
        include: { items: { include: { product: true } } },
      });
      if (!cart || cart.items.length === 0) {
        return fail('EMPTY_CART', 'Giỏ hàng đang trống.', 400);
      }
      lineItems = cart.items.map((it) => ({
        productId: it.productId,
        title: it.product.title,
        unitPriceVnd: getEffectiveUnitPrice(it.product, it.quantity),
        quantity: it.quantity,
      }));
    }

    const subtotalVnd = lineItems.reduce((sum, l) => sum + l.unitPriceVnd * l.quantity, 0);
    let discountVnd = 0;
    let couponId: string | null = null;

    if (input.couponCode && input.couponCode.trim()) {
      const coupon = await db.coupon.findUnique({
        where: { code: input.couponCode.trim().toUpperCase() },
      });
      if (!coupon) return fail('COUPON_NOT_FOUND', 'Mã giảm giá không tồn tại.', 404);
      const calc = calculateCouponDiscount(coupon, subtotalVnd);
      if (!calc.valid) return fail('COUPON_INVALID', calc.reason, 400);
      discountVnd = calc.discountVnd;
      couponId = coupon.id;
    }

    const totalVnd = Math.max(0, subtotalVnd - discountVnd);
    const orderCode = `EDU${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;

    const order = await db.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderCode,
          userId: user.id,
          couponId,
          subtotalVnd,
          discountVnd,
          totalVnd,
          status: 'PENDING',
          note: formattedContactNote,
          items: {
            create: lineItems.map((l) => ({
              productId: l.productId,
              productTitle: l.title,
              unitPriceVnd: l.unitPriceVnd,
              quantity: l.quantity,
              lineTotalVnd: l.unitPriceVnd * l.quantity,
            })),
          },
          payments: {
            create: {
              provider: input.provider as PaymentProvider,
              amountVnd: totalVnd,
              status: 'PENDING',
              idempotencyKey: `init-${orderCode}`,
            },
          },
        },
        include: { items: true },
      });

      if (!input.directProductSlug) {
        const cart = await tx.cart.findUnique({ where: { userId: user.id } });
        if (cart) {
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        }
      }

      return created;
    });

    const vietQr = buildVietQrPaymentInfo(order.orderCode, order.totalVnd);

    // In non-production environments ONLY, provide a signed sandbox webhook test payload
    let sandboxWebhookDemo: { payload: string; signature: string } | null = null;
    if (process.env.NEXT_PUBLIC_APP_ENV !== 'production' && process.env.VERCEL_ENV !== 'production') {
      const body = JSON.stringify({
        orderCode: order.orderCode,
        amountVnd: order.totalVnd,
        providerTxId: `SBX-${order.orderCode}`,
        idempotencyKey: `wh-${order.orderCode}`,
      });
      sandboxWebhookDemo = {
        payload: body,
        signature: signWebhookPayload(body, getWebhookSecret(input.provider)),
      };
    }

    return ok(
      {
        order,
        paymentInfo: vietQr,
        sandboxWebhookDemo,
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
