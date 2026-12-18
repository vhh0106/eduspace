export const DEFAULT_PLATFORM_FEE_PERCENT = 20;
export const MIN_PAYOUT_VND = 100_000;

export const CREATOR_LISTING_STEPS = [
  '1. Tải sản phẩm lên',
  '2. Nhập thông tin chi tiết',
  '3. Xác nhận bản quyền & quyền phân phối',
  '4. Thiết lập giá bán',
  '5. Gửi kiểm duyệt',
  '6. Quản trị viên phê duyệt',
  '7. Xuất bản lên Cửa hàng',
  '8. Ghi nhận đơn hàng tự động',
  '9. Tính hoa hồng (80% Creator / 20% Nền tảng)',
  '10. Đối soát doanh thu & Rút tiền',
] as const;

export const COMMUNITY_CATEGORIES = [
  'Phương pháp dạy học',
  'Chia sẻ giáo án & học liệu',
  'Ứng dụng AI trong giảng dạy',
  'STEAM & Dự án học sinh',
  'Quản lý lớp học & Chủ nhiệm',
  'Hỏi đáp kỹ thuật EduSpace',
] as const;

export function calculateCommissionSplit(
  grossVnd: number,
  platformFeePercent = DEFAULT_PLATFORM_FEE_PERCENT
): { grossVnd: number; platformFeePercent: number; platformFeeVnd: number; creatorNetVnd: number } {
  const safeGross = Math.max(0, Math.round(grossVnd));
  const clampedRate = Math.min(50, Math.max(0, Math.round(platformFeePercent)));
  const platformFeeVnd = Math.round((safeGross * clampedRate) / 100);
  const creatorNetVnd = safeGross - platformFeeVnd;
  return { grossVnd: safeGross, platformFeePercent: clampedRate, platformFeeVnd, creatorNetVnd };
}

export function computeCreatorBalance(
  commissions: Array<{ creatorNetVnd: number; status: string }>,
  payouts: Array<{ amountVnd: number; status: string }>
): {
  totalEarnedVnd: number;
  reservedOrPaidVnd: number;
  paidOutVnd: number;
  pendingPayoutVnd: number;
  availableBalanceVnd: number;
} {
  const totalEarnedVnd = commissions
    .filter((c) => c.status === 'EARNED')
    .reduce((sum, c) => sum + c.creatorNetVnd, 0);

  const paidOutVnd = payouts
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amountVnd, 0);

  const pendingPayoutVnd = payouts
    .filter((p) => p.status === 'PENDING' || p.status === 'APPROVED')
    .reduce((sum, p) => sum + p.amountVnd, 0);

  const reservedOrPaidVnd = paidOutVnd + pendingPayoutVnd;
  const availableBalanceVnd = Math.max(0, totalEarnedVnd - reservedOrPaidVnd);

  return {
    totalEarnedVnd,
    reservedOrPaidVnd,
    paidOutVnd,
    pendingPayoutVnd,
    availableBalanceVnd,
  };
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
