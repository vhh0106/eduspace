import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { calculateGameScore, type GameContentItem } from '@/modules/games/catalog';
import { fail, handleApiError, ok } from '@/lib/api-response';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('join'),
    displayName: z.string().trim().min(2, 'Tên tham gia tối thiểu 2 ký tự').max(40),
  }),
  z.object({
    action: z.literal('answer'),
    participantId: z.string().min(1),
    questionIndex: z.number().int().min(0),
    selectedAnswer: z.string().trim().min(1),
  }),
]);

export async function GET(_req: NextRequest, { params }: { params: Promise<{ pin: string }> }) {
  try {
    const { pin } = await params;
    const session = await db.gameSession.findUnique({
      where: { pin },
      include: {
        game: true,
        participants: { orderBy: { score: 'desc' }, take: 20 },
      },
    });
    if (!session) return fail('NOT_FOUND', 'Mã PIN phòng thi đấu không tồn tại hoặc đã kết thúc.', 404);

    const rawItems = (session.game.itemsJson as unknown as GameContentItem[]) || [];

    return ok({
      pin: session.pin,
      status: session.status,
      showLeaderboard: session.showLeaderboard,
      gameTitle: session.game.title,
      templateSlug: session.game.templateSlug,
      questions: rawItems.map((it, idx) => ({
        index: idx,
        prompt: it.prompt,
        options: it.options && it.options.length > 0 ? it.options : [it.answer],
      })),
      // Child-safe: only expose positive top scores if teacher enabled showLeaderboard
      participants: session.showLeaderboard
        ? session.participants.slice(0, 10).map((p) => ({
            id: p.id,
            displayName: p.displayName,
            score: p.score,
            correctCount: p.correctCount,
            streak: p.streak,
          }))
        : [],
      participantCount: session.participants.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ pin: string }> }) {
  try {
    const { pin } = await params;
    const session = await db.gameSession.findUnique({
      where: { pin },
      include: { game: true },
    });
    if (!session || session.status === 'ENDED') {
      return fail('NOT_FOUND', 'Phòng thi đấu không tồn tại hoặc đã đóng.', 404);
    }

    const input = actionSchema.parse(await req.json());

    if (input.action === 'join') {
      const participant = await db.gameParticipant.upsert({
        where: { sessionId_displayName: { sessionId: session.id, displayName: input.displayName } },
        update: {},
        create: { sessionId: session.id, displayName: input.displayName },
      });
      return ok({ participant }, undefined, 201);
    }

    const items = (session.game.itemsJson as unknown as GameContentItem[]) || [];
    const targetQ = items[input.questionIndex];
    if (!targetQ) return fail('BAD_REQUEST', 'Câu hỏi không hợp lệ.', 400);

    const participant = await db.gameParticipant.findFirst({
      where: { id: input.participantId, sessionId: session.id },
    });
    if (!participant) return fail('NOT_FOUND', 'Người chơi chưa tham gia phòng này.', 404);

    const isCorrect =
      targetQ.answer.trim().toLowerCase() === input.selectedAnswer.trim().toLowerCase();
    const { delta, nextStreak } = calculateGameScore(isCorrect, participant.streak);

    const updated = await db.gameParticipant.update({
      where: { id: participant.id },
      data: {
        score: { increment: delta },
        correctCount: isCorrect ? { increment: 1 } : undefined,
        streak: nextStreak,
      },
    });

    return ok({
      isCorrect,
      correctAnswer: targetQ.answer,
      pointsEarned: delta,
      participant: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
