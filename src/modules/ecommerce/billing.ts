import crypto from 'crypto';
import type { Coupon, PaymentProvider } from '@prisma/client';
import { db } from '@/lib/db';

export function getEffectivePrice(p: { priceVnd: number; salePriceVnd: number | null }): number {
  if (p.salePriceVnd !== null && p.salePriceVnd >= 0 && p.salePriceVnd < p.priceVnd) {
    return p.salePriceVnd;
  }
  return p.priceVnd;
}

export function getEffectiveUnitPrice(
  p: {
    priceVnd: number;
    salePriceVnd: number | null;
    bulkMinQty?: number | null;
    bulkPriceVnd?: number | null;
  },
  quantity = 1
): number {
  const base = getEffectivePrice(p);
  if (
    p.bulkMinQty &&
    p.bulkPriceVnd &&
    p.bulkMinQty > 1 &&
    quantity >= p.bulkMinQty &&
    p.bulkPriceVnd > 0 &&
    p.bulkPriceVnd < base
  ) {
    return p.bulkPriceVnd;
  }
  return base;
}

export function calculateCouponDiscount(
  coupon: Pick<
    Coupon,
    'discountType' | 'value' | 'minOrderVnd' | 'maxDiscount' | 'usageLimit' | 'usedCount' | 'startsAt' | 'expiresAt' | 'isActive'
  >,
  subtotalVnd: number,
  now = new Date()
): { valid: true; discountVnd: number } | { valid: false; reason: string } {
  if (!coupon.isActive) return { valid: false, reason: 'Mã giảm giá hiện không hoạt động.' };
  if (coupon.startsAt && now < coupon.startsAt) return { valid: false, reason: 'Mã giảm giá chưa đến thời gian áp dụng.' };
  if (coupon.expiresAt && now > coupon.expiresAt) return { valid: false, reason: 'Mã giảm giá đã hết hạn.' };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if (subtotalVnd < coupon.minOrderVnd) {
    return {
      valid: false,
      reason: `Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN').format(coupon.minOrderVnd)}đ để áp dụng mã này.`,
    };
  }

  let discountVnd = 0;
  if (coupon.discountType === 'PERCENT') {
    discountVnd = Math.floor((subtotalVnd * coupon.value) / 100);
    if (coupon.maxDiscount !== null && discountVnd > coupon.maxDiscount) {
      discountVnd = coupon.maxDiscount;
    }
  } else {
    discountVnd = coupon.value;
  }

  discountVnd = Math.max(0, Math.min(discountVnd, subtotalVnd));
  return { valid: true, discountVnd };
}

export function getWebhookSecret(provider: string): string {
  const key = provider.toUpperCase();
  if (key === 'VNPAY' && process.env.VNPAY_HASH_SECRET) return process.env.VNPAY_HASH_SECRET;
  if (key === 'MOMO' && process.env.MOMO_SECRET_KEY) return process.env.MOMO_SECRET_KEY;
  if (key === 'STRIPE' && process.env.STRIPE_WEBHOOK_SECRET) return process.env.STRIPE_WEBHOOK_SECRET;
  return process.env.SESSION_SECRET || 'eduspace-dev-webhook-secret';
}

export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(payload, secret);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateLicenseKey(): string {
  const seg = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `EDU-${seg()}-${seg()}-${seg()}`;
}

export function buildVietQrPaymentInfo(orderCode: string, amountVnd: number) {
  const bankId = process.env.VIETQR_BANK_ID || '';
  const accountNo = process.env.VIETQR_ACCOUNT_NO || '';
  const accountName = process.env.VIETQR_ACCOUNT_NAME || 'EDUSPACE VHHEDU';
  const configured = Boolean(bankId && accountNo);

  const qrUrl = configured
    ? `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png?amount=${amountVnd}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(accountName)}`
    : null;

  return {
    configured,
    mode: configured ? ('LIVE' as const) : ('SANDBOX_ADAPTER' as const),
    bankId: bankId || 'MB (Sandbox)',
    accountNo: accountNo || 'CHUA_CAU_HINH_VIETQR',
    accountName,
    transferContent: orderCode,
    amountVnd,
    qrUrl,
  };
}

