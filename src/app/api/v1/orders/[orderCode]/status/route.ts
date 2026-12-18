import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const { orderCode } = await context.params;
    const order = await db.order.findFirst({
      where: { orderCode, userId: user.id },
      include: {
        items: { include: { product: { select: { title: true, deliveryMode: true, warrantyLabel: true } } } },
        accountStocks: {
          orderBy: { deliveredAt: 'asc' },
          include: { product: { select: { title: true, warrantyLabel: true, durationLabel: true } } },
        },
      },
    });

    if (!order) return fail('NOT_FOUND', 'Không tìm thấy đơn hàng.', 404);

    return ok({
      orderCode: order.orderCode,
      status: order.status,
      paidAt: order.paidAt?.toISOString() ?? null,
      totalVnd: order.totalVnd,
      note: order.note,
      deliveredAccounts: order.accountStocks.map((a) => ({
        id: a.id,
        productTitle: a.product.title,
        warrantyLabel: a.product.warrantyLabel,
        durationLabel: a.product.durationLabel,
        credential: a.credential,
        deliveredAt: a.deliveredAt?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
