import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { resolveDefaultDashboard } from '@/lib/auth/rbac';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
      return fail('RATE_LIMITED', 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau 1 phút.', 429);
    }

    const body = await req.json();
    const input = loginSchema.parse(body);

    const user = await db.user.findUnique({
      where: { email: input.email },
      include: {
        userRoles: { include: { role: true } },
      },
    });

    if (!user || user.deletedAt || !verifyPassword(input.password, user.passwordHash)) {
      return fail('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.', 401);
    }

    if (user.status !== 'ACTIVE') {
      return fail('ACCOUNT_INACTIVE', 'Tài khoản hiện đang bị tạm khóa hoặc chưa kích hoạt.', 403);
    }

    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: 'AUTH_LOGIN',
        targetType: 'User',
        targetId: user.id,
        ipAddress: ip,
      },
    });

    await createSession(user.id, ip, req.headers.get('user-agent'));

    const roles = user.userRoles.map((ur) => ur.role.code);

    return ok({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
      redirectTo: resolveDefaultDashboard(roles),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
