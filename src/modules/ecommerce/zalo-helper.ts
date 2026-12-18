/**
 * Helpers for Vietnamese Zalo phone validation, structured order contact notes,
 * Zalo chat deep links, and MMO account delivery message templates.
 */

export function normalizeZaloPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '').trim();
  if (digits.startsWith('+84')) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('84') && digits.length >= 10 && digits.length <= 12) {
    return `0${digits.slice(2)}`;
  }
  return digits.replace(/\+/g, '');
}

export function isValidZaloPhone(raw: string): boolean {
  const normalized = normalizeZaloPhone(raw);
  return /^0[0-9]{9,10}$/.test(normalized);
}

export function formatOrderContactNote(zaloPhone: string, extraNote?: string | null): string {
  const normalized = normalizeZaloPhone(zaloPhone);
  const cleanExtra = (extraNote || '').trim();
  if (!cleanExtra) {
    return `Zalo: ${normalized}`;
  }
  // Avoid duplicating "Zalo:" if caller already included it
  if (/^zalo\s*:/i.test(cleanExtra)) {
    return cleanExtra;
  }
  return `Zalo: ${normalized} | ${cleanExtra}`;
}

export function extractZaloPhoneFromNote(note?: string | null): string | null {
  if (!note) return null;
  const tagged = note.match(/zalo\s*[:\-]?\s*(\+?84[0-9.\-\s]{8,12}|0[0-9.\-\s]{8,12})/i);
  if (tagged?.[1]) {
    const norm = normalizeZaloPhone(tagged[1]);
    if (isValidZaloPhone(norm)) return norm;
  }
  const anyPhone = note.match(/(?:\+?84|0)[0-9]{9,10}/);
  if (anyPhone?.[0]) {
    const norm = normalizeZaloPhone(anyPhone[0]);
    if (isValidZaloPhone(norm)) return norm;
  }
  return null;
}

export function buildZaloChatUrl(zaloPhone: string): string {
  return `https://zalo.me/${normalizeZaloPhone(zaloPhone)}`;
}

export function buildDeliveryMessageTemplate(params: {
  orderCode: string;
  customerName: string;
  itemsSummary: string;
  accountInfo: string;
  warrantyNote?: string;
}): string {
  const lines = [
    `[EduSpace — vhhedu.tech] Bàn giao đơn hàng ${params.orderCode}`,
    `Xin chào ${params.customerName},`,
    `Đơn hàng: ${params.itemsSummary}`,
    '',
    '📌 THÔNG TIN TÀI KHOẢN / KÍCH HOẠT:',
    params.accountInfo.trim() || '(Admin điền tài khoản tại đây)',
    '',
    params.warrantyNote?.trim() || '✅ Hỗ trợ bảo hành trực tiếp qua Zalo này hoặc email support@vhhedu.tech.',
    'Cảm ơn bạn đã tin tưởng EduSpace!',
  ];
  return lines.join('\n');
}
