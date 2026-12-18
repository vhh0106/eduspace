import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { hashPassword, sha256 } from '@/lib/auth/password';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

const resetSchema = z.object({
  token: z.string().trim().min(10, 'Liên kết đặt lại mật khẩu không hợp lệ'),
  newPassword: z
    .string()
    .min(8, 'Mật khẩu mới cần ít nhất 8 ký tự')
    .max(128),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`reset:${ip}`, 8, 60_000)) {
      return fail('RATE_LIMITED', 'Thao tác quá nhanh. Vui lòng thử lại sau 1 phút.', 429);
    }

    const input = resetSchema.parse(await req.json());
    const tokenHash = sha256(input.token);

    const record = await db.verificationToken.findFirst({
      where: {
        tokenHash,
        purpose: 'PASSWORD_RESET',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!record) {
      return fail('INVALID_TOKEN', 'Liên kết đặt lại mật khẩu đã hết hạn hoặc không hợp lệ.', 400);
    }

    const user = await db.user.findUnique({ where: { email: record.email } });
    if (!user || user.deletedAt) {
      return fail('NOT_FOUND', 'Tài khoản không tồn tại.', 404);
    }

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(input.newPassword) },
      });
      await tx.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.session.deleteMany({ where: { userId: user.id } });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'PASSWORD_RESET_COMPLETED',
          targetType: 'User',
          targetId: user.id,
        },
      });
    });

    return ok({ message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.' });
  } catch (err) {
    return handleApiError(err);
  }
}
