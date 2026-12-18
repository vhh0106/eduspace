import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { executeAiToolWithCredits, AiProviderError } from '@/modules/ai/provider';
import type { AiToolDefinition } from '@/modules/ai/tools-registry';
import { fail, handleApiError, ok } from '@/lib/api-response';

export const maxDuration = 60;

const pdfChatTool: AiToolDefinition = {
  number: '26',
  slug: 'ai-chat-pdf',
  name: 'AI Chat With PDF',
  labelVi: 'Trò chuyện & Hỏi đáp với Tài liệu',
  category: 'content',
  creditCost: 1,
  placeholder: 'Đặt câu hỏi dựa trên tài liệu đã tải lên...',
  systemPrompt:
    'Bạn là trợ lý phân tích tài liệu giáo dục của EduSpace. Chỉ trả lời dựa trên nội dung tài liệu được cung cấp bằng tiếng Việt rõ ràng, súc tích, có dẫn chiếu mục liên quan. Nếu tài liệu không đề cập, hãy nói rõ.',
};

const askSchema = z.object({
  sessionId: z.string().optional(),
  documentName: z.string().trim().min(2).max(160),
  documentText: z.string().trim().min(20, 'Nội dung tài liệu cần tối thiểu 20 ký tự').max(25_000),
  question: z.string().trim().min(3, 'Câu hỏi tối thiểu 3 ký tự').max(1000),
});

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để sử dụng AI Chat With PDF.', 401);

    const sessions = await db.pdfChatSession.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 15,
    });
    return ok(sessions);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để hỏi đáp với tài liệu.', 401);

    const input = askSchema.parse(await req.json());

    let session = input.sessionId
      ? await db.pdfChatSession.findFirst({ where: { id: input.sessionId, userId: user.id } })
      : null;

    if (!session) {
      session = await db.pdfChatSession.create({
        data: {
          userId: user.id,
          documentName: input.documentName,
          documentText: input.documentText.slice(0, 25_000),
          messagesJson: [],
        },
      });
    }

    const excerpt = session.documentText.slice(0, 12_000);
    const combinedPrompt = `TÊN TÀI LIỆU: ${session.documentName}\n\nNỘI DUNG TÀI LIỆU:\n"""\n${excerpt}\n"""\n\nCÂU HỎI CỦA NGƯỜI DÙNG:\n${input.question}`;

    const aiRes = await executeAiToolWithCredits({
      userId: user.id,
      tool: pdfChatTool,
      prompt: combinedPrompt,
      idempotencyKey: `pdfchat:${session.id}:${Date.now()}`,
    });

    const prevMessages = (session.messagesJson as unknown as ChatMsg[]) || [];
    const now = new Date().toISOString();
    const nextMessages: ChatMsg[] = [
      ...prevMessages,
      { role: 'user', text: input.question, createdAt: now },
      { role: 'assistant', text: aiRes.generation.outputText, createdAt: now },
    ];

    const updated = await db.pdfChatSession.update({
      where: { id: session.id },
      data: { messagesJson: nextMessages as unknown as object },
    });

    return ok({
      session: updated,
      answer: aiRes.generation.outputText,
      provider: aiRes.generation.provider,
      model: aiRes.generation.model,
      remainingCredits: aiRes.remainingCredits,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_CREDITS') {
      return fail('INSUFFICIENT_CREDITS', 'Số dư AI Credit không đủ. Vui lòng nạp thêm tại Cửa hàng.', 402);
    }
    if (err instanceof AiProviderError) {
      return fail(err.rawCode, err.message, err.statusCode);
    }
    return handleApiError(err);
  }
}
