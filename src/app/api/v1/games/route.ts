import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createGameSchema = z.object({
  title: z.string().trim().min(3, 'Tên trò chơi tối thiểu 3 ký tự').max(160),
  templateSlug: z.string().min(2).max(60).default('speed-quiz'),
  subject: z.string().trim().max(80).default('Tổng hợp'),
  gradeLevel: z.string().trim().max(40).default('Tất cả'),
  items: z
    .array(
      z.object({
        prompt: z.string().trim().min(1),
        answer: z.string().trim().min(1),
        options: z.array(z.string().trim().min(1)).optional(),
      })
    )
    .min(2, 'Cần ít nhất 2 câu hỏi / cặp nội dung')
    .max(50),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const games = await db.gameActivity.findMany({
      where: user
        ? { OR: [{ visibility: 'PUBLIC' }, { authorId: user.id }] }
        : { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: { author: { select: { fullName: true } } },
    });
    return ok(games);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tạo trò chơi học tập.', 401);

    const input = createGameSchema.parse(await req.json());
    const created = await db.gameActivity.create({
      data: {
        authorId: user.id,
        title: input.title,
        templateSlug: input.templateSlug,
        subject: input.subject,
        gradeLevel: input.gradeLevel,
        itemsJson: input.items,
      },
    });
    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
