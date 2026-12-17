import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để lưu bài viết.', 401);

    const { id } = await params;
    const existing = await db.savedPost.findUnique({
      where: { userId_postId: { userId: user.id, postId: id } },
    });

    if (existing) {
      await db.savedPost.delete({ where: { userId_postId: { userId: user.id, postId: id } } });
      return ok({ saved: false });
    }

    await db.savedPost.create({ data: { userId: user.id, postId: id } });
    return ok({ saved: true });
  } catch (err) {
    return handleApiError(err);
  }
}
