import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để lưu học liệu yêu thích.', 401);

    const { id } = await params;
    const existing = await db.resourceFavorite.findUnique({
      where: { userId_resourceId: { userId: user.id, resourceId: id } },
    });

    if (existing) {
      await db.resourceFavorite.delete({
        where: { userId_resourceId: { userId: user.id, resourceId: id } },
      });
      return ok({ favorited: false });
    }

    await db.resourceFavorite.create({ data: { userId: user.id, resourceId: id } });
    return ok({ favorited: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const updated = await db.resource.update({
      where: { id },
      data: { downloadCount: { increment: 1 } },
      select: { id: true, downloadCount: true, fileUrl: true, title: true },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
