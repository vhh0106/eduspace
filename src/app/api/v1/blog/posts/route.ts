import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PublishStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { estimateReadingMinutes, slugifyVietnamese } from '@/modules/blog/content';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createPostSchema = z.object({
  titleVi: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(220),
  titleEn: z.string().trim().max(220).optional().nullable(),
  slug: z.string().trim().max(220).optional(),
  excerptVi: z.string().trim().max(500).optional().nullable(),
  contentVi: z.string().trim().min(20, 'Nội dung bài viết tối thiểu 20 ký tự'),
  coverImage: z.string().trim().url('URL ảnh đại diện không hợp lệ').optional().nullable().or(z.literal('')),
  categoryId: z.string().optional().nullable(),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  scheduledAt: z.string().datetime().optional().nullable(),
  seoTitle: z.string().trim().max(120).optional().nullable(),
  seoDesc: z.string().trim().max(300).optional().nullable(),
  canonicalUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  attachmentUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  embeddedGameSlug: z.string().trim().max(80).optional().nullable(),
  embeddedWorksheetId: z.string().trim().max(80).optional().nullable(),
  changeNote: z.string().trim().max(200).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = sp.get('category') || undefined;
    const tag = sp.get('tag') || undefined;
    const q = (sp.get('q') || '').trim();
    const includeAll = sp.get('scope') === 'admin';
    const page = Math.max(1, Number(sp.get('page')) || 1);
    const limit = Math.min(50, Math.max(1, Number(sp.get('limit')) || 12));

    let canManage = false;
    if (includeAll) {
      const user = await getCurrentUser();
      if (!user || !hasPermission(user.permissions, 'blog:manage')) {
        return fail('FORBIDDEN', 'Bạn không có quyền xem danh sách quản trị Blog.', 403);
      }
      canManage = true;
    }

    const where = {
      ...(canManage ? {} : { status: PublishStatus.PUBLISHED }),
      ...(category ? { category: { slug: category } } : {}),
      ...(tag ? { tags: { some: { tag: { slug: tag } } } } : {}),
      ...(q
        ? {
            OR: [
              { titleVi: { contains: q, mode: 'insensitive' as const } },
              { excerptVi: { contains: q, mode: 'insensitive' as const } },
              { contentVi: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, posts] = await Promise.all([
      db.post.count({ where }),
      db.post.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, slug: true, nameVi: true } },
          author: { select: { id: true, fullName: true } },
          tags: { include: { tag: { select: { id: true, slug: true, nameVi: true } } } },
          _count: { select: { comments: true, versions: true, savedBy: true } },
        },
      }),
    ]);

    return ok(posts, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'blog:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền tạo bài viết Blog.', 403);
    }

    const input = createPostSchema.parse(await req.json());
    const baseSlug = slugifyVietnamese(input.slug || input.titleVi) || `bai-viet-${Date.now()}`;
    const existingSlug = await db.post.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const readingMinutes = estimateReadingMinutes(input.contentVi);
    const publishedAt = input.status === 'PUBLISHED' ? new Date() : null;
    const scheduledAt = input.status === 'SCHEDULED' && input.scheduledAt ? new Date(input.scheduledAt) : null;

    const created = await db.$transaction(async (tx) => {
      const post = await tx.post.create({
        data: {
          slug,
          titleVi: input.titleVi,
          titleEn: input.titleEn || null,
          excerptVi: input.excerptVi || null,
          contentVi: input.contentVi,
          coverImage: input.coverImage || null,
          categoryId: input.categoryId || null,
          status: input.status as PublishStatus,
          publishedAt,
          scheduledAt,
          readingMinutes,
          authorId: user.id,
          seoTitle: input.seoTitle || input.titleVi.slice(0, 70),
          seoDesc: input.seoDesc || input.excerptVi?.slice(0, 160) || null,
          canonicalUrl: input.canonicalUrl || null,
          attachmentUrl: input.attachmentUrl || null,
          embeddedGameSlug: input.embeddedGameSlug || null,
          embeddedWorksheetId: input.embeddedWorksheetId || null,
        },
      });

      if (input.tagNames && input.tagNames.length > 0) {
        for (const rawName of input.tagNames) {
          const tSlug = slugifyVietnamese(rawName);
          if (!tSlug) continue;
          const tag = await tx.tag.upsert({
            where: { slug: tSlug },
            update: {},
            create: { slug: tSlug, nameVi: rawName },
          });
          await tx.postTag.upsert({
            where: { postId_tagId: { postId: post.id, tagId: tag.id } },
            update: {},
            create: { postId: post.id, tagId: tag.id },
          });
        }
      }

      await tx.postVersion.create({
        data: {
          postId: post.id,
          versionNumber: 1,
          titleVi: post.titleVi,
          excerptVi: post.excerptVi,
          contentVi: post.contentVi,
          changeNote: input.changeNote || 'Tạo bài viết mới',
          editorId: user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'BLOG_POST_CREATED',
          targetType: 'Post',
          targetId: post.id,
          metadata: { slug: post.slug, status: post.status },
        },
      });

      return post;
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
