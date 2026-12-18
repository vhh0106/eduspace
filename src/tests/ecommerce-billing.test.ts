import { describe, expect, it } from 'vitest';
import {
  calculateCouponDiscount,
  fulfillPaidOrder,
  getEffectiveUnitPrice,
  signWebhookPayload,
  verifyWebhookSignature,
} from '@/modules/ecommerce/billing';
import { db } from '@/lib/db';

describe('E-commerce — Coupon math, MMO bulk pricing & HMAC webhook security', () => {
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
    expect(res2.valid && res2.discountVnd).toBe(50000);
  });

  it('applies MMO bulk wholesale unit price when quantity >= bulkMinQty', () => {
    const gpt = { priceVnd: 120000, salePriceVnd: 90000, bulkMinQty: 3, bulkPriceVnd: 80000 };
    expect(getEffectiveUnitPrice(gpt, 1)).toBe(90000);
    expect(getEffectiveUnitPrice(gpt, 2)).toBe(90000);
    expect(getEffectiveUnitPrice(gpt, 3)).toBe(80000);
    expect(getEffectiveUnitPrice(gpt, 10)).toBe(80000);
  });

  it('verifies HMAC-SHA256 webhook signatures strictly', () => {
    const body = JSON.stringify({ orderCode: 'EDU123', amountVnd: 90000 });
    const sig = signWebhookPayload(body, 'secret-key');
    expect(verifyWebhookSignature(body, sig, 'secret-key')).toBe(true);
    expect(verifyWebhookSignature(body, sig, 'wrong-key')).toBe(false);
    expect(verifyWebhookSignature(body + ' ', sig, 'secret-key')).toBe(false);
  });

  it('normalizes, validates, and extracts Vietnamese Zalo phone numbers cleanly', async () => {
    const {
      normalizeZaloPhone,
      isValidZaloPhone,
      formatOrderContactNote,
      extractZaloPhoneFromNote,
      buildZaloChatUrl,
    } = await import('@/modules/ecommerce/zalo-helper');

    expect(normalizeZaloPhone('+84 912-345-678')).toBe('0912345678');
    expect(isValidZaloPhone('0912345678')).toBe(true);
    expect(isValidZaloPhone('12345')).toBe(false);

    const note = formatOrderContactNote('+84987654321', 'Email nâng cấp: khach@gmail.com');
    expect(note).toBe('Zalo: 0987654321 | Email nâng cấp: khach@gmail.com');
    expect(extractZaloPhoneFromNote(note)).toBe('0987654321');
    expect(buildZaloChatUrl('+84987654321')).toBe('https://zalo.me/0987654321');
  });
});

describe('E-commerce — ACID MMO Auto-Delivery & Idempotency (PostgreSQL)', () => {
  it('auto-dispenses AccountStock credentials atomically on verified payment and ignores duplicate webhooks', async () => {
    const buyer = await db.user.findUniqueOrThrow({ where: { email: 'teacher@eduspace.local' } });
    const product = await db.product.findUniqueOrThrow({ where: { slug: 'chatgpt-plus-kbh-1-thang' } });

    const cred1 = `test-mmo-${Date.now()}-1@demo.local | Pass123`;
    const cred2 = `test-mmo-${Date.now()}-2@demo.local | Pass456`;
    const stock1 = await db.accountStock.create({ data: { productId: product.id, credential: cred1, status: 'AVAILABLE' } });
    const stock2 = await db.accountStock.create({ data: { productId: product.id, credential: cred2, status: 'AVAILABLE' } });

    const code = `EDUMMO${Date.now().toString().slice(-6)}`;
    const totalVnd = 180000; // 2 x 90k
    const order = await db.order.create({
      data: {
        orderCode: code,
        userId: buyer.id,
        subtotalVnd: totalVnd,
        discountVnd: 0,
        totalVnd,
        status: 'PENDING',
        items: {
          create: {
            productId: product.id,
            productTitle: product.title,
            unitPriceVnd: 90000,
            quantity: 2,
            lineTotalVnd: totalVnd,
          },
        },
        payments: {
          create: {
            provider: 'VIETQR',
            amountVnd: totalVnd,
            status: 'PENDING',
            idempotencyKey: `init-${code}`,
          },
        },
      },
    });

    const first = await fulfillPaidOrder({
      orderCode: code,
      provider: 'VIETQR',
      providerTxId: `SEPAY-${code}`,
      amountVnd: totalVnd,
      idempotencyKey: `wh-${code}`,
    });
    expect(first.alreadyProcessed).toBe(false);
    expect(first.deliveredCount).toBe(2);

    // Replay the exact same webhook -> must be idempotent (never double-dispense stock!)
    const replay = await fulfillPaidOrder({
      orderCode: code,
      provider: 'VIETQR',
      providerTxId: `SEPAY-${code}`,
      amountVnd: totalVnd,
      idempotencyKey: `wh-${code}`,
    });
    expect(replay.alreadyProcessed).toBe(true);

    const dispensed = await db.accountStock.findMany({ where: { orderId: order.id } });
    expect(dispensed).toHaveLength(2);
    expect(dispensed.every((s) => s.status === 'SOLD' && s.buyerId === buyer.id)).toBe(true);

    // Clean up test order & stock
    await db.$transaction(async (tx) => {
      await tx.accountStock.deleteMany({ where: { id: { in: [stock1.id, stock2.id] } } });
      await tx.order.delete({ where: { id: order.id } });
    });
  });
});
