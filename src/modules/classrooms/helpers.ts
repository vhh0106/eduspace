export const POSITIVE_BADGES = [
  { id: 'cham-chi', title: 'Chăm chỉ học tập', points: 10, emoji: '⭐' },
  { id: 'sang-tao', title: 'Ý tưởng sáng tạo', points: 15, emoji: '💡' },
  { id: 'hop-tac', title: 'Hợp tác nhóm tốt', points: 10, emoji: '🤝' },
  { id: 'tien-bo', title: 'Tiến bộ vượt bậc', points: 20, emoji: '🚀' },
  { id: 'giup-ban', title: 'Giúp đỡ bạn bè', points: 10, emoji: '💛' },
  { id: 'xuat-sac', title: 'Hoàn thành xuất sắc', points: 15, emoji: '🏆' },
] as const;

export function generateClassCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `EDU-${suffix}`;
}

export function computeWeightedAverage(
  grades: Array<{ score: number | null; coefficient: number }>
): number | null {
  let weightedSum = 0;
  let totalCoeff = 0;
  for (const g of grades) {
    if (typeof g.score === 'number' && Number.isFinite(g.score)) {
      const coeff = Math.max(1, g.coefficient || 1);
      weightedSum += g.score * coeff;
      totalCoeff += coeff;
    }
  }
  if (totalCoeff === 0) return null;
  return Math.round((weightedSum / totalCoeff) * 100) / 100;
}

export function computeAttendanceRate(records: Array<{ status: string }>): {
  total: number;
  present: number;
  late: number;
  absent: number;
  ratePercent: number;
} {
  const total = records.length;
  let present = 0;
  let late = 0;
  let absent = 0;
  for (const r of records) {
    if (r.status === 'PRESENT') present++;
    else if (r.status === 'LATE') late++;
    else absent++;
  }
  const attended = present + late;
  const ratePercent = total === 0 ? 100 : Math.round((attended / total) * 100);
  return { total, present, late, absent, ratePercent };
}
