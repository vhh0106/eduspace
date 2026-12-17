import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { AdminBlogClient } from '@/modules/blog/AdminBlogClient';

export const dynamic = 'force-dynamic';

export default async function AdminBlogPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (
    !hasPermission(user.permissions, 'blog:manage') &&
    !hasPermission(user.permissions, 'content:moderate')
  ) {
    redirect('/dashboard');
  }

  const [categories, posts, comments] = await Promise.all([
    db.category.findMany({ where: { scope: 'BLOG' }, orderBy: { sortOrder: 'asc' } }),
    db.post.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      take: 100,
      include: {
        category: true,
        author: { select: { fullName: true } },
        tags: { include: { tag: true } },
        _count: { select: { versions: true, comments: true } },
      },
    }),
    db.comment.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        post: { select: { slug: true, titleVi: true } },
        author: { select: { fullName: true, email: true } },
      },
    }),
  ]);

  return (
    <WorkspaceShell
      user={user}
      title="Quản trị Blog CMS & Kiểm duyệt"
      subtitle="Soạn bài, lên lịch xuất bản, SEO, lịch sử phiên bản & kiểm duyệt bình luận"
      groups={[
        {
          label: 'Quản trị Hệ thống',
          items: [
            { href: '/admin', label: '01. Tổng quan Admin' },
            { href: '/admin/blog', label: '07–08. Blog CMS & Bình luận' },
            { href: '/blog', label: 'Xem trang Blog công khai' },
          ],
        },
      ]}
    >
      <AdminBlogClient
        categories={categories}
        initialPosts={posts.map((p) => ({
          id: p.id,
          slug: p.slug,
          titleVi: p.titleVi,
          excerptVi: p.excerptVi,
          contentVi: p.contentVi,
          status: p.status,
          categoryId: p.categoryId,
          categoryName: p.category?.nameVi || 'Chưa phân loại',
          authorName: p.author.fullName,
          viewCount: p.viewCount,
          seoTitle: p.seoTitle,
          seoDesc: p.seoDesc,
          canonicalUrl: p.canonicalUrl,
          attachmentUrl: p.attachmentUrl,
          embeddedGameSlug: p.embeddedGameSlug,
          tagNames: p.tags.map((t) => t.tag.nameVi),
          versionsCount: p._count.versions,
          commentsCount: p._count.comments,
        }))}
        initialComments={comments.map((c) => ({
          id: c.id,
          postTitle: c.post.titleVi,
          postSlug: c.post.slug,
          authorLabel: c.author?.fullName || c.guestName || 'Khách',
          content: c.content,
          status: c.status,
          createdAt: c.createdAt.toLocaleString('vi-VN'),
        }))}
      />
    </WorkspaceShell>
  );
}
