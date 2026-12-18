import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { runAiProvider, AiProviderError } from '@/modules/ai/provider';
import { getAiToolBySlug } from '@/modules/ai/tools-registry';
import { sendTransactionalEmail } from '@/lib/adapters';
import { isR2Configured } from '@/lib/storage/r2';
import { fail, handleApiError, ok } from '@/lib/api-response';

export const maxDuration = 30;

const testSchema = z.object({
  service: z.enum(['gemini', 'email', 'r2', 'payments']),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'admin:access')) {
      return fail('FORBIDDEN', 'Chỉ quản trị viên mới có quyền kiểm tra kết nối hệ thống.', 403);
    }

    const { service } = testSchema.parse(await req.json());

    if (service === 'gemini') {
      const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
      if (!hasKey) {
        return ok({
          service: 'gemini',
          ok: false,
          mode: 'SANDBOX_ADAPTER',
          message: 'Biến môi trường GEMINI_API_KEY chưa được cấu hình trên môi trường này.',
        });
      }
      const tool = getAiToolBySlug('chat')!;
      const t0 = Date.now();
      try {
        const res = await runAiProvider(tool, 'Trả lời đúng 1 câu ngắn xác nhận kết nối Gemini thành công.');
        return ok({
          service: 'gemini',
          ok: true,
          mode: res.provider,
          model: res.model,
          latencyMs: Date.now() - t0,
          message: `Kết nối thành công (${res.model}, ${Date.now() - t0}ms): ${res.outputText.slice(0, 140)}`,
        });
      } catch (err) {
        const msg = err instanceof AiProviderError ? err.message : err instanceof Error ? err.message : String(err);
        return ok({
          service: 'gemini',
          ok: false,
          mode: 'GEMINI_ERROR',
          latencyMs: Date.now() - t0,
          message: msg,
        });
      }
    }

    if (service === 'email') {
      const res = await sendTransactionalEmail({
        to: user.email,
        subject: '[EduSpace] Kiểm tra kết nối Resend Email thành công',
        html: `<p>Xin chào <strong>${user.fullName}</strong>,</p><p>Hệ thống gửi email Resend từ <code>${process.env.EMAIL_FROM || 'no-reply@vhhedu.tech'}</code> đang hoạt động bình thường.</p>`,
      });
      return ok({
        service: 'email',
        ok: res.delivered,
        mode: res.mode,
        message: res.delivered
          ? `Đã gửi email kiểm tra tới ${user.email} (${res.mode}${res.messageId ? ` · ID: ${res.messageId}` : ''}).`
          : `Gửi email thất bại: ${res.error || 'Lỗi không xác định'}`,
      });
    }

    if (service === 'r2') {
      const configured = isR2Configured();
      return ok({
        service: 'r2',
        ok: configured,
        mode: configured ? 'LIVE' : 'SANDBOX_ADAPTER',
        message: configured
          ? `Cloudflare R2 sẵn sàng — Bucket: ${process.env.R2_BUCKET_NAME}, CDN: ${process.env.R2_PUBLIC_URL || 'Signed URL'}.`
          : 'Thiếu biến môi trường Cloudflare R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).',
      });
    }

    // payments
    const bank = process.env.VIETQR_BANK_ID || '';
    const acc = process.env.VIETQR_ACCOUNT_NO || '';
    const name = process.env.VIETQR_ACCOUNT_NAME || '';
    const sepay = Boolean(process.env.SEPAY_API_KEY);
    return ok({
      service: 'payments',
      ok: Boolean(bank && acc),
      mode: bank && acc ? 'LIVE' : 'SANDBOX_ADAPTER',
      message:
        bank && acc
          ? `VietQR LIVE (${bank} · ${acc} · ${name}) • SePay Webhook: ${sepay ? 'Đã bật tự động' : 'Xác nhận thủ công'}.`
          : 'Chưa cấu hình VIETQR_BANK_ID / VIETQR_ACCOUNT_NO.',
    });
  } catch (err) {
    return handleApiError(err);
  }
}
