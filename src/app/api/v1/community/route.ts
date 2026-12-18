import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { slugifyVietnamese } from '@/modules/creator/marketplace';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createTopicSchema = z.object({
  category: z.string().trim().min(2).max(80),
  title: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(180),
  content: z.string().trim().min(15, 'Nội dung thảo luận tối thiểu 15 ký tự').max(6000),
  tags: z.array(z.string().trim().min(1).max(30)).max(5).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const category = req.nextUrl.searchParams.get('category') || undefined;
    const q = req.nextUrl.searchParams.get('q')?.trim() || undefined;

    const topics = await db.communityTopic.findMany({
      where: {
        ...(category && category !== 'ALL' ? { category } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { content: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 40,
      include: {
        author: { select: { fullName: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          take: 20,
          include: { author: { select: { fullName: true } } },
        },
      },
    });

    return ok(topics);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để đăng chủ đề thảo luận.', 401);

    const input = createTopicSchema.parse(await req.json());
    const baseSlug = slugifyVietnamese(input.title) || 'thao-luan';
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-5)}`;

    const topic = await db.communityTopic.create({
      data: {
        authorId: user.id,
        slug,
        category: input.category,
        title: input.title,
        content: input.content,
        tags: input.tags || [],
      },
      include: { author: { select: { fullName: true } } },
    });

    return ok(topic, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
