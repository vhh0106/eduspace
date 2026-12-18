import { NextRequest } from 'next/server';
import { z } from 'zod';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const updateOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(['CANCELLED', 'REFUNDED']),
  note: z.string().trim().max(400).optional(),
});

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401), user: null };
  if (!hasPermission(user.permissions, 'admin:access')) {
    return { error: fail('FORBIDDEN', 'Bạn không có quyền quản trị đơn hàng.', 403), user: null };
  }
  return { error: null, user };
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const orders = await db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { email: true, fullName: true } },
        items: true,
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
        coupon: { select: { code: true } },
      },
    });
    return ok(orders);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = updateOrderSchema.parse(await req.json());
    const order = await db.order.findUnique({ where: { id: input.orderId } });
    if (!order) return fail('NOT_FOUND', 'Không tìm thấy đơn hàng.', 404);

    await db.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: input.status as OrderStatus,
          note: input.note || order.note,
        },
      });

      if (input.status === 'REFUNDED') {
        await tx.payment.updateMany({
          where: { orderId: order.id },
          data: { status: PaymentStatus.REFUNDED },
        });
        await tx.entitlement.updateMany({
          where: { orderId: order.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user!.id,
          action: `ADMIN_ORDER_${input.status}`,
          targetType: 'Order',
          targetId: order.id,
          metadata: { orderCode: order.orderCode, note: input.note ?? null },
        },
      });
    });

    return ok({ updated: true, orderId: order.id, status: input.status });
  } catch (err) {
    return handleApiError(err);
  }
}
