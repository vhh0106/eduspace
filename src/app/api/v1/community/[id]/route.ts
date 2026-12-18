import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('reply'),
    content: z.string().trim().min(3, 'Nội dung phản hồi tối thiểu 3 ký tự').max(4000),
  }),
  z.object({ action: z.literal('toggle_like') }),
  z.object({ action: z.literal('mark_solved') }),
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const { id } = await params;
    const topic = await db.communityTopic.findUnique({ where: { id } });
    if (!topic) return fail('NOT_FOUND', 'Không tìm thấy chủ đề thảo luận.', 404);

    const input = actionSchema.parse(await req.json());

    if (input.action === 'reply') {
      const result = await db.$transaction(async (tx) => {
        const reply = await tx.communityReply.create({
          data: { topicId: topic.id, authorId: user.id, content: input.content },
          include: { author: { select: { fullName: true } } },
        });
        await tx.communityTopic.update({
          where: { id: topic.id },
          data: { repliesCount: { increment: 1 } },
        });
        return reply;
      });
      return ok(result, undefined, 201);
    }

    if (input.action === 'toggle_like') {
      const result = await db.$transaction(async (tx) => {
        const existing = await tx.communityTopicLike.findUnique({
          where: { topicId_userId: { topicId: topic.id, userId: user.id } },
        });
        if (existing) {
          await tx.communityTopicLike.delete({ where: { id: existing.id } });
          const updated = await tx.communityTopic.update({
            where: { id: topic.id },
            data: { likesCount: { decrement: 1 } },
          });
          return { liked: false, likesCount: Math.max(0, updated.likesCount) };
        }
        await tx.communityTopicLike.create({ data: { topicId: topic.id, userId: user.id } });
        const updated = await tx.communityTopic.update({
          where: { id: topic.id },
          data: { likesCount: { increment: 1 } },
        });
        return { liked: true, likesCount: updated.likesCount };
      });
      return ok(result);
    }

    // mark_solved (author or moderator/admin)
    const isAllowed =
      topic.authorId === user.id || user.roles.some((r) => ['MODERATOR', 'ADMIN', 'SUPER_ADMIN'].includes(r));
    if (!isAllowed) {
      return fail('FORBIDDEN', 'Chỉ tác giả hoặc kiểm duyệt viên mới có thể đánh dấu đã giải quyết.', 403);
    }

    const updated = await db.communityTopic.update({
      where: { id: topic.id },
      data: { isSolved: !topic.isSolved },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
