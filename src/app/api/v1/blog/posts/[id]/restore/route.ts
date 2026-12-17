import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { estimateReadingMinutes } from '@/modules/blog/content';
import { fail, handleApiError, ok } from '@/lib/api-response';

const restoreSchema = z.object({
  versionId: z.string().min(1),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'blog:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền khôi phục phiên bản bài viết.', 403);
    }

    const { id } = await params;
    const { versionId } = restoreSchema.parse(await req.json());

    const version = await db.postVersion.findFirst({
      where: { id: versionId, postId: id },
    });
    if (!version) return fail('NOT_FOUND', 'Không tìm thấy phiên bản cần khôi phục.', 404);

    const restored = await db.$transaction(async (tx) => {
      const post = await tx.post.update({
        where: { id },
        data: {
          titleVi: version.titleVi,
          excerptVi: version.excerptVi,
          contentVi: version.contentVi,
          readingMinutes: estimateReadingMinutes(version.contentVi),
        },
      });

      const lastVer = await tx.postVersion.findFirst({
        where: { postId: id },
        orderBy: { versionNumber: 'desc' },
      });

      await tx.postVersion.create({
        data: {
          postId: id,
          versionNumber: (lastVer?.versionNumber ?? 0) + 1,
          titleVi: version.titleVi,
          excerptVi: version.excerptVi,
          contentVi: version.contentVi,
          changeNote: `Khôi phục từ phiên bản v${version.versionNumber}`,
          editorId: user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'BLOG_POST_VERSION_RESTORED',
          targetType: 'Post',
          targetId: id,
          metadata: { restoredFromVersion: version.versionNumber },
        },
      });

      return post;
    });

    return ok(restored);
  } catch (err) {
    return handleApiError(err);
  }
}
