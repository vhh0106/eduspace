import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PublishStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { estimateReadingMinutes, slugifyVietnamese } from '@/modules/blog/content';
import { fail, handleApiError, ok } from '@/lib/api-response';

const updatePostSchema = z.object({
  titleVi: z.string().trim().min(5).max(220).optional(),
  excerptVi: z.string().trim().max(500).optional().nullable(),
  contentVi: z.string().trim().min(20).optional(),
  coverImage: z.string().trim().url().optional().nullable().or(z.literal('')),
  categoryId: z.string().optional().nullable(),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
  seoTitle: z.string().trim().max(120).optional().nullable(),
  seoDesc: z.string().trim().max(300).optional().nullable(),
  canonicalUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  attachmentUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  embeddedGameSlug: z.string().trim().max(80).optional().nullable(),
  changeNote: z.string().trim().max(200).optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const post = await db.post.findUnique({
      where: { id },
      include: {
        category: true,
        author: { select: { id: true, fullName: true } },
        tags: { include: { tag: true } },
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 20,
          include: { editor: { select: { fullName: true } } },
        },
      },
    });
    if (!post) return fail('NOT_FOUND', 'Không tìm thấy bài viết.', 404);

    if (post.status !== 'PUBLISHED') {
      const user = await getCurrentUser();
      if (!user || !hasPermission(user.permissions, 'blog:manage')) {
        return fail('FORBIDDEN', 'Bài viết chưa xuất bản.', 403);
      }
    }

    return ok(post);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'blog:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền chỉnh sửa bài viết.', 403);
    }

    const { id } = await params;
    const existing = await db.post.findUnique({ where: { id } });
    if (!existing) return fail('NOT_FOUND', 'Không tìm thấy bài viết.', 404);

    const input = updatePostSchema.parse(await req.json());
    const nextContent = input.contentVi ?? existing.contentVi;
    const nextTitle = input.titleVi ?? existing.titleVi;
    const nextExcerpt = input.excerptVi !== undefined ? input.excerptVi : existing.excerptVi;
    const nextStatus = (input.status as PublishStatus | undefined) ?? existing.status;

    const updated = await db.$transaction(async (tx) => {
      const post = await tx.post.update({
        where: { id },
        data: {
          titleVi: nextTitle,
          excerptVi: nextExcerpt,
          contentVi: nextContent,
          readingMinutes: estimateReadingMinutes(nextContent),
          ...(input.coverImage !== undefined ? { coverImage: input.coverImage || null } : {}),
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId || null } : {}),
          status: nextStatus,
          ...(nextStatus === 'PUBLISHED' && !existing.publishedAt ? { publishedAt: new Date() } : {}),
          ...(input.scheduledAt !== undefined
            ? { scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null }
            : {}),
          ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle || null } : {}),
          ...(input.seoDesc !== undefined ? { seoDesc: input.seoDesc || null } : {}),
          ...(input.canonicalUrl !== undefined ? { canonicalUrl: input.canonicalUrl || null } : {}),
          ...(input.attachmentUrl !== undefined ? { attachmentUrl: input.attachmentUrl || null } : {}),
          ...(input.embeddedGameSlug !== undefined
            ? { embeddedGameSlug: input.embeddedGameSlug || null }
            : {}),
        },
      });

      if (input.tagNames) {
        await tx.postTag.deleteMany({ where: { postId: id } });
        for (const rawName of input.tagNames) {
          const tSlug = slugifyVietnamese(rawName);
          if (!tSlug) continue;
          const tag = await tx.tag.upsert({
            where: { slug: tSlug },
            update: {},
            create: { slug: tSlug, nameVi: rawName },
          });
          await tx.postTag.create({ data: { postId: id, tagId: tag.id } });
        }
      }

      const lastVer = await tx.postVersion.findFirst({
        where: { postId: id },
        orderBy: { versionNumber: 'desc' },
      });
      await tx.postVersion.create({
        data: {
          postId: id,
          versionNumber: (lastVer?.versionNumber ?? 0) + 1,
          titleVi: nextTitle,
          excerptVi: nextExcerpt,
          contentVi: nextContent,
          changeNote: input.changeNote || 'Cập nhật nội dung bài viết',
          editorId: user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'BLOG_POST_UPDATED',
          targetType: 'Post',
          targetId: id,
          metadata: { status: nextStatus },
        },
      });

      return post;
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'blog:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền xóa bài viết.', 403);
    }

    const { id } = await params;
    await db.$transaction(async (tx) => {
      await tx.post.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'BLOG_POST_DELETED',
          targetType: 'Post',
          targetId: id,
        },
      });
    });

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
