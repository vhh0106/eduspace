import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { generateSessionPin } from '@/modules/games/catalog';
import { fail, handleApiError, ok } from '@/lib/api-response';

const hostSchema = z.object({
  gameId: z.string().min(1),
  showLeaderboard: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để mở phòng thi đấu PIN.', 401);

    const input = hostSchema.parse(await req.json());
    const game = await db.gameActivity.findUnique({ where: { id: input.gameId } });
    if (!game) return fail('NOT_FOUND', 'Không tìm thấy trò chơi.', 404);

    let pin = generateSessionPin();
    for (let attempt = 0; attempt < 5; attempt++) {
      const exists = await db.gameSession.findUnique({ where: { pin } });
      if (!exists) break;
      pin = generateSessionPin();
    }

    const session = await db.gameSession.create({
      data: {
        pin,
        gameId: game.id,
        hostId: user.id,
        status: 'ACTIVE',
        showLeaderboard: input.showLeaderboard,
      },
    });

    await db.gameActivity.update({
      where: { id: game.id },
      data: { playCount: { increment: 1 } },
    });

    return ok({ session, joinUrl: `/play/${session.pin}` }, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
