import { NextRequest } from 'next/server';
import { z } from 'zod';
import { CommentStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const moderateSchema = z.object({
  commentId: z.string().min(1),
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (
      !hasPermission(user.permissions, 'content:moderate') &&
      !hasPermission(user.permissions, 'blog:manage')
    ) {
      return fail('FORBIDDEN', 'Bạn không có quyền kiểm duyệt bình luận.', 403);
    }

    const comments = await db.comment.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        post: { select: { id: true, slug: true, titleVi: true } },
        author: { select: { fullName: true, email: true } },
      },
    });

    return ok(comments);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (
      !hasPermission(user.permissions, 'content:moderate') &&
      !hasPermission(user.permissions, 'blog:manage')
    ) {
      return fail('FORBIDDEN', 'Bạn không có quyền kiểm duyệt bình luận.', 403);
    }

    const input = moderateSchema.parse(await req.json());
    const updated = await db.$transaction(async (tx) => {
      const comment = await tx.comment.update({
        where: { id: input.commentId },
        data: {
          status: input.status as CommentStatus,
          moderatedById: user.id,
          moderatedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'COMMENT_MODERATED',
          targetType: 'Comment',
          targetId: input.commentId,
          metadata: { status: input.status },
        },
      });
      return comment;
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
