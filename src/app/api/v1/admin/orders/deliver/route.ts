import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { sendTransactionalEmail } from '@/lib/adapters';
import { fail, handleApiError, ok } from '@/lib/api-response';

const deliverSchema = z.object({
  orderId: z.string().min(1),
  channel: z.enum(['EMAIL', 'ZALO', 'ACCOUNT']),
  recipientEmail: z.string().trim().email('Email người nhận không hợp lệ').optional(),
  accountInfo: z.string().trim().min(3, 'Vui lòng nhập thông tin tài khoản hoặc hướng dẫn bàn giao').max(4000),
  saveToCustomerOrders: z.boolean().default(true),
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'admin:access')) {
      return fail('FORBIDDEN', 'Bạn không có quyền bàn giao đơn hàng.', 403);
    }

    const input = deliverSchema.parse(await req.json());
    const order = await db.order.findUnique({
      where: { id: input.orderId },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        items: { include: { product: { select: { id: true, title: true } } } },
      },
    });

    if (!order) return fail('NOT_FOUND', 'Không tìm thấy đơn hàng.', 404);

    // Save delivered credential into AccountStock so buyer sees it immediately in /orders ("Tài khoản đã mua")
    const shouldSaveToOrders = input.channel === 'ACCOUNT' || input.saveToCustomerOrders;
    let savedLines = 0;
    if (shouldSaveToOrders && order.items[0]) {
      const firstProductId = order.items[0].productId;
      const existingCount = await db.accountStock.count({
        where: { orderId: order.id, credential: input.accountInfo },
      });
      if (existingCount === 0) {
        await db.accountStock.create({
          data: {
            productId: firstProductId,
            credential: input.accountInfo,
            status: 'SOLD',
            orderId: order.id,
            buyerId: order.userId,
            deliveredAt: new Date(),
          },
        });
        savedLines = 1;
      }
    }

    let emailDelivery: { delivered: boolean; mode: string; messageId?: string; error?: string } | null = null;
    const targetEmail = input.recipientEmail || order.user.email;

    if (input.channel === 'EMAIL') {
      const itemsSummary = order.items.map((it) => `${it.productTitle} (×${it.quantity})`).join(', ');
      emailDelivery = await sendTransactionalEmail({
        to: targetEmail,
        subject: `[EduSpace] Bàn giao tài khoản đơn hàng ${order.orderCode}`,
        priority: 'transactional',
        html: `
          <p>Xin chào <strong>${escapeHtml(order.user.fullName)}</strong>,</p>
          <p>Cảm ơn bạn đã đặt mua <strong>${escapeHtml(itemsSummary)}</strong> (Mã đơn: <strong>${escapeHtml(order.orderCode)}</strong>).</p>
          <p><strong>Thông tin tài khoản / Hướng dẫn kích hoạt:</strong></p>
          <pre style="background:#F1F5F9;border:1px solid #CBD5E1;padding:14px;border-radius:10px;font-family:Consolas,monospace;font-size:13px;white-space:pre-wrap;color:#0F172A;">${escapeHtml(input.accountInfo)}</pre>
          <p style="margin-top:14px;">Bạn cũng có thể xem lại tài khoản bất kỳ lúc nào tại mục <a href="https://www.vhhedu.tech/orders" style="color:#4F46E5;font-weight:700;">Tài khoản đã mua</a>.</p>
          <p style="color:#475569;font-size:13px;">Cần hỗ trợ bảo hành, vui lòng nhắn qua Zalo hoặc phản hồi email này.</p>
        `,
      });

      if (!emailDelivery.delivered) {
        return fail(
          'EMAIL_SEND_FAILED',
          emailDelivery.error || 'Không thể gửi email bàn giao lúc này.',
          502
        );
      }
    }

    const channelLabel =
      input.channel === 'EMAIL'
        ? 'Gmail'
        : input.channel === 'ZALO'
        ? 'Zalo'
        : 'mục Tài khoản đã mua';
    const notifMsg =
      input.channel === 'ACCOUNT'
        ? `Admin đã bàn giao trực tiếp thông tin tài khoản cho đơn ${order.orderCode} vào mục Tài khoản đã mua (/orders). Nhấn vào đây để xem và sao chép ngay.`
        : `Admin đã gửi thông tin tài khoản cho đơn ${order.orderCode}. Kiểm tra ${input.channel === 'EMAIL' ? targetEmail : 'Zalo'} hoặc mục Tài khoản đã mua.`;

    await db.$transaction(async (tx) => {
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: `Đã bàn giao đơn ${order.orderCode} qua ${channelLabel}`,
          message: notifMsg,
          type: 'SUCCESS',
          actionUrl: '/orders',
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: `ADMIN_ORDER_DELIVERED_${input.channel}`,
          targetType: 'Order',
          targetId: order.id,
          metadata: {
            orderCode: order.orderCode,
            channel: input.channel,
            recipientEmail: input.channel === 'EMAIL' ? targetEmail : null,
            savedToCustomerOrders: shouldSaveToOrders,
            newLinesSaved: savedLines,
          },
        },
      });
    });

    return ok({
      delivered: true,
      channel: input.channel,
      orderCode: order.orderCode,
      recipientEmail: input.channel === 'EMAIL' ? targetEmail : null,
      emailMode: emailDelivery?.mode ?? null,
      savedToCustomerOrders: shouldSaveToOrders,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
