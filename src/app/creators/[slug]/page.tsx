import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, ShoppingBag, Store } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { CreatorFollowButton } from '@/modules/creator/CreatorFollowButton';
import { formatVnd } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const creator = await db.creatorProfile.findUnique({ where: { slug } });
  return creator
    ? { title: `${creator.displayName} — Cửa hàng Tác giả EduSpace`, description: creator.bio || undefined }
    : { title: 'Không tìm thấy tác giả' };
}

export default async function CreatorStorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [user, creator] = await Promise.all([
    getCurrentUser(),
    db.creatorProfile.findUnique({
      where: { slug },
      include: {
        listings: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          include: { product: true },
        },
      },
    }),
  ]);

  if (!creator) notFound();

  const isFollowing = user
    ? Boolean(
        await db.creatorFollower.findUnique({
          where: { creatorId_userId: { creatorId: creator.id, userId: user.id } },
        })
      )
    : false;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-2 border-primary/15 bg-gradient-to-r from-indigo-50 via-surface to-cyan-50 p-6 dark:from-indigo-950/30 dark:to-cyan-950/20 sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Store className="h-3.5 w-3.5" />
                Cửa hàng Tác giả EduSpace
              </div>
              <h1 className="flex items-center gap-2 text-2xl font-extrabold text-ink sm:text-3xl">
                {creator.displayName}
                {creator.isVerified && <BadgeCheck className="h-6 w-6 text-primary" />}
              </h1>
              <p className="max-w-2xl text-sm text-muted">
                {creator.bio || 'Tác giả biên soạn học liệu số chính thức trên hệ sinh thái EduSpace.'}
              </p>
            </div>
            <CreatorFollowButton
              slug={creator.slug}
              initialFollowing={isFollowing}
              initialCount={creator.followersCount}
              isLoggedIn={Boolean(user)}
            />
          </div>
        </Card>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-ink">
            Học liệu đã xuất bản ({creator.listings.length})
          </h2>
          {creator.listings.length === 0 ? (
            <Card className="py-10 text-center text-sm text-muted">
              Tác giả này chưa có học liệu nào được xuất bản công khai.
            </Card>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {creator.listings.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">{item.categoryName}</Badge>
                      <span className="font-extrabold text-primary">{formatVnd(item.priceVnd)}</span>
                    </div>
                    <h3 className="font-bold text-ink">{item.title}</h3>
                    <p className="line-clamp-3 text-xs text-muted">{item.summary}</p>
                    {item.product && (
                      <p className="text-[11px] text-muted">Đã bán: {item.product.soldCount} lượt</p>
                    )}
                  </div>
                  <Link href="/shop">
                    <Button size="sm" className="w-full">
                      <ShoppingBag className="h-4 w-4" />
                      Mua tại Cửa hàng
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
