import { NextRequest } from 'next/server';
import { z } from 'zod';
import { generateExamVariants, parseQuestionBank } from '@/modules/documents/exam-shuffler';
import { fail, handleApiError, ok } from '@/lib/api-response';

const shuffleSchema = z.object({
  rawText: z.string().trim().min(10, 'Vui lòng nhập ít nhất 1 câu hỏi.'),
  variantCount: z.number().int().min(1).max(24).default(4),
  startCode: z.number().int().min(1).max(9999).default(101),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const input = shuffleSchema.parse(await req.json());
    const questions = parseQuestionBank(input.rawText);
    if (questions.length === 0) {
      return fail(
        'PARSE_ERROR',
        'Không nhận diện được câu hỏi nào. Hãy định dạng mỗi câu bắt đầu bằng "Câu 1: ..." và đáp án A. B. C. D. (đánh dấu * trước đáp án đúng).',
        400
      );
    }

    const variants = generateExamVariants({
      questions,
      variantCount: input.variantCount,
      startCode: input.startCode,
      shuffleQuestions: input.shuffleQuestions,
      shuffleOptions: input.shuffleOptions,
    });

    return ok({
      questionCount: questions.length,
      variants,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