/**
 * Atomic, idempotent server-side order fulfillment.
 * Auto-dispenses available MMO AccountStock credentials for AUTO_STOCK products,
 * creates entitlements for digital files, and sends a branded delivery email.
 */
export async function fulfillPaidOrder(params: {
  orderCode: string;
  provider: PaymentProvider;
  providerTxId: string;
  amountVnd: number;
  idempotencyKey: string;
  rawPayload?: Record<string, unknown>;
}) {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderCode: params.orderCode },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        items: { include: { product: true } },
        payments: true,
      },
    });

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (order.totalVnd !== params.amountVnd) {
      throw new Error('AMOUNT_MISMATCH');
    }

    // Strict idempotency: already paid or payment already verified
    const existingVerified = await tx.payment.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (order.status === 'PAID' || existingVerified?.status === 'VERIFIED') {
      return {
        orderId: order.id,
        orderCode: order.orderCode,
        alreadyProcessed: true,
        deliveredCount: 0,
        buyerEmail: order.user.email,
        deliveredSummary: [] as Array<{ title: string; credentials: string[]; deliveryMode: string }>,
      };
    }

    // Mark payment verified
    const pendingPayment = order.payments.find((p) => p.status === 'PENDING');
    if (pendingPayment) {
      await tx.payment.update({
        where: { id: pendingPayment.id },
        data: {
          status: 'VERIFIED',
          provider: params.provider,
          providerTxId: params.providerTxId,
          idempotencyKey: params.idempotencyKey,
          rawPayload: (params.rawPayload ?? {}) as object,
          verifiedAt: new Date(),
        },
      });
    } else {
      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: params.provider,
          amountVnd: params.amountVnd,
          status: 'VERIFIED',
          providerTxId: params.providerTxId,
          idempotencyKey: params.idempotencyKey,
          rawPayload: (params.rawPayload ?? {}) as object,
          verifiedAt: new Date(),
        },
      });
    }

    // Mark order PAID
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'PAID', paidAt: new Date() },
    });

    if (order.couponId) {
      await tx.coupon.update({
        where: { id: order.couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    let deliveredCount = 0;
    const deliveredSummary: Array<{ title: string; credentials: string[]; deliveryMode: string }> = [];

    // Fulfill each line item atomically
    for (const item of order.items) {
      const product = item.product;
      await tx.product.update({
        where: { id: product.id },
        data: { soldCount: { increment: item.quantity } },
      });

      // 1. MMO Auto-Delivery AccountStock Dispense
      if (product.deliveryMode === 'AUTO_STOCK') {
        const availableRows = await tx.accountStock.findMany({
          where: { productId: product.id, status: 'AVAILABLE' },
          orderBy: { createdAt: 'asc' },
          take: item.quantity,
        });

        const dispensedCredentials: string[] = [];
        for (const stockRow of availableRows) {
          await tx.accountStock.update({
            where: { id: stockRow.id },
            data: {
              status: 'SOLD',
              orderId: order.id,
              buyerId: order.userId,
              deliveredAt: new Date(),
            },
          });
          dispensedCredentials.push(stockRow.credential);
          deliveredCount++;
        }

        // Sync cached stockCount with real remaining AVAILABLE rows
        const remainingStock = await tx.accountStock.count({
          where: { productId: product.id, status: 'AVAILABLE' },
        });
        await tx.product.update({
          where: { id: product.id },
          data: { stockCount: remainingStock },
        });

        deliveredSummary.push({
          title: product.title,
          credentials: dispensedCredentials,
          deliveryMode: 'AUTO_STOCK',
        });
      } else if (product.deliveryMode === 'UPGRADE_OWNER') {
        deliveredSummary.push({
          title: product.title,
          credentials: [],
          deliveryMode: 'UPGRADE_OWNER',
        });
      }

      // 2. Digital / Bundle -> Entitlement with License Key
      if (product.productType === 'DIGITAL' || product.productType === 'BUNDLE') {
        await tx.entitlement.upsert({
          where: {
            userId_productId_orderId: {
              userId: order.userId,
              productId: product.id,
              orderId: order.id,
            },
          },
          update: {},
          create: {
            userId: order.userId,
            productId: product.id,
            orderId: order.id,
            licenseKey: generateLicenseKey(),
            fileVersion: product.fileVersion,
            maxDownloads: product.maxDownloads,
          },
        });
      }

      // 3. Creator Marketplace Commission (idempotent per orderItemId)
      const creatorListing = await tx.creatorListing.findUnique({
        where: { productId: product.id },
        include: { creator: true },
      });
      if (creatorListing && item.lineTotalVnd > 0) {
        const feePercent = creatorListing.creator.platformFeePercent;
        const platformFeeVnd = Math.round((item.lineTotalVnd * feePercent) / 100);
        const creatorNetVnd = item.lineTotalVnd - platformFeeVnd;
        await tx.creatorCommission.upsert({
          where: { orderItemId: item.id },
          update: {},
          create: {
            creatorId: creatorListing.creatorId,
            listingId: creatorListing.id,
            orderId: order.id,
            orderItemId: item.id,
            grossVnd: item.lineTotalVnd,
            platformFeePercent: feePercent,
            platformFeeVnd,
            creatorNetVnd,
            status: 'EARNED',
          },
        });
      }
    }

    await tx.notification.create({
      data: {
        userId: order.userId,
        title: `Thanh toán thành công đơn ${order.orderCode}`,
        message:
          deliveredCount > 0
            ? `Hệ thống đã tự động giao ${deliveredCount} tài khoản/key vào mục Đơn hàng của bạn.`
            : 'Đơn hàng đã xác minh thành công. Admin đang tiến hành nâng cấp chính chủ / bàn giao trong 5–15 phút.',
        type: 'SUCCESS',
        actionUrl: '/orders',
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: order.userId,
        action: 'ORDER_PAID_VERIFIED',
        targetType: 'Order',
        targetId: order.id,
        metadata: {
          orderCode: order.orderCode,
          provider: params.provider,
          amountVnd: params.amountVnd,
          providerTxId: params.providerTxId,
          deliveredCount,
        },
      },
    });

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      alreadyProcessed: false,
      deliveredCount,
      buyerEmail: order.user.email,
      deliveredSummary,
    };
  });

  // Best-effort branded email delivery outside transaction
  if (!result.alreadyProcessed && process.env.RESEND_API_KEY && result.buyerEmail) {
    try {
      const { sendTransactionalEmail } = await import('@/lib/adapters');
      const itemBlocks = result.deliveredSummary
        .map((s) => {
          if (s.credentials.length > 0) {
            return `<p><strong>${s.title}</strong></p><pre style="background:#f1f5f9;padding:12px;border-radius:8px;font-size:13px;">${s.credentials.join('\n')}</pre>`;
          }
          return `<p><strong>${s.title}</strong> — Đã tiếp nhận yêu cầu nâng cấp chính chủ / bàn giao thủ công (xử lý trong 5–15 phút).</p>`;
        })
        .join('');

      await sendTransactionalEmail({
        to: result.buyerEmail,
        subject: `[EduSpace] Bàn giao đơn hàng ${result.orderCode}`,
        priority: 'transactional',
        html: `
          <p>Cảm ơn bạn đã mua hàng tại <strong>EduSpace AI &amp; MMO Store</strong>!</p>
          <p>Mã đơn hàng: <strong>${result.orderCode}</strong> · Trạng thái: <strong style="color:#059669;">ĐÃ THANH TOÁN</strong></p>
          ${itemBlocks || '<p>Vui lòng truy cập mục Đơn hàng để nhận sản phẩm.</p>'}
          <p><a href="https://www.vhhedu.tech/orders" style="display:inline-block;padding:10px 18px;background:#4F46E5;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;">Xem đơn hàng &amp; Sao chép tài khoản</a></p>
        `,
      });
    } catch {
      // Never fail paid order fulfillment if email hits quota
    }
  }

  return {
    orderId: result.orderId,
    orderCode: result.orderCode,
    alreadyProcessed: result.alreadyProcessed,
    deliveredCount: result.deliveredCount,
  };
}
