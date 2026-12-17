import { NextRequest } from 'next/server';
import { z } from 'zod';
import { RoleCode, UserStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const updateUserSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).optional(),
  roleCode: z
    .enum(['STUDENT', 'TEACHER', 'PARENT', 'CREATOR', 'SCHOOL', 'EDITOR', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN'])
    .optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'users:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền quản lý người dùng.', 403);
    }

    const users = await db.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        userRoles: { include: { role: true } },
        creditWallet: true,
        subscriptions: { where: { status: 'ACTIVE' }, take: 1, include: { plan: true } },
      },
    });

    return ok(
      users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        status: u.status,
        isSampleData: u.isSampleData,
        roles: u.userRoles.map((ur) => ur.role.code),
        creditBalance: u.creditWallet?.balance ?? 0,
        planTier: u.subscriptions[0]?.plan.tier ?? 'FREE',
        createdAt: u.createdAt,
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(actor.permissions, 'users:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền cập nhật người dùng.', 403);
    }

    const input = updateUserSchema.parse(await req.json());

    if (
      (input.roleCode === 'ADMIN' || input.roleCode === 'SUPER_ADMIN') &&
      !actor.roles.includes('SUPER_ADMIN')
    ) {
      return fail('FORBIDDEN', 'Chỉ Super Admin mới có quyền gán vai trò Admin hoặc Super Admin.', 403);
    }

    await db.$transaction(async (tx) => {
      if (input.status) {
        await tx.user.update({
          where: { id: input.userId },
          data: { status: input.status as UserStatus },
        });
        if (input.status === 'SUSPENDED') {
          await tx.session.deleteMany({ where: { userId: input.userId } });
        }
      }

      if (input.roleCode) {
        const role = await tx.role.findUniqueOrThrow({ where: { code: input.roleCode as RoleCode } });
        await tx.userRole.deleteMany({ where: { userId: input.userId, organizationId: null } });
        await tx.userRole.create({ data: { userId: input.userId, roleId: role.id } });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'ADMIN_USER_UPDATED',
          targetType: 'User',
          targetId: input.userId,
          metadata: { status: input.status, roleCode: input.roleCode },
        },
      });
    });

    return ok({ updated: true });
  } catch (err) {
    return handleApiError(err);
  }
}
