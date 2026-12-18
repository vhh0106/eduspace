import { randomBytes } from 'crypto';

export function generateShortCode(len = 6): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function generateAwardCode(): string {
  return `EDU-AWARD-${randomBytes(4).toString('hex').toUpperCase()}`;
}

/** Virtual Lab — Ohm's Law: I = U / R, P = U * I */
export function computeOhmLaw(voltageV: number, resistanceOhm: number) {
  const safeR = Math.max(0.5, resistanceOhm);
  const currentA = Math.round((voltageV / safeR) * 1000) / 1000;
  const powerW = Math.round(voltageV * currentA * 100) / 100;
  return { voltageV, resistanceOhm: safeR, currentA, powerW };
}

/** Virtual Lab — Simple Pendulum: T = 2 * pi * sqrt(L / g) */
export function computePendulumPeriod(lengthMeters: number, gravityMs2: number) {
  const safeL = Math.max(0.1, lengthMeters);
  const safeG = Math.max(0.5, gravityMs2);
  const periodSec = Math.round(2 * Math.PI * Math.sqrt(safeL / safeG) * 1000) / 1000;
  const frequencyHz = Math.round((1 / periodSec) * 1000) / 1000;
  return { lengthMeters: safeL, gravityMs2: safeG, periodSec, frequencyHz };
}

/** Virtual Lab — pH classification */
export function classifyPh(ph: number): { labelVi: string; nature: 'ACID' | 'NEUTRAL' | 'BASE'; colorHex: string } {
  const clamped = Math.min(14, Math.max(0, Math.round(ph * 10) / 10));
  if (clamped < 3) return { labelVi: 'Axit mạnh (làm quỳ tím hóa đỏ đậm)', nature: 'ACID', colorHex: '#DC2626' };
  if (clamped < 6.5) return { labelVi: 'Axit yếu (làm quỳ tím hóa hồng/cam)', nature: 'ACID', colorHex: '#F97316' };
  if (clamped <= 7.5) return { labelVi: 'Trung tính (Nước tinh khiết)', nature: 'NEUTRAL', colorHex: '#10B981' };
  if (clamped < 11) return { labelVi: 'Bazơ yếu (làm quỳ tím hóa xanh lam)', nature: 'BASE', colorHex: '#0284C7' };
  return { labelVi: 'Bazơ mạnh (làm quỳ tím hóa xanh tím đậm)', nature: 'BASE', colorHex: '#4F46E5' };
}

export const HELP_CENTER_FAQS = [
  {
    category: 'Tài khoản & Phân quyền',
    q: 'EduSpace hỗ trợ những vai trò tài khoản nào?',
    a: 'Hệ thống phân quyền RBAC 10 vai trò gồm: Guest, Student, Teacher, Parent, Creator, School, Editor, Moderator, Admin và Super Admin. Mỗi vai trò có Dashboard và phạm vi dữ liệu riêng biệt.',
  },
  {
    category: 'AI Giáo viên & AI Credit',
    q: 'AI Credit được tính như thế nào khi dùng 25 Công cụ AI và AI Chat With PDF?',
    a: 'Mỗi lượt tạo học liệu hoặc hỏi đáp tài liệu tiêu tốn 1–2 AI Credit, trừ nguyên tử trong PostgreSQL Transaction. Gói Free tặng 20 Credit/tháng, Basic 200 Credit, Pro 1.000 Credit và có thể mua thêm gói Credit tại Cửa hàng.',
  },
  {
    category: 'Lớp học & Phụ huynh',
    q: 'Phụ huynh có xem được thông tin của học sinh khác không?',
    a: 'Tuyệt đối không. Cổng Phụ huynh (/parent) chỉ trả về dữ liệu điểm danh, bảng điểm và khen thưởng của học sinh đã có liên kết trạng thái VERIFIED được xác minh ở phía máy chủ.',
  },
  {
    category: 'Trò chơi & Phòng PIN',
    q: 'Làm thế nào để tổ chức thi đấu mã PIN 6 số cho cả lớp?',
    a: 'Giáo viên vào /games → chọn hoặc tạo bộ câu hỏi → nhấn "Mở phòng PIN". Học sinh chỉ cần vào /join, nhập mã PIN 6 chữ số và tên hiển thị để tham gia ngay, không cần cài đặt ứng dụng.',
  },
  {
    category: 'Creator Marketplace & Thanh toán',
    q: 'Tỷ lệ hoa hồng khi giáo viên bán học liệu trên EduSpace là bao nhiêu?',
    a: 'Mặc định Content Creator hưởng 80% doanh thu ròng (phí nền tảng 20%). Hoa hồng được ghi nhận tự động ngay khi đơn hàng xác minh thanh toán và có thể rút khi số dư đạt từ 100.000đ.',
  },
  {
    category: 'Bảo mật & Dữ liệu trẻ em',
    q: 'EduSpace bảo vệ tâm lý và dữ liệu của học sinh như thế nào?',
    a: 'Trò chơi PIN cho phép tắt bảng xếp hạng công khai; không gian Học sinh (/student) chỉ hiển thị tiến bộ cá nhân; Triển lãm STEAM tự động chặn SĐT/email/mạng xã hội và bắt buộc giáo viên kiểm duyệt trước khi hiển thị.',
  },
] as const;
