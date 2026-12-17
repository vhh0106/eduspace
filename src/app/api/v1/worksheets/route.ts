import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const questionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'SINGLE_CHOICE',
    'MULTI_CHOICE',
    'TRUE_FALSE',
    'FILL_BLANK',
    'SHORT_ANSWER',
    'MATCHING',
    'ESSAY',
  ]),
  prompt: z.string().trim().min(3),
  points: z.number().min(0.25).max(100).default(1),
  options: z.array(z.string()).optional(),
  correctAnswer: z.union([z.string(), z.array(z.string())]).optional(),
});

const createWorksheetSchema = z.object({
  title: z.string().trim().min(3, 'Tên phiếu bài tập tối thiểu 3 ký tự').max(180),
  description: z.string().trim().max(500).optional().nullable(),
  subject: z.string().trim().max(80).default('Tổng hợp'),
  gradeLevel: z.string().trim().max(40).default('Tất cả'),
  timeLimitMin: z.number().int().min(5).max(180).default(30),
  maxAttempts: z.number().int().min(1).max(20).default(3),
  shuffleQuestions: z.boolean().default(false),
  questions: z.array(questionSchema).min(1, 'Cần ít nhất 1 câu hỏi').max(60),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const worksheets = await db.interactiveWorksheet.findMany({
      where: user
        ? { OR: [{ visibility: 'PUBLIC' }, { authorId: user.id }] }
        : { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        author: { select: { fullName: true } },
        _count: { select: { submissions: true } },
      },
    });
    return ok(worksheets);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tạo phiếu bài tập tương tác.', 401);

    const input = createWorksheetSchema.parse(await req.json());
    const created = await db.interactiveWorksheet.create({
      data: {
        authorId: user.id,
        title: input.title,
        description: input.description || null,
        subject: input.subject,
        gradeLevel: input.gradeLevel,
        timeLimitMin: input.timeLimitMin,
        maxAttempts: input.maxAttempts,
        shuffleQuestions: input.shuffleQuestions,
        questionsJson: input.questions,
      },
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
