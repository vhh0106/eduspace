import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';
import {
  AVATAR_OPTIONS,
  awardXp,
  BADGE_CATALOG,
  DAILY_QUESTS,
  levelProgress,
  todayKeyVN,
} from '@/modules/gamification/engine';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('daily_checkin') }),
  z.object({
    action: z.literal('update_avatar'),
    emoji: z.string().min(1).max(8),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    frame: z.string().min(1).max(20),
  }),
]);

async function buildProfile(userId: string) {
  const today = todayKeyVN();
  const [profile, badges, todayEvents] = await Promise.all([
    db.studentGamification.findUnique({ where: { userId } }),
    db.userBadge.findMany({ where: { userId }, orderBy: { earnedAt: 'desc' } }),
    db.xpEvent.findMany({ where: { userId, refKey: { contains: today } } }),
  ]);
  const xp = profile?.xp ?? 0;
  const doneKeys = new Set(todayEvents.map((e) => e.refKey));

  return {
    xp,
    coins: profile?.coins ?? 0,
    streakDays: profile?.streakDays ?? 0,
    longestStreak: profile?.longestStreak ?? 0,
    lastActiveDate: profile?.lastActiveDate ?? null,
    avatar: (profile?.avatarJson as { emoji: string; color: string; frame: string } | null) ?? {
      emoji: '🦊',
      color: '#4F46E5',
      frame: 'basic',
    },
    progress: levelProgress(xp),
    badges: badges.map((b) => ({
      code: b.badgeCode,
      earnedAt: b.earnedAt,
      ...(BADGE_CATALOG[b.badgeCode] || { title: b.badgeCode, emoji: '🏅', description: '' }),
    })),
    quests: DAILY_QUESTS.map((q) => ({ ...q, done: doneKeys.has(`quest:${q.code}:${today}`) })),
    avatarOptions: AVATAR_OPTIONS,
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    return ok(await buildProfile(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    const input = actionSchema.parse(await req.json());

    if (input.action === 'daily_checkin') {
      const quest = DAILY_QUESTS[0];
      await db.$transaction((tx) =>
        awardXp(tx, {
          userId: user.id,
          source: 'QUEST',
          refKey: `quest:${quest.code}:${todayKeyVN()}`,
          amount: quest.xp,
          coins: quest.coins,
        })
      );
      return ok(await buildProfile(user.id));
    }

    // update_avatar: server-side validation of level-gated frames
    const current = await db.studentGamification.findUnique({ where: { userId: user.id } });
    const level = current?.level ?? 1;
    const frame = AVATAR_OPTIONS.frames.find((f) => f.id === input.frame);
    if (!frame) return fail('BAD_REQUEST', 'Khung avatar không hợp lệ.', 400);
    if (level < frame.minLevel) {
      return fail('FORBIDDEN', `Khung "${frame.title}" mở khóa ở cấp độ ${frame.minLevel}. Cố lên nhé!`, 403);
    }
    if (!AVATAR_OPTIONS.emojis.includes(input.emoji) || !AVATAR_OPTIONS.colors.includes(input.color)) {
      return fail('BAD_REQUEST', 'Lựa chọn avatar không hợp lệ.', 400);
    }

    await db.studentGamification.upsert({
      where: { userId: user.id },
      update: { avatarJson: { emoji: input.emoji, color: input.color, frame: input.frame } },
      create: { userId: user.id, avatarJson: { emoji: input.emoji, color: input.color, frame: input.frame } },
    });
    return ok(await buildProfile(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}
