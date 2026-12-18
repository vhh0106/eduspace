import crypto from 'crypto';
import type { Coupon, PaymentProvider } from '@prisma/client';
import { db } from '@/lib/db';

export function getEffectivePrice(p: { priceVnd: number; salePriceVnd: number | null }): number {
  if (p.salePriceVnd !== null && p.salePriceVnd >= 0 && p.salePriceVnd < p.priceVnd) {
    return p.salePriceVnd;
  }
  return p.priceVnd;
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
 * MUST ONLY be invoked after cryptographic webhook verification or verified admin approval.
 */
export async function fulfillPaidOrder(params: {
  orderCode: string;
  provider: PaymentProvider;
  providerTxId: string;
  amountVnd: number;
  idempotencyKey: string;
  rawPayload?: Record<string, unknown>;
}) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderCode: params.orderCode },
      include: {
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
      return { orderId: order.id, orderCode: order.orderCode, alreadyProcessed: true };
    }

    // Mark payment verified (upsert by idempotencyKey)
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

    // Fulfill each line item atomically
    for (const item of order.items) {
      const product = item.product;
      await tx.product.update({
        where: { id: product.id },
        data: { soldCount: { increment: item.quantity } },
      });

      // 1. Digital / Bundle -> Entitlement with License Key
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

      // 1b. Creator Marketplace Commission (idempotent per orderItemId)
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

      // 2. Plan Upgrade -> Activate Subscription
      if (product.productType === 'PLAN' && product.planTierGrant) {
        const plan = await tx.plan.findUnique({ where: { tier: product.planTierGrant } });
        if (plan) {
          await tx.subscription.updateMany({
            where: { userId: order.userId, status: 'ACTIVE' },
            data: { status: 'CANCELED' },
          });
          const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 * item.quantity);
          await tx.subscription.create({
            data: {
              userId: order.userId,
              planId: plan.id,
              status: 'ACTIVE',
              currentPeriodStart: new Date(),
              currentPeriodEnd: end,
            },
          });
        }
      }

      // 3. AI Credits Grant (for CREDIT_PACK or PLAN)
      const totalCreditsToAdd = product.creditGrant * item.quantity;
      if (totalCreditsToAdd > 0) {
        const wallet = await tx.creditWallet.upsert({
          where: { userId: order.userId },
          update: { balance: { increment: totalCreditsToAdd } },
          create: { userId: order.userId, balance: totalCreditsToAdd },
        });
        await tx.creditTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'PURCHASE',
            amount: totalCreditsToAdd,
            balanceAfter: wallet.balance,
            reason: `Đơn hàng ${order.orderCode}: ${product.title}`,
            idempotencyKey: `credit-${order.id}-${item.id}`,
          },
        });
      }
    }

    await tx.notification.create({
      data: {
        userId: order.userId,
        title: `Thanh toán thành công đơn ${order.orderCode}`,
        message: 'Quyền tải học liệu số, gói thành viên hoặc AI Credit đã được kích hoạt tự động.',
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
        },
      },
    });

    return { orderId: order.id, orderCode: order.orderCode, alreadyProcessed: false };
  });
}
