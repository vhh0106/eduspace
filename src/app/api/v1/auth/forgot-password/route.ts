import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { generateSecureToken, sha256 } from '@/lib/auth/password';
import { sendTransactionalEmail } from '@/lib/adapters';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

const forgotSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`forgot:${ip}`, 5, 60_000)) {
      return fail('RATE_LIMITED', 'Vui lòng chờ 1 phút trước khi gửi lại yêu cầu.', 429);
    }

    const input = forgotSchema.parse(await req.json());
    const user = await db.user.findUnique({ where: { email: input.email } });

    if (user && !user.deletedAt) {
      const rawToken = generateSecureToken(24);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await db.verificationToken.create({
        data: {
          email: user.email,
          tokenHash: sha256(rawToken),
          purpose: 'PASSWORD_RESET',
          expiresAt,
        },
      });

      const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${rawToken}`;
      await sendTransactionalEmail({
        to: user.email,
        subject: '[EduSpace] Yêu cầu đặt lại mật khẩu',
        html: `<p>Xin chào ${user.fullName},</p><p>Nhấn vào liên kết sau để đặt lại mật khẩu (hiệu lực 30 phút): <a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    }

    return ok({
      message: 'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.',
    });
  } catch (err) {
    return handleApiError(err);
  }
}
