import { NextRequest } from 'next/server';
import { z } from 'zod';
import { normalizeVietnameseDocument } from '@/modules/documents/exam-shuffler';
import { extractTocHeadings } from '@/modules/blog/content';
import { handleApiError, ok } from '@/lib/api-response';

const normalizeSchema = z.object({
  rawText: z.string().min(1, 'Vui lòng nhập văn bản cần chuẩn hóa.'),
});

export async function POST(req: NextRequest) {
  try {
    const input = normalizeSchema.parse(await req.json());
    const normalized = normalizeVietnameseDocument(input.rawText);
    const toc = extractTocHeadings(normalized);
    return ok({
      normalized,
      toc,
      characterDelta: input.rawText.length - normalized.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
