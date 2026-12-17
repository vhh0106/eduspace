import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ResourceLibraryClient } from '@/modules/resources/ResourceLibraryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kho Học liệu Số (Digital Resource Library)',
  description: 'Tìm kiếm giáo án, đề thi, phiếu học tập, flashcard, slide PowerPoint chuẩn chương trình GDPT 2018.',
};

export default async function ResourcesPage() {
  const [user, resources] = await Promise.all([
    getCurrentUser(),
    db.resource.findMany({
      where: { visibility: 'PUBLIC' },
      orderBy: [{ downloadCount: 'desc' }, { createdAt: 'desc' }],
      take: 60,
      include: { author: { select: { fullName: true } } },
    }),
  ]);

  const favIds = user
    ? new Set(
        (
          await db.resourceFavorite.findMany({
            where: { userId: user.id },
            select: { resourceId: true },
          })
        ).map((f) => f.resourceId)
      )
    : new Set<string>();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ResourceLibraryClient
          isLoggedIn={Boolean(user)}
          initialResources={resources.map((r) => ({
            id: r.id,
            slug: r.slug,
            title: r.title,
            description: r.description,
            resourceType: r.resourceType,
            gradeLevel: r.gradeLevel,
            subject: r.subject,
            textbookSeries: r.textbookSeries,
            fileFormat: r.fileFormat,
            fileUrl: r.fileUrl,
            isFree: r.isFree,
            priceVnd: r.priceVnd,
            licenseType: r.licenseType,
            downloadCount: r.downloadCount,
            authorName: r.author.fullName,
            favorited: favIds.has(r.id),
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
