import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { buildTeachingSlidesPptxBuffer, type PresentationTheme } from '@/modules/eduai/pptExportService';
import type { SlidePresentationData } from '@/modules/eduai/examParser';
import { checkRateLimit, fail, handleApiError } from '@/lib/api-response';

export const runtime = 'nodejs';

const exportSchema = z.object({
  theme: z.enum(['mint', 'ocean', 'purple', 'amber']).default('mint'),
  fileNamePrefix: z.string().max(80).default('BaiGiang'),
  slideData: z.object({
    lessonTitle: z.string().min(1).max(300),
    subject: z.string().max(120).default('MonHoc'),
    grade: z.string().max(60).default('KhoiLop'),
    slides: z.array(z.record(z.any())).min(1).max(30),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để xuất file PowerPoint.', 401);
    if (!checkRateLimit(`export-pptx:${user.id}`, 20, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn xuất quá nhiều file liên tiếp. Vui lòng thử lại sau 1 phút.', 429);
    }

    const body = exportSchema.parse(await req.json());
    const buffer = await buildTeachingSlidesPptxBuffer(
      body.slideData as unknown as SlidePresentationData,
      body.theme as PresentationTheme
    );

    const safeFileName = body.fileNamePrefix
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 48);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="EduSpace_${safeFileName || 'BaiGiang'}.pptx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
