import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { GamesHubClient } from '@/modules/games/GamesHubClient';
import type { GameContentItem } from '@/modules/games/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '40 Trò chơi Học tập Tương tác & Thi đấu PIN',
  description:
    'Tạo 1 bộ nội dung và biến hóa thành 40 trò chơi giáo dục tương tác. Hỗ trợ mở phòng thi đấu mã PIN 6 số cho lớp học.',
};

export default async function GamesPage() {
  const [user, games] = await Promise.all([
    getCurrentUser(),
    db.gameActivity.findMany({
      where: { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { author: { select: { fullName: true } } },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <GamesHubClient
          isLoggedIn={Boolean(user)}
          initialGames={games.map((g) => ({
            id: g.id,
            title: g.title,
            templateSlug: g.templateSlug,
            subject: g.subject,
            gradeLevel: g.gradeLevel,
            playCount: g.playCount,
            authorName: g.author.fullName,
            items: (g.itemsJson as unknown as GameContentItem[]) || [],
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
