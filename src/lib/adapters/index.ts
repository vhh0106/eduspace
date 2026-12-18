export interface IntegrationStatus {
  key: string;
  label: string;
  configured: boolean;
  mode: 'LIVE' | 'SANDBOX_ADAPTER';
  requiredEnv: string[];
}

export function getExternalIntegrationsStatus(): IntegrationStatus[] {
  return [
    {
      key: 'gemini',
      label: 'Google Gemini API (25 Công cụ AI)',
      configured: Boolean(process.env.GEMINI_API_KEY),
      mode: process.env.GEMINI_API_KEY ? 'LIVE' : 'SANDBOX_ADAPTER',
      requiredEnv: ['GEMINI_API_KEY'],
    },
    {
      key: 'r2',
      label: 'Cloudflare R2 Storage (vhhedu.tech)',
      configured: Boolean(
        process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
      ),
      mode:
        process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
          ? 'LIVE'
          : 'SANDBOX_ADAPTER',
      requiredEnv: ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME'],
    },
    {
      key: 'email',
      label: 'Email Service (Resend / SMTP)',
      configured: Boolean(process.env.RESEND_API_KEY),
      mode: process.env.RESEND_API_KEY ? 'LIVE' : 'SANDBOX_ADAPTER',
      requiredEnv: ['RESEND_API_KEY', 'EMAIL_FROM'],
    },
    {
      key: 'payments',
      label: 'Cổng thanh toán (VietQR / VNPay / MoMo / Stripe)',
      configured: Boolean(
        process.env.VNPAY_TMN_CODE ||
          process.env.MOMO_PARTNER_CODE ||
          process.env.STRIPE_SECRET_KEY ||
          process.env.VIETQR_ACCOUNT_NO
      ),
      mode:
        process.env.VNPAY_TMN_CODE ||
        process.env.MOMO_PARTNER_CODE ||
        process.env.STRIPE_SECRET_KEY ||
        process.env.VIETQR_ACCOUNT_NO
          ? 'LIVE'
          : 'SANDBOX_ADAPTER',
      requiredEnv: ['VIETQR_ACCOUNT_NO', 'VNPAY_TMN_CODE', 'MOMO_PARTNER_CODE', 'STRIPE_SECRET_KEY'],
    },
    {
      key: 'google_oauth',
      label: 'Đăng nhập Google (Google OAuth 2.0)',
      configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      mode:
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
          ? 'LIVE'
          : 'SANDBOX_ADAPTER',
      requiredEnv: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    },
  ];
}

function wrapBrandedEmailHtml(subject: string, innerHtml: string): string {
  if (/^\s*<!doctype|^\s*<html/i.test(innerHtml)) return innerHtml;
  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${subject}</title></head>
<body style="margin:0;padding:24px 12px;background:#F8FAFC;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
    <tr>
      <td style="padding:20px 28px;background:linear-gradient(120deg,#3730A3 0%,#4F46E5 55%,#0891B2 100%);color:#FFFFFF;">
        <div style="font-size:20px;font-weight:800;letter-spacing:-0.4px;">EduSpace <span style="color:#FDE68A;">✦</span></div>
        <div style="font-size:12px;opacity:0.9;margin-top:2px;">Hệ sinh thái Giáo dục Số Toàn diện • vhhedu.tech</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:14px;line-height:1.65;color:#1E293B;">
        ${innerHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
        <div><strong>EduSpace Education Technology</strong> · <a href="https://www.vhhedu.tech" style="color:#4F46E5;text-decoration:none;">www.vhhedu.tech</a></div>
        <div style="margin-top:4px;">Hỗ trợ: support@vhhedu.tech · Email được gửi tự động từ hệ thống EduSpace.</div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  priority?: 'transactional' | 'broadcast';
}): Promise<{ delivered: boolean; mode: 'LIVE' | 'SANDBOX_ADAPTER'; messageId?: string; error?: string }> {
  if (!process.env.RESEND_API_KEY) {
    console.info(`[Email Sandbox Adapter] To=${params.to} | Subject=${params.subject}`);
    return { delivered: true, mode: 'SANDBOX_ADAPTER' };
  }

  // Zero-Cost Hard Guardrail: never exceed Resend 100/day or 3,000/month Free Tier
  const { checkAndConsumeEmailQuota } = await import('@/lib/quota-guard');
  const quota = await checkAndConsumeEmailQuota({ priority: params.priority ?? 'transactional' });
  if (!quota.allowed) {
    return {
      delivered: false,
      mode: 'LIVE',
      error: quota.reason || 'Đã đạt trần bảo vệ 0đ của Resend Email.',
    };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'EduSpace <no-reply@vhhedu.tech>',
      to: [params.to],
      subject: params.subject,
      html: wrapBrandedEmailHtml(params.subject, params.html),
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
  if (!res.ok) {
    return {
      delivered: false,
      mode: 'LIVE',
      error: body.message || `Resend HTTP ${res.status}`,
    };
  }
  return { delivered: true, mode: 'LIVE', messageId: body.id };
}
