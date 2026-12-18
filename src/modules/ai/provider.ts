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

// Current active Gemini models (never use deprecated gemini-1.5-* or gemini-2.0-*)
const GEMINI_CANDIDATE_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.1-flash-lite-preview',
  'gemini-2.5-pro',
] as const;

let cachedDiscoveredModel: string | null = null;

async function discoverAvailableGeminiModel(apiKey: string): Promise<string | null> {
  if (cachedDiscoveredModel) return cachedDiscoveredModel;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const usable = (data.models || [])
      .filter((m) => m.name && (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name!.replace(/^models\//, ''))
      .filter((name) => name.startsWith('gemini-') && !name.includes('embedding') && !name.includes('image'));

    const preferred =
      usable.find((n) => n.includes('2.5-flash') && !n.includes('image')) ||
      usable.find((n) => n.includes('flash') && !n.includes('image')) ||
      usable[0] ||
      null;

    if (preferred) cachedDiscoveredModel = preferred;
    return preferred;
  } catch {
    return null;
  }
}

function classifyGeminiError(errors: string[]): AiProviderError {
  const combined = errors.join(' | ');
  const lower = combined.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('api key expired')
  ) {
    return new AiProviderError(
      'GEMINI_API_KEY không hợp lệ hoặc đã hết hạn. Vui lòng tạo khóa mới tại Google AI Studio (aistudio.google.com/apikey) và cập nhật biến GEMINI_API_KEY trên Vercel.',
      502,
      'GEMINI_INVALID_KEY'
    );
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('forbidden')) {
    return new AiProviderError(
      `GEMINI_API_KEY bị từ chối quyền (403). Hãy kiểm tra quyền Generative Language API tại Google AI Studio. Chi tiết: ${combined.slice(0, 220)}`,
      502,
      'GEMINI_PERMISSION_DENIED'
    );
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new AiProviderError(
      'Google Gemini đã vượt hạn mức gọi miễn phí (429 Quota). Vui lòng đợi 30–60 giây hoặc bật Billing cho khóa Gemini API.',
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
    `Không thể kết nối Google Gemini: ${combined.slice(0, 320)}`,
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
    // Zero-Cost Hard Guardrail: prevent runaway Gemini billing by capping global daily/monthly requests
    const { checkAndConsumeAiQuota } = await import('@/lib/quota-guard');
    const aiQuota = await checkAndConsumeAiQuota();
    if (!aiQuota.allowed) {
      throw new AiProviderError(
        aiQuota.reason || 'Hệ thống đã đạt giới hạn bảo vệ chi phí 0đ cho AI hôm nay.',
        429,
        'ZERO_COST_AI_CAP'
      );
    }

    // Explicitly use v1beta so systemInstruction and all current Flash/Pro models work consistently
    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    const attemptedErrors: string[] = [];
    const modelsToTry: string[] = cachedDiscoveredModel
      ? [cachedDiscoveredModel, ...GEMINI_CANDIDATE_MODELS.filter((m) => m !== cachedDiscoveredModel)]
      : [...GEMINI_CANDIDATE_MODELS];

    const callModel = async (model: string): Promise<AiExecutionResult | null> => {
      const response = await ai.models.generateContent({
        model,
        contents: enrichedPrompt,
        config: {
          systemInstruction: tool.systemPrompt,
        },
      });
      const text = response.text?.trim();
      if (!text) return null;
      return {
        provider: 'GEMINI',
        model,
        outputText: text,
      };
    };

    for (const model of modelsToTry) {
      try {
        const result = await callModel(model);
        if (result) return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        attemptedErrors.push(`${model}: ${msg.slice(0, 140)}`);
        const lower = msg.toLowerCase();
        // Stop immediately on auth/key errors; only fallback on 404/429/503
        if (
          lower.includes('api_key_invalid') ||
          lower.includes('api key not valid') ||
          lower.includes('api key expired') ||
          lower.includes('403')
        ) {
          break;
        }
      }
    }

    // If all hardcoded candidates failed with 404, auto-discover the account's active model via ListModels
    const all404 = attemptedErrors.length > 0 && attemptedErrors.every((e) => e.includes('404'));
    if (all404) {
      const discovered = await discoverAvailableGeminiModel(apiKey);
      if (discovered && !modelsToTry.includes(discovered)) {
        try {
          const result = await callModel(discovered);
          if (result) return result;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          attemptedErrors.push(`${discovered}: ${msg.slice(0, 140)}`);
        }
      }
    }

    throw classifyGeminiError(attemptedErrors.length ? attemptedErrors : ['Gemini returned empty response']);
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
> Thêm biến môi trường \`GEMINI_API_KEY\` trong \`.env\` (hoặc Vercel Environment Variables) để kết nối trực tiếp model \`${GEMINI_CANDIDATE_MODELS[0]}\` qua SDK \`@google/genai\`.`;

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

/**
 * Executes a rich custom systemInstruction + prompt (used by Exam Studio CV 7991,
 * Lesson Plan 4-Circulars, PowerPoint Slide JSON, and Professional Teacher Docs)
 * while enforcing EduSpace's Zero-Cost Guardrails and atomic AI Credit deduction.
 */
export async function executeCustomPromptWithCredits(params: {
  userId: string;
  toolSlug: string;
  toolLabel: string;
  creditCost: number;
  prompt: string;
  systemInstruction: string;
  responseMimeType?: string;
  idempotencyKey: string;
}) {
  const wallet = await db.creditWallet.findUnique({ where: { userId: params.userId } });
  const currentBalance = wallet?.balance ?? 0;
  if (currentBalance < params.creditCost) {
    throw new Error('INSUFFICIENT_CREDITS');
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  let aiResult: AiExecutionResult;

  if (apiKey) {
    const { checkAndConsumeAiQuota } = await import('@/lib/quota-guard');
    const aiQuota = await checkAndConsumeAiQuota();
    if (!aiQuota.allowed) {
      throw new AiProviderError(
        aiQuota.reason || 'Hệ thống đã đạt giới hạn bảo vệ chi phí 0đ cho AI hôm nay.',
        429,
        'ZERO_COST_AI_CAP'
      );
    }

    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    const attemptedErrors: string[] = [];
    const modelsToTry: string[] = cachedDiscoveredModel
      ? [cachedDiscoveredModel, ...GEMINI_CANDIDATE_MODELS.filter((m) => m !== cachedDiscoveredModel)]
      : [...GEMINI_CANDIDATE_MODELS];

    const callModel = async (model: string): Promise<AiExecutionResult | null> => {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
      };
      if (params.responseMimeType) {
        config.responseMimeType = params.responseMimeType;
      }
      const response = await ai.models.generateContent({
        model,
        contents: params.prompt,
        config,
      });
      const text = response.text?.trim();
      if (!text) return null;
      return { provider: 'GEMINI', model, outputText: text };
    };

    let found: AiExecutionResult | null = null;
    for (const model of modelsToTry) {
      try {
        const res = await callModel(model);
        if (res) {
          found = res;
          break;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        attemptedErrors.push(`${model}: ${msg.slice(0, 140)}`);
        const lower = msg.toLowerCase();
        if (
          lower.includes('api_key_invalid') ||
          lower.includes('api key not valid') ||
          lower.includes('api key expired') ||
          lower.includes('403')
        ) {
          break;
        }
      }
    }

    if (!found && attemptedErrors.length > 0 && attemptedErrors.every((e) => e.includes('404'))) {
      const discovered = await discoverAvailableGeminiModel(apiKey);
      if (discovered && !modelsToTry.includes(discovered)) {
        try {
          found = await callModel(discovered);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          attemptedErrors.push(`${discovered}: ${msg.slice(0, 140)}`);
        }
      }
    }

    if (!found) {
      throw classifyGeminiError(attemptedErrors.length ? attemptedErrors : ['Gemini returned empty response']);
    }
    aiResult = found;
  } else {
    aiResult = {
      provider: 'SANDBOX',
      model: 'sandbox-adapter-v1',
      outputText:
        params.responseMimeType === 'application/json'
          ? JSON.stringify({
              lessonTitle: params.toolLabel,
              subject: 'Tổng hợp',
              grade: 'Lớp 6',
              slides: [
                {
                  type: 'cover',
                  title: params.toolLabel,
                  subtitle: 'Chế độ Sandbox (Chưa cấu hình GEMINI_API_KEY)',
                  meta: 'EduSpace Studio',
                },
              ],
              comments: [],
            })
          : `[CHẾ ĐỘ SANDBOX — Chưa cấu hình GEMINI_API_KEY]\n\n# ${params.toolLabel}\n\nVui lòng cấu hình biến môi trường \`GEMINI_API_KEY\` để kích hoạt AI thật.`,
    };
  }

  return db.$transaction(async (tx) => {
    const lockedWallet = await tx.creditWallet.findUnique({ where: { userId: params.userId } });
    if (!lockedWallet || lockedWallet.balance < params.creditCost) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    const updatedWallet = await tx.creditWallet.update({
      where: { id: lockedWallet.id },
      data: { balance: { decrement: params.creditCost } },
    });

    await tx.creditTransaction.create({
      data: {
        walletId: lockedWallet.id,
        type: 'CONSUME',
        amount: -params.creditCost,
        balanceAfter: updatedWallet.balance,
        reason: `Sử dụng ${params.toolLabel} (${aiResult.provider})`,
        idempotencyKey: params.idempotencyKey,
      },
    });

    const generation = await tx.aiGeneration.create({
      data: {
        userId: params.userId,
        toolSlug: params.toolSlug,
        provider: aiResult.provider,
        model: aiResult.model,
        promptInput: { label: params.toolLabel },
        outputText: aiResult.outputText,
        creditsCharged: params.creditCost,
      },
    });

    return {
      generation,
      remainingCredits: updatedWallet.balance,
    };
  });
}
