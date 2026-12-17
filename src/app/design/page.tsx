import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DesignStudioClient } from '@/modules/design/DesignStudioClient';
import type { DesignElement } from '@/modules/design/presets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Education Design Studio — Thiết kế Học liệu Kéo-Thả',
  description: 'Thiết kế Flashcard, Worksheet, Giấy khen, Chứng nhận, Poster khổ A3/A4/16:9 và xuất PDF chất lượng in, PNG, JPG.',
};

export default async function DesignStudioPage() {
  const user = await getCurrentUser();
  const projects = await db.designProject.findMany({
    where: user
      ? { OR: [{ authorId: user.id }, { isTemplate: true }] }
      : { isTemplate: true },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <DesignStudioClient
          isLoggedIn={Boolean(user)}
          initialProjects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            productKind: p.productKind,
            pageSize: p.pageSize,
            widthPx: p.widthPx,
            heightPx: p.heightPx,
            background: p.background,
            elementsJson: (p.elementsJson as unknown as DesignElement[]) || [],
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
