import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Button, Card, EmptyState } from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import { BookOpen, Clock, Eye, PenSquare, Tag as TagIcon } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog & Kiến thức Giáo dục',
  description:
    'Chia sẻ phương pháp giảng dạy, ứng dụng AI trong giáo dục, STEAM, kinh nghiệm giáo viên và tài liệu miễn phí trên EduSpace.',
};

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeCategory = sp.category || '';
  const activeTag = sp.tag || '';
  const query = (sp.q || '').trim();

  const [user, categories, tags, posts] = await Promise.all([
    getCurrentUser(),
    db.category.findMany({ where: { scope: 'BLOG' }, orderBy: { sortOrder: 'asc' } }),
    db.tag.findMany({ orderBy: { nameVi: 'asc' }, take: 20 }),
    db.post.findMany({
      where: {
        status: 'PUBLISHED',
        ...(activeCategory ? { category: { slug: activeCategory } } : {}),
        ...(activeTag ? { tags: { some: { tag: { slug: activeTag } } } } : {}),
        ...(query
          ? {
              OR: [
                { titleVi: { contains: query, mode: 'insensitive' } },
                { excerptVi: { contains: query, mode: 'insensitive' } },
                { contentVi: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      include: {
        category: true,
        author: { select: { fullName: true } },
        tags: { include: { tag: true } },
      },
    }),
  ]);

  const canManageBlog = user ? hasPermission(user.permissions, 'blog:manage') : false;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="primary">Blog & Kiến thức • 14 Danh mục chuẩn SEO</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Blog Giáo dục EduSpace
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">
              Phương pháp giảng dạy hiện đại, ứng dụng AI, dự án STEAM, kinh nghiệm sư phạm và hướng dẫn công cụ.
            </p>
          </div>
          {canManageBlog && (
            <Link href="/admin/blog">
              <Button>
                <PenSquare className="h-4 w-4" /> Quản trị & Viết bài mới
              </Button>
            </Link>
          )}
        </div>

        {/* Search Form */}
        <form action="/blog" method="get" className="mb-6 flex flex-col gap-2.5 sm:flex-row">
          {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Tìm bài viết theo chủ đề, CV 5512, CV 7991, STEAM, Gamification..."
            className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary"
          />
          <Button type="submit">Tìm bài viết</Button>
          {(activeCategory || activeTag || query) && (
            <Link href="/blog">
              <Button type="button" variant="outline">Xóa bộ lọc</Button>
            </Link>
          )}
        </form>

        {/* 14 Category Filter Pills */}
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              !activeCategory
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-ink hover:border-primary'
            }`}
          >
            Tất cả ({posts.length})
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/blog?category=${encodeURIComponent(cat.slug)}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                activeCategory === cat.slug
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface text-ink hover:border-primary'
              }`}
            >
              {cat.nameVi}
            </Link>
          ))}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-muted">
              <TagIcon className="h-3.5 w-3.5" /> Thẻ nổi bật:
            </span>
            {tags.map((t) => (
              <Link
                key={t.id}
                href={`/blog?tag=${encodeURIComponent(t.slug)}`}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  activeTag === t.slug
                    ? 'bg-secondary text-white'
                    : 'bg-canvas text-muted hover:text-primary'
                }`}
              >
                #{t.nameVi}
              </Link>
            ))}
          </div>
        )}

        {/* Posts Grid */}
        {posts.length === 0 ? (
          <EmptyState
            title="Chưa có bài viết nào phù hợp"
            description="Thử chọn danh mục khác hoặc xóa bộ lọc tìm kiếm để xem toàn bộ bài viết."
            action={
              <Link href="/blog">
                <Button variant="outline" size="sm">Xem tất cả bài viết</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group">
                <Card className="flex h-full flex-col justify-between transition group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-elevated">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      {post.category && <Badge variant="primary">{post.category.nameVi}</Badge>}
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Clock className="h-3 w-3" /> {post.readingMinutes} phút đọc
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-ink transition group-hover:text-primary">
                      {post.titleVi}
                    </h2>
                    {post.excerptVi && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                        {post.excerptVi}
                      </p>
                    )}
                    {post.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {post.tags.map((pt) => (
                          <span key={pt.tag.id} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">
                            #{pt.tag.nameVi}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <BookOpen className="h-3.5 w-3.5 text-primary" />
                      {post.author.fullName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {formatNumber(post.viewCount)}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
