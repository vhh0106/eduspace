import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createDeckSchema = z.object({
  title: z.string().trim().min(3, 'Tên bộ thẻ tối thiểu 3 ký tự').max(160),
  description: z.string().trim().max(400).optional().nullable(),
  subject: z.string().trim().max(80).default('Tổng hợp'),
  gradeLevel: z.string().trim().max(40).default('Tất cả'),
  cards: z
    .array(
      z.object({
        front: z.string().trim().min(1),
        back: z.string().trim().min(1),
        hint: z.string().trim().max(200).optional().nullable(),
      })
    )
    .min(1, 'Cần ít nhất 1 thẻ flashcard')
    .max(100),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const decks = await db.flashcardDeck.findMany({
      where: user
        ? { OR: [{ visibility: 'PUBLIC' }, { authorId: user.id }] }
        : { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        author: { select: { fullName: true } },
        cards: { orderBy: { sortOrder: 'asc' } },
      },
    });
    return ok(decks);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tạo bộ Flashcard.', 401);

    const input = createDeckSchema.parse(await req.json());
    const deck = await db.flashcardDeck.create({
      data: {
        authorId: user.id,
        title: input.title,
        description: input.description || null,
        subject: input.subject,
        gradeLevel: input.gradeLevel,
        cards: {
          create: input.cards.map((c, i) => ({
            front: c.front,
            back: c.back,
            hint: c.hint || null,
            sortOrder: i + 1,
          })),
        },
      },
      include: { cards: { orderBy: { sortOrder: 'asc' } } },
    });

    return ok(deck, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
