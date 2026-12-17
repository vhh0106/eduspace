import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

const createCommentSchema = z.object({
  content: z.string().trim().min(3, 'Bình luận tối thiểu 3 ký tự').max(1500),
  guestName: z.string().trim().min(2).max(80).optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const comments = await db.comment.findMany({
      where: { postId: id, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { fullName: true } } },
    });
    return ok(comments);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`comment:${ip}`, 10, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn bình luận quá nhanh. Vui lòng thử lại sau.', 429);
    }

    const { id } = await params;
    const post = await db.post.findUnique({ where: { id } });
    if (!post || post.status !== 'PUBLISHED') {
      return fail('NOT_FOUND', 'Không tìm thấy bài viết.', 404);
    }

    const user = await getCurrentUser();
    const input = createCommentSchema.parse(await req.json());

    if (!user && !input.guestName) {
      return fail('VALIDATION_ERROR', 'Vui lòng đăng nhập hoặc nhập tên hiển thị để bình luận.', 400);
    }

    const autoApprove =
      user &&
      (hasPermission(user.permissions, 'content:moderate') ||
        hasPermission(user.permissions, 'blog:manage'));

    const created = await db.comment.create({
      data: {
        postId: id,
        authorId: user?.id ?? null,
        guestName: user ? null : input.guestName,
        content: input.content,
        status: autoApprove ? 'APPROVED' : 'PENDING',
        moderatedById: autoApprove ? user.id : null,
        moderatedAt: autoApprove ? new Date() : null,
      },
      include: { author: { select: { fullName: true } } },
    });

    return ok(
      {
        comment: created,
        message: autoApprove
          ? 'Bình luận đã được đăng ngay.'
          : 'Cảm ơn bạn! Bình luận đã được gửi và đang chờ kiểm duyệt.',
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
