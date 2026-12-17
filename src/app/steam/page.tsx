import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SteamHubClient } from '@/modules/steam/SteamHubClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'STEAM Education Hub — Dự án 8 bước EDP',
  description: 'Thư viện dự án STEAM từ Mầm non đến THPT, nhật ký 8 bước Engineering Design Process và triển lãm sản phẩm học sinh có kiểm duyệt.',
};

export default async function SteamPage() {
  const [user, projects] = await Promise.all([
    getCurrentUser(),
    db.steamProject.findMany({ orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }] }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <SteamHubClient
          isLoggedIn={Boolean(user)}
          projects={projects.map((p) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            summary: p.summary,
            gradeBand: p.gradeBand,
            difficulty: p.difficulty,
            durationMin: p.durationMin,
            pillars: p.pillars,
            materials: p.materials,
            costLevel: p.costLevel,
            groupMode: p.groupMode,
            groupSize: p.groupSize,
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
