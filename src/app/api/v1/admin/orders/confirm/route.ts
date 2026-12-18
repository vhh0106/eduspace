import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PaymentProvider } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fulfillPaidOrder } from '@/modules/ecommerce/billing';
import { sendTransactionalEmail } from '@/lib/adapters';
import { fail, handleApiError, ok } from '@/lib/api-response';

const confirmSchema = z.object({
  orderCode: z.string().trim().min(4),
  bankRef: z.string().trim().min(2).max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!user.roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r))) {
      return fail('FORBIDDEN', 'Chỉ quản trị viên mới có quyền xác nhận chuyển khoản thủ công.', 403);
    }

    const input = confirmSchema.parse(await req.json());
    const order = await db.order.findUnique({
      where: { orderCode: input.orderCode },
      include: { user: { select: { email: true, fullName: true } } },
    });
    if (!order) return fail('NOT_FOUND', 'Không tìm thấy đơn hàng.', 404);

    const txRef = input.bankRef || `ADMIN-${Date.now()}`;
    const result = await fulfillPaidOrder({
      orderCode: order.orderCode,
      provider: PaymentProvider.VIETQR,
      providerTxId: txRef,
      amountVnd: order.totalVnd,
      idempotencyKey: `admin-confirm-${order.orderCode}`,
      rawPayload: { confirmedBy: user.email, bankRef: txRef },
    });

    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: 'ORDER_PAYMENT_CONFIRMED_MANUAL',
        targetType: 'Order',
        targetId: order.id,
        metadata: { orderCode: order.orderCode, amountVnd: order.totalVnd, bankRef: txRef },
      },
    });

    const appUrl = (process.env.APP_URL || 'https://www.vhhedu.tech').replace(/\/$/, '');
    await sendTransactionalEmail({
      to: order.user.email,
      subject: `[EduSpace] Xác nhận thanh toán đơn hàng ${order.orderCode}`,
      html: `<h2>Cảm ơn ${order.user.fullName}!</h2><p>Đơn hàng <strong>${order.orderCode}</strong> (${order.totalVnd.toLocaleString('vi-VN')}đ) đã được xác nhận thanh toán thành công.</p><p>Quyền tải học liệu / AI Credit / Gói thành viên đã được kích hoạt tự động tại <a href="${appUrl}/orders">${appUrl}/orders</a>.</p>`,
    }).catch(() => {});

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
