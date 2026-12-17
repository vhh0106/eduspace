import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  calculateGameScore,
  DEFAULT_GAME_ITEMS,
  GAMES_40_CATALOG,
  generateSessionPin,
} from '@/modules/games/catalog';

describe('Phase 7 — 40 Interactive Educational Games & Live PIN Engine', () => {
  it('contains all 40 unique game templates mapped to 4 playable engines', () => {
    expect(GAMES_40_CATALOG).toHaveLength(40);
    const slugs = new Set(GAMES_40_CATALOG.map((g) => g.slug));
    expect(slugs.size).toBe(40);
    expect(GAMES_40_CATALOG[0].number).toBe('01');
    expect(GAMES_40_CATALOG[39].number).toBe('40');
    const validEngines = new Set(['matching', 'quiz', 'word', 'box']);
    for (const g of GAMES_40_CATALOG) {
      expect(validEngines.has(g.engine)).toBe(true);
    }
  });

  it('generates valid 6-digit numeric PINs and calculates streak bonuses accurately', () => {
    for (let i = 0; i < 10; i++) {
      const pin = generateSessionPin();
      expect(pin).toMatch(/^\d{6}$/);
    }

    expect(calculateGameScore(true, 0)).toEqual({ delta: 100, nextStreak: 1 });
    expect(calculateGameScore(true, 1)).toEqual({ delta: 110, nextStreak: 2 });
    expect(calculateGameScore(true, 10)).toEqual({ delta: 150, nextStreak: 11 });
    expect(calculateGameScore(false, 4)).toEqual({ delta: 0, nextStreak: 0 });
  });

  it('persists GameActivity, hosts a Live PIN GameSession, joins and scores a GameParticipant in PostgreSQL', async () => {
    const teacher = await db.user.findUnique({ where: { email: 'teacher@eduspace.local' } });
    expect(teacher).toBeTruthy();

    const pin = generateSessionPin();
    const game = await db.gameActivity.create({
      data: {
        authorId: teacher!.id,
        title: '[TEST] Trò chơi Khoa học tự nhiên',
        templateSlug: 'speed-quiz',
        subject: 'Khoa học',
        gradeLevel: 'Lớp 5',
        itemsJson: DEFAULT_GAME_ITEMS as unknown as object,
      },
    });

    try {
      const session = await db.gameSession.create({
        data: {
          pin,
          gameId: game.id,
          hostId: teacher!.id,
          status: 'ACTIVE',
          showLeaderboard: true,
        },
      });
      expect(session.pin).toBe(pin);

      const participant = await db.gameParticipant.create({
        data: {
          sessionId: session.id,
          displayName: 'Học sinh Test 5A',
        },
      });

      const { delta, nextStreak } = calculateGameScore(true, participant.streak);
      const updated = await db.gameParticipant.update({
        where: { id: participant.id },
        data: {
          score: { increment: delta },
          correctCount: { increment: 1 },
          streak: nextStreak,
        },
      });

      expect(updated.score).toBe(100);
      expect(updated.correctCount).toBe(1);
      expect(updated.streak).toBe(1);
    } finally {
      await db.gameActivity.delete({ where: { id: game.id } });
    }
  });
});
