import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Breadcrumb, Button, Card } from '@/components/ui/primitives';
import { extractTocHeadings, parseArticleBlocks } from '@/modules/blog/content';
import { ArticleActionsClient } from '@/modules/blog/ArticleActionsClient';
import { formatNumber } from '@/lib/utils';
import { Clock, Download, Eye, Gamepad2, ListTree } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await db.post.findUnique({
    where: { slug },
    include: { author: { select: { fullName: true } } },
  });
  if (!post || post.status !== 'PUBLISHED') {
    return { title: 'Không tìm thấy bài viết' };
  }

  const domain = process.env.NEXT_PUBLIC_DOMAIN || 'vhhedu.tech';
  const canonical = post.canonicalUrl || `https://${domain}/blog/${post.slug}`;

  return {
    title: post.seoTitle || post.titleVi,
    description: post.seoDesc || post.excerptVi || post.titleVi,
    alternates: { canonical },
    openGraph: {
      title: post.seoTitle || post.titleVi,
      description: post.seoDesc || post.excerptVi || post.titleVi,
      url: canonical,
      type: 'article',
      publishedTime: post.publishedAt?.toISOString(),
      authors: [post.author.fullName],
      ...(post.ogImage || post.coverImage ? { images: [post.ogImage || post.coverImage!] } : {}),
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await db.post.findUnique({
    where: { slug },
    include: {
      category: true,
      author: { select: { id: true, fullName: true } },
      tags: { include: { tag: true } },
      comments: {
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { fullName: true } } },
      },
    },
  });

  if (!post || post.status !== 'PUBLISHED') notFound();

  const [user, relatedPosts] = await Promise.all([
    getCurrentUser(),
    db.post.findMany({
      where: {
        status: 'PUBLISHED',
        id: { not: post.id },
        ...(post.categoryId ? { categoryId: post.categoryId } : {}),
      },
      take: 3,
      orderBy: { publishedAt: 'desc' },
      select: { id: true, slug: true, titleVi: true, readingMinutes: true },
    }),
  ]);

  // Increment real view counter in PostgreSQL
  await db.post.update({
    where: { id: post.id },
    data: { viewCount: { increment: 1 } },
  });

  const isSaved = user
    ? Boolean(
        await db.savedPost.findUnique({
          where: { userId_postId: { userId: user.id, postId: post.id } },
        })
      )
    : false;

  const headings = extractTocHeadings(post.contentVi);
  const blocks = parseArticleBlocks(post.contentVi);
  const domain = process.env.NEXT_PUBLIC_DOMAIN || 'vhhedu.tech';
  const postUrl = post.canonicalUrl || `https://${domain}/blog/${post.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.titleVi,
    description: post.seoDesc || post.excerptVi || post.titleVi,
    author: { '@type': 'Person', name: post.author.fullName },
    datePublished: post.publishedAt?.toISOString() || post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: postUrl,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', href: '/' },
            { label: 'Blog', href: '/blog' },
            ...(post.category
              ? [{ label: post.category.nameVi, href: `/blog?category=${post.category.slug}` }]
              : []),
            { label: post.titleVi },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Article Column */}
          <article className="space-y-6 lg:col-span-8">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {post.category && <Badge variant="primary">{post.category.nameVi}</Badge>}
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Clock className="h-3.5 w-3.5" /> {post.readingMinutes} phút đọc
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Eye className="h-3.5 w-3.5" /> {formatNumber(post.viewCount + 1)} lượt xem
                </span>
              </div>
              <h1 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                {post.titleVi}
              </h1>
              {post.excerptVi && <p className="text-base leading-relaxed text-muted">{post.excerptVi}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-3 text-xs text-muted">
                <span>
                  Tác giả: <strong className="text-ink">{post.author.fullName}</strong>
                </span>
                <span>
                  Xuất bản:{' '}
                  {(post.publishedAt || post.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
            </header>

            {post.coverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.coverImage}
                alt={post.titleVi}
                className="max-h-[420px] w-full rounded-2xl border border-border object-cover"
              />
            )}

            {/* Structured Content Blocks (Safe XSS-free Rendering) */}
            <Card className="space-y-4 p-6 sm:p-8">
              {blocks.map((block, idx) => {
                if (block.type === 'h2') {
                  return (
                    <h2
                      key={idx}
                      id={block.id}
                      className="scroll-mt-24 pt-4 font-display text-xl font-extrabold text-ink sm:text-2xl"
                    >
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'h3') {
                  return (
                    <h3
                      key={idx}
                      id={block.id}
                      className="scroll-mt-24 pt-2 font-display text-lg font-bold text-ink"
                    >
                      {block.text}
                    </h3>
                  );
                }
                if (block.type === 'ul') {
                  return (
                    <ul key={idx} className="list-disc space-y-1.5 pl-6 text-sm leading-relaxed text-ink sm:text-base">
                      {block.items.map((it, i) => (
                        <li key={i}>{it}</li>
                      ))}
                    </ul>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className="rounded-r-xl border-l-4 border-primary bg-indigo-50/50 px-4 py-3 text-sm italic text-ink dark:bg-indigo-950/30"
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                if (block.type === 'math') {
                  return (
                    <div
                      key={idx}
                      className="overflow-x-auto rounded-xl border border-border bg-canvas px-4 py-3 text-center font-mono text-sm font-semibold text-primary"
                    >
                      {block.formula}
                    </div>
                  );
                }
                if (block.type === 'table') {
                  return (
                    <div key={idx} className="overflow-x-auto rounded-xl border border-border">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="bg-canvas text-xs font-bold uppercase text-muted">
                          <tr>
                            {block.headers.map((h, i) => (
                              <th key={i} className="border-b border-border px-4 py-2.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {block.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-4 py-2.5 text-ink">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                if (block.type === 'image') {
                  return (
                    <figure key={idx} className="space-y-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={block.url} alt={block.alt} className="w-full rounded-xl border border-border" />
                      <figcaption className="text-center text-xs text-muted">{block.alt}</figcaption>
                    </figure>
                  );
                }
                if (block.type === 'video') {
                  return (
                    <div key={idx} className="rounded-xl border border-border bg-canvas p-4 text-sm">
                      <a href={block.url} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
                        ▶ Xem video nhúng: {block.url}
                      </a>
                    </div>
                  );
                }
                if (block.type === 'audio') {
                  return (
                    <audio key={idx} controls src={block.url} className="w-full" />
                  );
                }
                return (
                  <p key={idx} className="text-sm leading-relaxed text-ink sm:text-base">
                    {block.text}
                  </p>
                );
              })}

              {/* Attachment & Embedded Game / Worksheet */}
              {(post.attachmentUrl || post.embeddedGameSlug) && (
                <div className="mt-6 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
                  {post.attachmentUrl && (
                    <a
                      href={post.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-border bg-canvas p-4 hover:border-primary"
                    >
                      <Download className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-bold text-ink">Tải tài liệu đính kèm</p>
                        <p className="text-xs text-muted">Mở file tải xuống từ bài viết</p>
                      </div>
                    </a>
                  )}
                  {post.embeddedGameSlug && (
                    <Link
                      href={`/games`}
                      className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 hover:border-accent dark:border-amber-900/50 dark:bg-amber-950/20"
                    >
                      <Gamepad2 className="h-5 w-5 text-accent" />
                      <div>
                        <p className="text-sm font-bold text-ink">Trò chơi tương tác đính kèm</p>
                        <p className="text-xs text-muted">Mẫu trò chơi: {post.embeddedGameSlug}</p>
                      </div>
                    </Link>
                  )}
                </div>
              )}
            </Card>

            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((pt) => (
                  <Link
                    key={pt.tag.id}
                    href={`/blog?tag=${pt.tag.slug}`}
                    className="rounded-lg border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted hover:border-primary hover:text-primary"
                  >
                    #{pt.tag.nameVi}
                  </Link>
                ))}
              </div>
            )}

            {/* Bookmark, Share & Comments */}
            <ArticleActionsClient
              postId={post.id}
              postUrl={postUrl}
              isLoggedIn={Boolean(user)}
              initialSaved={isSaved}
              initialComments={post.comments.map((c) => ({
                id: c.id,
                authorName: c.author?.fullName || c.guestName || 'Khách',
                content: c.content,
                createdAt: c.createdAt.toLocaleDateString('vi-VN'),
              }))}
            />
          </article>

          {/* Sticky Sidebar: Auto-TOC + Related Articles */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-20 space-y-6">
              {headings.length > 0 && (
                <Card>
                  <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-ink">
                    <ListTree className="h-4 w-4 text-primary" /> Mục lục tự động
                  </div>
                  <nav aria-label="Mục lục bài viết" className="space-y-1.5 text-xs">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className={`block rounded-lg py-1 text-muted hover:text-primary ${
                          h.level === 3 ? 'pl-4' : 'font-semibold text-ink'
                        }`}
                      >
                        {h.text}
                      </a>
                    ))}
                  </nav>
                </Card>
              )}

              <Card>
                <h2 className="mb-3 font-display text-sm font-bold text-ink">Bài viết liên quan</h2>
                <div className="space-y-3">
                  {relatedPosts.length === 0 ? (
                    <p className="text-xs text-muted">Chưa có thêm bài viết cùng danh mục.</p>
                  ) : (
                    relatedPosts.map((rp) => (
                      <Link
                        key={rp.id}
                        href={`/blog/${rp.slug}`}
                        className="block rounded-xl border border-border bg-canvas p-3 hover:border-primary"
                      >
                        <p className="text-sm font-bold text-ink">{rp.titleVi}</p>
                        <p className="mt-1 text-xs text-muted">{rp.readingMinutes} phút đọc</p>
                      </Link>
                    ))
                  )}
                </div>
                <Link href="/blog" className="mt-4 block">
                  <Button variant="outline" size="sm" className="w-full">
                    Xem tất cả bài viết
                  </Button>
                </Link>
              </Card>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
