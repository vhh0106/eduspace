import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PlanTier, RoleCode } from '@prisma/client';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { resolveDefaultDashboard } from '@/lib/auth/rbac';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';
import { sendTransactionalEmail } from '@/lib/adapters';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100),
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .regex(/[A-Za-z]/, 'Mật khẩu phải có ít nhất 1 chữ cái')
    .regex(/[0-9]/, 'Mật khẩu phải có ít nhất 1 chữ số'),
  role: z.enum(['TEACHER', 'STUDENT', 'PARENT', 'CREATOR', 'SCHOOL']).default('TEACHER'),
  schoolName: z.string().trim().max(150).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`register:${ip}`, 10, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn thao tác quá nhanh. Vui lòng thử lại sau 1 phút.', 429);
    }

    const body = await req.json();
    const input = registerSchema.parse(body);

    const existing = await db.user.findUnique({ where: { email: input.email } });
    if (existing) {
      return fail('EMAIL_EXISTS', 'Email này đã được đăng ký trong hệ thống.', 409);
    }

    const roleRecord = await db.role.findUnique({ where: { code: input.role as RoleCode } });
    if (!roleRecord) {
      return fail('ROLE_NOT_FOUND', 'Vai trò khởi tạo chưa được cấu hình.', 500);
    }

    const freePlan = await db.plan.findUnique({ where: { tier: PlanTier.FREE } });
    const passwordHash = hashPassword(input.password);

    const createdUser = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          fullName: input.fullName,
          passwordHash,
          profile: {
            create: {
              schoolName: input.schoolName || null,
            },
          },
          userRoles: {
            create: { roleId: roleRecord.id },
          },
          creditWallet: {
            create: {
              balance: freePlan?.aiCreditsMonth ?? 20,
              transactions: {
                create: {
                  type: 'GRANT',
                  amount: freePlan?.aiCreditsMonth ?? 20,
                  balanceAfter: freePlan?.aiCreditsMonth ?? 20,
                  reason: 'AI Credit khởi tạo gói Miễn phí',
                  idempotencyKey: `welcome-credit-${input.email}`,
                },
              },
            },
          },
          ...(freePlan
            ? {
                subscriptions: {
                  create: {
                    planId: freePlan.id,
                    status: 'ACTIVE',
                  },
                },
              }
            : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'AUTH_REGISTER',
          targetType: 'User',
          targetId: user.id,
          metadata: { role: input.role },
          ipAddress: ip,
        },
      });

      return user;
    });

    await createSession(createdUser.id, ip, req.headers.get('user-agent'));

    const appUrl = (process.env.APP_URL || 'https://www.vhhedu.tech').replace(/\/$/, '');
    await sendTransactionalEmail({
      to: createdUser.email,
      subject: 'Chào mừng bạn đến với EduSpace (vhhedu.tech)!',
      html: `<h2>Xin chào ${createdUser.fullName},</h2><p>Cảm ơn bạn đã đăng ký tài khoản trên <strong>EduSpace</strong>. Gói Miễn phí cùng 20 AI Credit đầu tiên đã sẵn sàng.</p><p>Truy cập ngay: <a href="${appUrl}/dashboard">${appUrl}/dashboard</a></p>`,
    }).catch(() => {});

    return ok(
      {
        id: createdUser.id,
        email: createdUser.email,
        fullName: createdUser.fullName,
        roles: [input.role],
        redirectTo: resolveDefaultDashboard([input.role as RoleCode]),
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
