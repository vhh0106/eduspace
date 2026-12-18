import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { sendTransactionalEmail } from '@/lib/adapters';
import { fail, handleApiError, ok } from '@/lib/api-response';

const emailSchema = z.object({
  mode: z.enum(['single', 'newsletter']).default('single'),
  to: z.string().trim().email('Email người nhận không hợp lệ').optional(),
  subject: z.string().trim().min(3, 'Tiêu đề email tối thiểu 3 ký tự').max(160),
  message: z.string().trim().min(5, 'Nội dung email tối thiểu 5 ký tự').max(8000),
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'admin:access')) {
      return fail('FORBIDDEN', 'Bạn không có quyền gửi email hệ thống.', 403);
    }

    const input = emailSchema.parse(await req.json());
    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
        <div style="background: #4f46e5; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
          <h2 style="margin: 0; font-size: 20px;">EduSpace — vhhedu.tech</h2>
        </div>
        <div style="border: 1px solid #e2e8f0; border-top: 0; padding: 24px; border-radius: 0 0 12px 12px; line-height: 1.65;">
          ${escapeHtml(input.message)}
          <hr style="margin: 24px 0; border: 0; border-top: 1px solid #e2e8f0;" />
          <p style="font-size: 12px; color: #64748b; margin: 0;">Email được gửi từ hệ thống quản trị EduSpace (vhhedu.tech).</p>
        </div>
      </div>
    `;

    let recipients: string[] = [];
    if (input.mode === 'single') {
      if (!input.to) return fail('BAD_REQUEST', 'Vui lòng nhập email người nhận.', 400);
      recipients = [input.to];
    } else {
      const subs = await db.newsletterSubscriber.findMany({
        select: { email: true },
        orderBy: { subscribedAt: 'desc' },
        take: 50,
      });
      recipients = subs.map((s) => s.email);
      if (recipients.length === 0) {
        return fail('EMPTY_RECIPIENTS', 'Chưa có người đăng ký bản tin nào trong hệ thống.', 400);
      }
    }

    let sentCount = 0;
    let lastError: string | undefined;
    let mode: 'LIVE' | 'SANDBOX_ADAPTER' = 'SANDBOX_ADAPTER';

    for (const email of recipients) {
      const result = await sendTransactionalEmail({
        to: email,
        subject: input.subject,
        html: htmlBody,
        priority: input.mode === 'newsletter' ? 'broadcast' : 'transactional',
      });
      mode = result.mode;
      if (result.delivered) {
        sentCount += 1;
      } else if (result.error) {
        lastError = result.error;
        if (result.error.includes('trần bảo vệ 0đ') || result.error.includes('dừng gửi bản tin')) {
          break;
        }
      }
    }

    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: input.mode === 'newsletter' ? 'ADMIN_EMAIL_BROADCAST' : 'ADMIN_EMAIL_SENT',
        targetType: 'Email',
        metadata: { recipientsCount: recipients.length, sentCount, subject: input.subject, mode },
      },
    });

    if (sentCount === 0) {
      return fail('EMAIL_DELIVERY_FAILED', lastError || 'Không thể gửi email qua Resend.', 502);
    }

    return ok({
      mode,
      totalRecipients: recipients.length,
      sentCount,
      failedCount: recipients.length - sentCount,
      lastError: lastError ?? null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
