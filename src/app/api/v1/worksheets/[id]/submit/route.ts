import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { gradeWorksheetAnswers, type WorksheetQuestionDef } from '@/modules/ai/worksheet-grader';
import { fail, handleApiError, ok } from '@/lib/api-response';

const submitSchema = z.object({
  guestName: z.string().trim().max(80).optional(),
  answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const worksheet = await db.interactiveWorksheet.findUnique({ where: { id } });
    if (!worksheet) return fail('NOT_FOUND', 'Không tìm thấy phiếu bài tập.', 404);

    const user = await getCurrentUser();
    const input = submitSchema.parse(await req.json());
    const questions = (worksheet.questionsJson as unknown as WorksheetQuestionDef[]) || [];

    const graded = gradeWorksheetAnswers(questions, input.answers);

    const submission = await db.worksheetSubmission.create({
      data: {
        worksheetId: id,
        studentId: user?.id ?? null,
        guestName: user ? null : input.guestName || 'Học sinh',
        answersJson: input.answers,
        autoScore: graded.autoScore,
        maxScore: graded.maxScore,
        feedback: `Chấm tự động đạt ${graded.autoScore}/${graded.maxScore} điểm.`,
      },
    });

    return ok({ submission, graded }, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
