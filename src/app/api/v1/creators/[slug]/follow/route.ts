import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để theo dõi tác giả.', 401);

    const { slug } = await params;
    const creator = await db.creatorProfile.findUnique({ where: { slug } });
    if (!creator) return fail('NOT_FOUND', 'Không tìm thấy cửa hàng tác giả.', 404);

    const result = await db.$transaction(async (tx) => {
      const existing = await tx.creatorFollower.findUnique({
        where: { creatorId_userId: { creatorId: creator.id, userId: user.id } },
      });

      if (existing) {
        await tx.creatorFollower.delete({ where: { id: existing.id } });
        const updated = await tx.creatorProfile.update({
          where: { id: creator.id },
          data: { followersCount: { decrement: 1 } },
        });
        return { following: false, followersCount: Math.max(0, updated.followersCount) };
      }

      await tx.creatorFollower.create({ data: { creatorId: creator.id, userId: user.id } });
      const updated = await tx.creatorProfile.update({
        where: { id: creator.id },
        data: { followersCount: { increment: 1 } },
      });
      return { following: true, followersCount: updated.followersCount };
    });

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
