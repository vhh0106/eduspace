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
      html: params.html,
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
