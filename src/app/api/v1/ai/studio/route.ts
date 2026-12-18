import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { AiProviderError, executeCustomPromptWithCredits } from '@/modules/ai/provider';
import {
  buildLessonPlanSystemInstruction,
  createLessonPlanPrompt,
  createSlidePresentationPrompt,
  getExamPromptAndInstruction,
} from '@/modules/eduai/promptBuilder';
import {
  buildTeacherToolPrompt,
  type TeacherToolType,
} from '@/modules/eduai/teacherToolsPromptBuilder';
import {
  parseExamIntoSections,
  parseReportCommentsJson,
  parseSlidesJson,
} from '@/modules/eduai/examParser';
import type { ExamFormData, LessonPlanFormData } from '@/modules/eduai/types';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

export const maxDuration = 60;

const studioRequestSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('exam_7991'),
    formData: z.record(z.any()),
  }),
  z.object({
    mode: z.literal('lesson_plan_pro'),
    formData: z.record(z.any()),
  }),
  z.object({
    mode: z.literal('slides_pptx'),
    formData: z.record(z.any()),
    lessonPlanContent: z.string().trim().min(10, 'Cần nội dung giáo án hoặc mô tả bài học tối thiểu 10 ký tự').max(24000),
  }),
  z.object({
    mode: z.literal('teacher_tool'),
    toolType: z.enum([
      'worksheet',
      'rubric',
      'stem',
      'quiz_game',
      'report_comments',
      'grade_analysis',
      'curriculum_plan',
      'skkn',
      'class_script',
      'upgrade_doc',
    ]),
    payload: z.record(z.any()),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để sử dụng Studio Khảo thí & Hồ sơ Chuyên môn.', 401);
    if (!hasPermission(user.permissions, 'ai:use')) {
      return fail('FORBIDDEN', 'Vai trò hiện tại không có quyền sử dụng công cụ AI giáo viên.', 403);
    }
    if (!checkRateLimit(`ai-studio:${user.id}`, 15, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn gửi quá nhiều yêu cầu liên tiếp. Vui lòng chờ 1 phút.', 429);
    }

    const body = studioRequestSchema.parse(await req.json());
    const idempotencyKey = `studio-${body.mode}-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (body.mode === 'exam_7991') {
      const formData = body.formData as unknown as ExamFormData;
      const { prompt, systemInstruction } = getExamPromptAndInstruction(formData);
      const res = await executeCustomPromptWithCredits({
        userId: user.id,
        toolSlug: 'exam-studio-7991',
        toolLabel: `Tạo đề kiểm tra CV 7991 (${formData.subject || 'Môn học'} ${formData.grade || ''})`,
        creditCost: 2,
        prompt,
        systemInstruction,
        idempotencyKey,
      });
      const parsedExam = parseExamIntoSections(res.generation.outputText, formData);
      return ok(
        {
          mode: 'exam_7991',
          examResult: parsedExam,
          rawOutput: res.generation.outputText,
          provider: res.generation.provider,
          model: res.generation.model,
          remainingCredits: res.remainingCredits,
        },
        undefined,
        201
      );
    }

    if (body.mode === 'lesson_plan_pro') {
      const formData = body.formData as unknown as LessonPlanFormData;
      const prompt = createLessonPlanPrompt(formData);
      const systemInstruction = buildLessonPlanSystemInstruction(formData);
      const res = await executeCustomPromptWithCredits({
        userId: user.id,
        toolSlug: 'lesson-plan-4-circulars',
        toolLabel: `Soạn KHBD chuẩn 4 Thông tư (${formData.subject || ''} ${formData.grade || ''})`,
        creditCost: 2,
        prompt,
        systemInstruction,
        idempotencyKey,
      });
      return ok(
        {
          mode: 'lesson_plan_pro',
          content: res.generation.outputText,
          provider: res.generation.provider,
          model: res.generation.model,
          remainingCredits: res.remainingCredits,
        },
        undefined,
        201
      );
    }

    if (body.mode === 'slides_pptx') {
      const formData = body.formData as unknown as LessonPlanFormData;
      const { prompt, systemInstruction } = createSlidePresentationPrompt(formData, body.lessonPlanContent);
      const res = await executeCustomPromptWithCredits({
        userId: user.id,
        toolSlug: 'slides-pptx-generator',
        toolLabel: `Thiết kế Slide PowerPoint (${formData.lessonName || 'Bài giảng'})`,
        creditCost: 2,
        prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        idempotencyKey,
      });
      const slideData = parseSlidesJson(res.generation.outputText);
      return ok(
        {
          mode: 'slides_pptx',
          slideData,
          provider: res.generation.provider,
          model: res.generation.model,
          remainingCredits: res.remainingCredits,
        },
        undefined,
        201
      );
    }

    // mode === 'teacher_tool'
    const built = buildTeacherToolPrompt({
      toolType: body.toolType as TeacherToolType,
      payload: body.payload,
    });
    const creditCost = ['skkn', 'curriculum_plan', 'upgrade_doc', 'stem'].includes(body.toolType) ? 2 : 1;
    const res = await executeCustomPromptWithCredits({
      userId: user.id,
      toolSlug: `teacher-tool-${body.toolType}`,
      toolLabel: `Hồ sơ chuyên môn (${body.toolType})`,
      creditCost,
      prompt: built.prompt,
      systemInstruction: built.systemInstruction,
      responseMimeType: built.responseMimeType,
      idempotencyKey,
    });

    if (body.toolType === 'report_comments') {
      const comments = parseReportCommentsJson(res.generation.outputText);
      return ok(
        {
          mode: 'teacher_tool',
          toolType: body.toolType,
          comments,
          content: res.generation.outputText,
          provider: res.generation.provider,
          model: res.generation.model,
          remainingCredits: res.remainingCredits,
        },
        undefined,
        201
      );
    }

    return ok(
      {
        mode: 'teacher_tool',
        toolType: body.toolType,
        content: res.generation.outputText,
        provider: res.generation.provider,
        model: res.generation.model,
        remainingCredits: res.remainingCredits,
      },
      undefined,
      201
    );
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_CREDITS') {
      return fail(
        'INSUFFICIENT_CREDITS',
        'Số dư AI Credit không đủ. Vui lòng nạp thêm AI Credit tại Cửa hàng hoặc nâng cấp gói.',
        402
      );
    }
    if (err instanceof AiProviderError) {
      return fail(err.rawCode, err.message, err.statusCode);
    }
    return handleApiError(err);
  }
}
