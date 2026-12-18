import { GoogleGenAI } from '@google/genai';
import { db } from '@/lib/db';
import type { AiToolDefinition } from './tools-registry';

export interface AiExecutionResult {
  provider: 'GEMINI' | 'SANDBOX';
  model: string;
  outputText: string;
}

export class AiProviderError extends Error {
  statusCode: number;
  rawCode: string;

  constructor(message: string, statusCode = 502, rawCode = 'AI_PROVIDER_ERROR') {
    super(message);
    this.name = 'AiProviderError';
    this.statusCode = statusCode;
    this.rawCode = rawCode;
  }
}

const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'] as const;

function classifyGeminiError(err: unknown): AiProviderError {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('400')) {
    return new AiProviderError(
      'GEMINI_API_KEY không hợp lệ. Vui lòng kiểm tra lại khóa API tại Google AI Studio và cập nhật trên Vercel Environment Variables.',
      502,
      'GEMINI_INVALID_KEY'
    );
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('forbidden')) {
    return new AiProviderError(
      'GEMINI_API_KEY bị từ chối quyền truy cập (403). Hãy kiểm tra hạn chế domain/API trên Google AI Studio.',
      502,
      'GEMINI_PERMISSION_DENIED'
    );
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new AiProviderError(
      'Google Gemini đang vượt hạn mức gọi miễn phí (429 Quota). Vui lòng thử lại sau 30–60 giây hoặc nâng cấp billing cho khóa Gemini.',
      429,
      'GEMINI_QUOTA_EXCEEDED'
    );
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return new AiProviderError(
      'Máy chủ Google Gemini đang quá tải tạm thời (503). Vui lòng thử lại sau ít giây (AI Credit không bị trừ).',
      503,
      'GEMINI_OVERLOADED'
    );
  }
  return new AiProviderError(
    `Không thể kết nối Google Gemini: ${msg.slice(0, 180)}`,
    502,
    'GEMINI_REQUEST_FAILED'
  );
}

export async function runAiProvider(
  tool: AiToolDefinition,
  userPrompt: string,
  context?: { subject?: string; gradeLevel?: string }
): Promise<AiExecutionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const enrichedPrompt = [
    context?.subject ? `Môn học: ${context.subject}` : '',
    context?.gradeLevel ? `Khối lớp: ${context.gradeLevel}` : '',
    `Yêu cầu của giáo viên:\n${userPrompt}`,
  ]
    .filter(Boolean)
    .join('\n');

  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    let lastError: unknown = null;

    for (const model of GEMINI_FALLBACK_MODELS) {
      try {
        const config: Record<string, unknown> = {
          systemInstruction: tool.systemPrompt,
        };
        // Disable slow thinking budget on gemini-2.5-flash so serverless responses stay fast (2-5s)
        if (model === 'gemini-2.5-flash') {
          config.thinkingConfig = { thinkingBudget: 0 };
        }
        const response = await ai.models.generateContent({
          model,
          contents: enrichedPrompt,
          config,
        });
        const text = response.text?.trim();
        if (text) {
          return {
            provider: 'GEMINI',
            model,
            outputText: text,
          };
        }
      } catch (err) {
        lastError = err;
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        // Do not retry other models if the API key itself is invalid or permission denied
        if (msg.includes('api_key_invalid') || msg.includes('api key not valid') || msg.includes('403')) {
          break;
        }
      }
    }

    throw classifyGeminiError(lastError || new Error('Gemini returned empty text'));
  }

  // Transparent Sandbox Adapter when GEMINI_API_KEY is not yet configured
  const sandboxOutput = `[CHẾ ĐỘ SANDBOX ADAPTER — Chưa cấu hình GEMINI_API_KEY trên máy chủ]

# ${tool.name} (${tool.labelVi})
${context?.subject ? `- **Môn học:** ${context.subject}\n` : ''}${context?.gradeLevel ? `- **Khối lớp:** ${context.gradeLevel}\n` : ''}- **Yêu cầu đầu vào:** ${userPrompt}

## 1. Cấu trúc gợi ý theo chuẩn sư phạm EduSpace
- **Mục tiêu trọng tâm:** Xác định rõ yêu cầu cần đạt về kiến thức, năng lực và phẩm chất.
- **Hoạt động khởi động (5 phút):** Kết nối kiến thức cũ bằng trò chơi nhanh hoặc câu hỏi gợi mở.
- **Hình thành kiến thức & Thực hành (30 phút):** Phân hóa 3 mức độ (Cơ bản — Chuẩn — Nâng cao).
- **Đánh giá cuối giờ (10 phút):** Sử dụng Exit Ticket hoặc trắc nghiệm nhanh 4 mức độ nhận thức.

## 2. Bước tiếp theo để bật Gemini AI thật
> Thêm biến môi trường \`GEMINI_API_KEY\` trong \`.env\` (hoặc Vercel Environment Variables) để kết nối trực tiếp model \`${GEMINI_FALLBACK_MODELS[0]}\` qua SDK \`@google/genai\`.`;

  return {
    provider: 'SANDBOX',
    model: 'sandbox-adapter-v1',
    outputText: sandboxOutput,
  };
}

/**
 * Atomically verifies balance >= cost, deducts AI credits, writes ledger entry,
 * and saves the AI generation record inside a single PostgreSQL transaction.
 */
export async function executeAiToolWithCredits(params: {
  userId: string;
  tool: AiToolDefinition;
  prompt: string;
  subject?: string;
  gradeLevel?: string;
  idempotencyKey: string;
}) {
  const wallet = await db.creditWallet.findUnique({ where: { userId: params.userId } });
  const currentBalance = wallet?.balance ?? 0;
  if (currentBalance < params.tool.creditCost) {
    throw new Error('INSUFFICIENT_CREDITS');
  }

  const aiResult = await runAiProvider(params.tool, params.prompt, {
    subject: params.subject,
    gradeLevel: params.gradeLevel,
  });

  return db.$transaction(async (tx) => {
    const lockedWallet = await tx.creditWallet.findUnique({ where: { userId: params.userId } });
    if (!lockedWallet || lockedWallet.balance < params.tool.creditCost) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    const updatedWallet = await tx.creditWallet.update({
      where: { id: lockedWallet.id },
      data: { balance: { decrement: params.tool.creditCost } },
    });

    await tx.creditTransaction.create({
      data: {
        walletId: lockedWallet.id,
        type: 'CONSUME',
        amount: -params.tool.creditCost,
        balanceAfter: updatedWallet.balance,
        reason: `Sử dụng ${params.tool.name} (${aiResult.provider})`,
        idempotencyKey: params.idempotencyKey,
      },
    });

    const generation = await tx.aiGeneration.create({
      data: {
        userId: params.userId,
        toolSlug: params.tool.slug,
        provider: aiResult.provider,
        model: aiResult.model,
        promptInput: {
          prompt: params.prompt,
          subject: params.subject ?? null,
          gradeLevel: params.gradeLevel ?? null,
        },
        outputText: aiResult.outputText,
        creditsCharged: params.tool.creditCost,
      },
    });

    return {
      generation,
      remainingCredits: updatedWallet.balance,
    };
  });
}
