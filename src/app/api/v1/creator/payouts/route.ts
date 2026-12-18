import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { computeCreatorBalance, MIN_PAYOUT_VND } from '@/modules/creator/marketplace';
import { fail, handleApiError, ok } from '@/lib/api-response';

const requestPayoutSchema = z.object({
  amountVnd: z.number().int().min(MIN_PAYOUT_VND, `Số tiền rút tối thiểu là ${MIN_PAYOUT_VND.toLocaleString('vi-VN')}đ`),
});

const processPayoutSchema = z.object({
  payoutId: z.string().min(1),
  decision: z.enum(['APPROVED', 'PAID', 'REJECTED']),
  adminNote: z.string().trim().max(400).optional(),
});

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'];

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const input = requestPayoutSchema.parse(await req.json());

    const result = await db.$transaction(async (tx) => {
      const creator = await tx.creatorProfile.findUnique({
        where: { userId: user.id },
        include: {
          commissions: { select: { creatorNetVnd: true, status: true } },
          payouts: { select: { amountVnd: true, status: true } },
        },
      });

      if (!creator) throw new Error('NO_CREATOR_PROFILE');
      if (!creator.bankName || !creator.bankAccountNo || !creator.bankAccountName) {
        throw new Error('MISSING_BANK_INFO');
      }

      const balance = computeCreatorBalance(creator.commissions, creator.payouts);
      if (input.amountVnd > balance.availableBalanceVnd) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      const payout = await tx.creatorPayout.create({
        data: {
          creatorId: creator.id,
          amountVnd: input.amountVnd,
          bankSnapshotJson: {
            bankName: creator.bankName,
            bankAccountNo: creator.bankAccountNo,
            bankAccountName: creator.bankAccountName,
          },
          status: 'PENDING',
        },
      });

      return { payout, remainingAvailableVnd: balance.availableBalanceVnd - input.amountVnd };
    });

    return ok(result, undefined, 201);
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'NO_CREATOR_PROFILE') {
        return fail('FORBIDDEN', 'Bạn chưa có hồ sơ Content Creator.', 403);
      }
      if (err.message === 'MISSING_BANK_INFO') {
        return fail('BAD_REQUEST', 'Vui lòng cập nhật thông tin tài khoản ngân hàng trước khi yêu cầu rút tiền.', 400);
      }
      if (err.message === 'INSUFFICIENT_BALANCE') {
        return fail('INSUFFICIENT_BALANCE', 'Số dư khả dụng không đủ cho yêu cầu rút tiền này.', 400);
      }
    }
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!user.roles.some((r) => ADMIN_ROLES.includes(r))) {
      return fail('FORBIDDEN', 'Chỉ quản trị viên mới có quyền phê duyệt đối soát & rút tiền.', 403);
    }

    const input = processPayoutSchema.parse(await req.json());
    const payout = await db.creatorPayout.findUnique({ where: { id: input.payoutId } });
    if (!payout) return fail('NOT_FOUND', 'Không tìm thấy yêu cầu rút tiền.', 404);

    const updated = await db.creatorPayout.update({
      where: { id: payout.id },
      data: {
        status: input.decision,
        adminNote: input.adminNote || null,
        processedById: user.id,
        processedAt: new Date(),
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
