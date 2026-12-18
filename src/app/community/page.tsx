import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CommunityHubClient } from '@/modules/community/CommunityHubClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cộng đồng Giáo viên & Diễn đàn Sư phạm',
  description: 'Trao đổi phương pháp giảng dạy, ứng dụng AI, dự án STEAM và chia sẻ học liệu giữa giáo viên toàn quốc.',
};

export default async function CommunityPage() {
  const [user, topics] = await Promise.all([
    getCurrentUser(),
    db.communityTopic.findMany({
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 30,
      include: {
        author: { select: { fullName: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          take: 20,
          include: { author: { select: { fullName: true } } },
        },
      },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <CommunityHubClient
          isLoggedIn={Boolean(user)}
          initialTopics={topics.map((t) => ({
            ...t,
            createdAt: t.createdAt.toISOString(),
            replies: t.replies.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
