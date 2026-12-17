import { describe, expect, it } from 'vitest';
import {
  calculateCouponDiscount,
  fulfillPaidOrder,
  signWebhookPayload,
  verifyWebhookSignature,
} from '@/modules/ecommerce/billing';
import { db } from '@/lib/db';

describe('E-commerce — Coupon math & HMAC webhook security', () => {
  it('calculates percentage discount with max cap and rejects under-minimum orders', () => {
    const coupon = {
      discountType: 'PERCENT' as const,
      value: 20,
      minOrderVnd: 50000,
      maxDiscount: 50000,
      usageLimit: 100,
      usedCount: 0,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    };

    expect(calculateCouponDiscount(coupon, 40000).valid).toBe(false);
    const res1 = calculateCouponDiscount(coupon, 100000);
    expect(res1.valid && res1.discountVnd).toBe(20000);
    const res2 = calculateCouponDiscount(coupon, 500000);
    expect(res2.valid && res2.discountVnd).toBe(50000); // capped at maxDiscount
  });

  it('verifies HMAC-SHA256 webhook signatures strictly', () => {
    const body = JSON.stringify({ orderCode: 'EDU123', amountVnd: 49000 });
    const sig = signWebhookPayload(body, 'secret-key');
    expect(verifyWebhookSignature(body, sig, 'secret-key')).toBe(true);
    expect(verifyWebhookSignature(body, sig, 'wrong-key')).toBe(false);
    expect(verifyWebhookSignature(body + ' ', sig, 'secret-key')).toBe(false);
  });
});

describe('E-commerce — ACID Fulfillment & Idempotency (PostgreSQL)', () => {
  it('fulfills an AI Credit pack order atomically and ignores duplicate webhooks', async () => {
    const teacher = await db.user.findUniqueOrThrow({ where: { email: 'teacher@eduspace.local' } });
    const pack = await db.product.findUniqueOrThrow({ where: { slug: 'goi-nap-500-ai-credit' } });
    const beforeWallet = await db.creditWallet.findUniqueOrThrow({ where: { userId: teacher.id } });

    const code = `EDUTEST${Date.now().toString().slice(-6)}`;
    const order = await db.order.create({
      data: {
        orderCode: code,
        userId: teacher.id,
        subtotalVnd: 49000,
        discountVnd: 0,
        totalVnd: 49000,
        status: 'PENDING',
        items: {
          create: {
            productId: pack.id,
            productTitle: pack.title,
            unitPriceVnd: 49000,
            quantity: 1,
            lineTotalVnd: 49000,
          },
        },
        payments: {
          create: {
            provider: 'SANDBOX',
            amountVnd: 49000,
            status: 'PENDING',
            idempotencyKey: `init-${code}`,
          },
        },
      },
    });

    const first = await fulfillPaidOrder({
      orderCode: code,
      provider: 'SANDBOX',
      providerTxId: `TX-${code}`,
      amountVnd: 49000,
      idempotencyKey: `wh-${code}`,
    });
    expect(first.alreadyProcessed).toBe(false);

    // Replay the exact same webhook -> must be idempotent (no double credit!)
    const replay = await fulfillPaidOrder({
      orderCode: code,
      provider: 'SANDBOX',
      providerTxId: `TX-${code}`,
      amountVnd: 49000,
      idempotencyKey: `wh-${code}`,
    });
    expect(replay.alreadyProcessed).toBe(true);

    const afterWallet = await db.creditWallet.findUniqueOrThrow({ where: { userId: teacher.id } });
    expect(afterWallet.balance).toBe(beforeWallet.balance + 500);

    // Clean up test order & restore credit balance
    await db.$transaction(async (tx) => {
      await tx.creditTransaction.deleteMany({ where: { idempotencyKey: { startsWith: `credit-${order.id}` } } });
      await tx.creditWallet.update({ where: { userId: teacher.id }, data: { balance: beforeWallet.balance } });
      await tx.order.delete({ where: { id: order.id } });
    });
  });
});
