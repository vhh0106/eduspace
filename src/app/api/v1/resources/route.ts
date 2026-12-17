import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { slugifyVietnamese } from '@/modules/blog/content';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createResourceSchema = z.object({
  title: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(200),
  description: z.string().trim().min(10, 'Mô tả tối thiểu 10 ký tự').max(1000),
  resourceType: z.string().min(2).max(40).default('LESSON_PLAN'),
  gradeLevel: z.string().min(2).max(40),
  subject: z.string().min(2).max(60),
  textbookSeries: z.string().max(80).default('Kết nối tri thức'),
  fileFormat: z.string().min(2).max(40).default('PDF'),
  fileUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  isFree: z.boolean().default(true),
  priceVnd: z.number().int().min(0).default(0),
  licenseType: z.enum(['FREE_CC', 'COMMERCIAL', 'SCHOOL_ONLY']).default('FREE_CC'),
});

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim();
    const subject = sp.get('subject') || undefined;
    const gradeLevel = sp.get('gradeLevel') || undefined;
    const resourceType = sp.get('resourceType') || undefined;
    const textbookSeries = sp.get('textbookSeries') || undefined;
    const freeOnly = sp.get('freeOnly') === 'true';

    const resources = await db.resource.findMany({
      where: {
        visibility: 'PUBLIC',
        ...(subject ? { subject } : {}),
        ...(gradeLevel ? { gradeLevel } : {}),
        ...(resourceType ? { resourceType } : {}),
        ...(textbookSeries ? { textbookSeries } : {}),
        ...(freeOnly ? { isFree: true } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { subject: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ downloadCount: 'desc' }, { createdAt: 'desc' }],
      take: 60,
      include: {
        author: { select: { fullName: true } },
        _count: { select: { favorites: true } },
      },
    });

    return ok(resources);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để đóng góp học liệu.', 401);

    const input = createResourceSchema.parse(await req.json());
    const baseSlug = slugifyVietnamese(input.title) || `hoc-lieu-${Date.now()}`;
    const exists = await db.resource.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await db.resource.create({
      data: {
        slug,
        title: input.title,
        description: input.description,
        resourceType: input.resourceType,
        gradeLevel: input.gradeLevel,
        subject: input.subject,
        textbookSeries: input.textbookSeries,
        fileFormat: input.fileFormat,
        fileUrl: input.fileUrl || null,
        isFree: input.isFree,
        priceVnd: input.isFree ? 0 : input.priceVnd,
        licenseType: input.licenseType,
        authorId: user.id,
      },
      include: { author: { select: { fullName: true } } },
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
