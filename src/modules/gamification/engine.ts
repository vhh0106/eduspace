import type { Prisma, PrismaClient } from '@prisma/client';

type Tx = Prisma.TransactionClient | PrismaClient;

/** XP thresholds: level N requires 100 * N * (N - 1) / 2 * 2 = 100 * N * (N-1) total XP (L1=0, L2=200, L3=600, L4=1200 ...) */
export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return 100 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= xpRequiredForLevel(level + 1) && level < 100) level++;
  return level;
}

export function levelProgress(xp: number): { level: number; currentLevelXp: number; nextLevelXp: number; percent: number } {
  const level = levelFromXp(xp);
  const currentLevelXp = xpRequiredForLevel(level);
  const nextLevelXp = xpRequiredForLevel(level + 1);
  const span = nextLevelXp - currentLevelXp;
  const percent = span <= 0 ? 100 : Math.min(100, Math.round(((xp - currentLevelXp) / span) * 100));
  return { level, currentLevelXp, nextLevelXp, percent };
}

/** Child-safe streak: missing days resets streak to 1, never shames, never goes negative. */
export function computeNextStreak(
  lastActiveDate: string | null,
  todayKey: string,
  currentStreak: number
): { streakDays: number; changed: boolean } {
  if (lastActiveDate === todayKey) return { streakDays: Math.max(1, currentStreak), changed: false };
  if (!lastActiveDate) return { streakDays: 1, changed: true };
  const last = new Date(`${lastActiveDate}T00:00:00Z`).getTime();
  const today = new Date(`${todayKey}T00:00:00Z`).getTime();
  const diffDays = Math.round((today - last) / 86_400_000);
  if (diffDays === 1) return { streakDays: currentStreak + 1, changed: true };
  return { streakDays: 1, changed: true };
}

export const BADGE_CATALOG: Record<string, { title: string; emoji: string; description: string }> = {
  'first-steps': { title: 'Người khởi hành', emoji: '🌱', description: 'Bắt đầu hành trình học tập trên EduSpace' },
  'streak-3': { title: 'Chuỗi 3 ngày', emoji: '🔥', description: 'Học tập 3 ngày liên tiếp' },
  'streak-7': { title: 'Kiên trì 7 ngày', emoji: '🌟', description: 'Học tập 7 ngày liên tiếp' },
  'lesson-5': { title: 'Ham học hỏi', emoji: '📘', description: 'Hoàn thành 5 bài học' },
  'course-complete': { title: 'Hoàn thành khóa học', emoji: '🎓', description: 'Hoàn thành trọn vẹn một khóa học' },
  'steam-maker': { title: 'Nhà sáng chế nhí', emoji: '🛠️', description: 'Nộp sản phẩm STEAM đầu tiên' },
  'steam-showcase': { title: 'Tác phẩm triển lãm', emoji: '🏅', description: 'Sản phẩm STEAM được duyệt vào triển lãm' },
  'level-5': { title: 'Cấp độ 5', emoji: '🚀', description: 'Đạt cấp độ 5' },
};

export const DAILY_QUESTS = [
  { code: 'daily-login', title: 'Điểm danh học tập hôm nay', xp: 10, coins: 2 },
  { code: 'daily-lesson', title: 'Hoàn thành 1 bài học', xp: 20, coins: 5 },
  { code: 'daily-game', title: 'Chơi 1 trò chơi học tập', xp: 15, coins: 3 },
] as const;

export const AVATAR_OPTIONS = {
  emojis: ['🦊', '🐼', '🦉', '🐬', '🦁', '🐢', '🚀', '🤖'],
  colors: ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'],
  frames: [
    { id: 'basic', title: 'Khung cơ bản', minLevel: 1 },
    { id: 'silver', title: 'Khung bạc', minLevel: 3 },
    { id: 'gold', title: 'Khung vàng', minLevel: 5 },
    { id: 'galaxy', title: 'Khung thiên hà', minLevel: 8 },
  ],
};

export function todayKeyVN(date = new Date()): string {
  // Asia/Ho_Chi_Minh is UTC+7 without DST
  return new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * Idempotently awards XP (unique per userId+refKey) inside a transaction,
 * updates level, coins, streak and auto-grants milestone badges.
 * Returns null when this refKey was already awarded.
 */
export async function awardXp(
  tx: Tx,
  params: { userId: string; source: string; refKey: string; amount: number; coins?: number }
) {
  const existing = await tx.xpEvent.findUnique({
    where: { userId_refKey: { userId: params.userId, refKey: params.refKey } },
  });
  if (existing) return null;

  await tx.xpEvent.create({
    data: { userId: params.userId, source: params.source, refKey: params.refKey, amount: params.amount },
  });

  const today = todayKeyVN();
  const current = await tx.studentGamification.findUnique({ where: { userId: params.userId } });
  const streak = computeNextStreak(current?.lastActiveDate ?? null, today, current?.streakDays ?? 0);
  const nextXp = (current?.xp ?? 0) + params.amount;
  const nextLevel = levelFromXp(nextXp);

  const profile = await tx.studentGamification.upsert({
    where: { userId: params.userId },
    update: {
      xp: nextXp,
      level: nextLevel,
      coins: { increment: params.coins ?? 0 },
      streakDays: streak.streakDays,
      longestStreak: Math.max(current?.longestStreak ?? 0, streak.streakDays),
      lastActiveDate: today,
    },
    create: {
      userId: params.userId,
      xp: nextXp,
      level: nextLevel,
      coins: params.coins ?? 0,
      streakDays: streak.streakDays,
      longestStreak: streak.streakDays,
      lastActiveDate: today,
    },
  });

  const badgesToGrant: string[] = ['first-steps'];
  if (profile.streakDays >= 3) badgesToGrant.push('streak-3');
  if (profile.streakDays >= 7) badgesToGrant.push('streak-7');
  if (profile.level >= 5) badgesToGrant.push('level-5');
  if (params.source === 'STEAM') badgesToGrant.push('steam-maker');
  if (params.source === 'COURSE') badgesToGrant.push('course-complete');
  if (params.source === 'LESSON') {
    const lessonCount = await tx.xpEvent.count({ where: { userId: params.userId, source: 'LESSON' } });
    if (lessonCount >= 5) badgesToGrant.push('lesson-5');
  }

  await tx.userBadge.createMany({
    data: badgesToGrant.map((badgeCode) => ({ userId: params.userId, badgeCode })),
    skipDuplicates: true,
  });

  return profile;
}
