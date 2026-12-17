import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SteamProjectClient } from '@/modules/steam/SteamProjectClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await db.steamProject.findUnique({ where: { slug } });
  return project
    ? { title: `${project.title} — Dự án STEAM`, description: project.summary }
    : { title: 'Không tìm thấy dự án STEAM' };
}

export default async function SteamProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [user, project] = await Promise.all([getCurrentUser(), db.steamProject.findUnique({ where: { slug } })]);
  if (!project) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <SteamProjectClient
          isLoggedIn={Boolean(user)}
          safetyNote={project.safetyNote}
          project={{
            id: project.id,
            slug: project.slug,
            title: project.title,
            summary: project.summary,
            gradeBand: project.gradeBand,
            difficulty: project.difficulty,
            durationMin: project.durationMin,
            pillars: project.pillars,
            materials: project.materials,
            costLevel: project.costLevel,
            groupMode: project.groupMode,
            groupSize: project.groupSize,
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
