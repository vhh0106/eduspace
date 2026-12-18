import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  calculateCommissionSplit,
  computeCreatorBalance,
  MIN_PAYOUT_VND,
  slugifyVietnamese,
} from '@/modules/creator/marketplace';

describe('Phase 10 — Content Creator Marketplace & Teacher Community', () => {
  it('calculates commission split, payout reconciliation, and Vietnamese slugs accurately', () => {
    expect(calculateCommissionSplit(100_000, 20)).toEqual({
      grossVnd: 100_000,
      platformFeePercent: 20,
      platformFeeVnd: 20_000,
      creatorNetVnd: 80_000,
    });

    const bal = computeCreatorBalance(
      [
        { creatorNetVnd: 80_000, status: 'EARNED' },
        { creatorNetVnd: 120_000, status: 'EARNED' },
        { creatorNetVnd: 50_000, status: 'REVERSED' },
      ],
      [
        { amountVnd: 50_000, status: 'PAID' },
        { amountVnd: 40_000, status: 'PENDING' },
        { amountVnd: 30_000, status: 'REJECTED' },
      ]
    );
    expect(bal).toEqual({
      totalEarnedVnd: 200_000,
      reservedOrPaidVnd: 90_000,
      paidOutVnd: 50_000,
      pendingPayoutVnd: 40_000,
      availableBalanceVnd: 110_000,
    });
    expect(bal.availableBalanceVnd).toBeGreaterThanOrEqual(MIN_PAYOUT_VND);
    expect(slugifyVietnamese('Học liệu Cô Minh Anh — Đề Toán 5')).toBe('hoc-lieu-co-minh-anh-de-toan-5');
  });

  it('persists Creator listing -> Shop product approval -> Commission -> Payout & Community discussion in PostgreSQL', async () => {
    const teacher = await db.user.findUnique({ where: { email: 'teacher@eduspace.local' } });
    expect(teacher).toBeTruthy();

    const suffix = Date.now().toString(36);
    const creator = await db.creatorProfile.upsert({
      where: { userId: teacher!.id },
      update: {},
      create: {
        userId: teacher!.id,
        slug: `test-creator-${suffix}`,
        displayName: 'Cô Minh Anh Studio',
        bankName: 'Vietcombank',
        bankAccountNo: '0123456789',
        bankAccountName: 'NGUYEN MINH ANH',
      },
    });

    let productId: string | null = null;
    let listingId: string | null = null;
    let payoutId: string | null = null;
    let topicId: string | null = null;

    try {
      // 1. Listing approved -> auto-created Product
      const product = await db.product.create({
        data: {
          slug: `creator-test-prod-${suffix}`,
          title: '[TEST] Bộ đề Toán 5 Creator',
          summary: 'Sản phẩm kiểm thử Creator Marketplace',
          productType: 'DIGITAL',
          categoryName: 'Phiếu học tập & Đề thi',
          priceVnd: 200_000,
        },
      });
      productId = product.id;

      const listing = await db.creatorListing.create({
        data: {
          creatorId: creator.id,
          productId: product.id,
          slug: `test-listing-${suffix}`,
          title: product.title,
          summary: product.summary,
          priceVnd: 200_000,
          ownershipConfirmed: true,
          status: 'APPROVED',
        },
      });
      listingId = listing.id;

      // 2. Commission split recorded (200k -> 40k platform / 160k creator)
      const split = calculateCommissionSplit(200_000, creator.platformFeePercent);
      const commission = await db.creatorCommission.create({
        data: {
          creatorId: creator.id,
          listingId: listing.id,
          orderItemId: `test-oi-${suffix}`,
          ...split,
          status: 'EARNED',
        },
      });
      expect(commission.creatorNetVnd).toBe(160_000);

      // 3. Payout request within available balance
      const payout = await db.creatorPayout.create({
        data: {
          creatorId: creator.id,
          amountVnd: 100_000,
          bankSnapshotJson: { bankName: 'Vietcombank', bankAccountNo: '0123456789' },
          status: 'PENDING',
        },
      });
      payoutId = payout.id;
      expect(payout.status).toBe('PENDING');

      // 4. Community Topic + Reply
      const topic = await db.communityTopic.create({
        data: {
          authorId: teacher!.id,
          slug: `test-topic-${suffix}`,
          category: 'Ứng dụng AI trong giảng dạy',
          title: '[TEST] Chia sẻ prompt tạo đề Toán 7',
          content: 'Nội dung chia sẻ kinh nghiệm thực tế khi dùng EduSpace AI.',
          tags: ['AI', 'Toán7'],
        },
      });
      topicId = topic.id;

      const reply = await db.communityReply.create({
        data: {
          topicId: topic.id,
          authorId: teacher!.id,
          content: 'Rất hữu ích, cảm ơn cô đã chia sẻ!',
        },
      });
      expect(reply.topicId).toBe(topic.id);
    } finally {
      if (topicId) await db.communityTopic.delete({ where: { id: topicId } }).catch(() => {});
      if (payoutId) await db.creatorPayout.delete({ where: { id: payoutId } }).catch(() => {});
      await db.creatorCommission.deleteMany({ where: { orderItemId: `test-oi-${suffix}` } });
      if (listingId) await db.creatorListing.delete({ where: { id: listingId } }).catch(() => {});
      if (productId) await db.product.delete({ where: { id: productId } }).catch(() => {});
    }
  });
});
