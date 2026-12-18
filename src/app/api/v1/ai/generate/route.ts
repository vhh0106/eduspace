import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { getAiToolBySlug } from '@/modules/ai/tools-registry';
import { executeAiToolWithCredits, AiProviderError } from '@/modules/ai/provider';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

export const maxDuration = 60;

const generateSchema = z.object({
  toolSlug: z.string().min(1),
  prompt: z.string().trim().min(5, 'Vui lòng nhập yêu cầu tối thiểu 5 ký tự').max(6000),
  subject: z.string().trim().max(80).optional(),
  gradeLevel: z.string().trim().max(40).optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const history = await db.aiGeneration.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    return ok({ history, creditBalance: user.creditBalance });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để sử dụng AI Studio Giáo viên.', 401);
    if (!hasPermission(user.permissions, 'ai:use')) {
      return fail('FORBIDDEN', 'Vai trò hiện tại không có quyền sử dụng công cụ AI giáo viên.', 403);
    }

    if (!checkRateLimit(`ai:${user.id}`, 20, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn gửi quá nhiều yêu cầu AI. Vui lòng chờ 1 phút.', 429);
    }

    const input = generateSchema.parse(await req.json());
    const tool = getAiToolBySlug(input.toolSlug);
    if (!tool) return fail('NOT_FOUND', 'Công cụ AI không tồn tại.', 404);

    const idempotencyKey = `ai-${user.id}-${tool.slug}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const result = await executeAiToolWithCredits({
      userId: user.id,
      tool,
      prompt: input.prompt,
      subject: input.subject,
      gradeLevel: input.gradeLevel,
      idempotencyKey,
    });

    return ok(result, undefined, 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_CREDITS') {
      return fail(
        'INSUFFICIENT_CREDITS',
        'Số dư AI Credit không đủ. Vui lòng nâng cấp gói hoặc nạp thêm AI Credit tại Cửa hàng.',
        402
      );
    }
    if (err instanceof AiProviderError) {
      return fail(err.rawCode, err.message, err.statusCode);
    }
    return handleApiError(err);
  }
}
