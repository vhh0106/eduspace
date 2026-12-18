import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AiHubClient } from '@/modules/ai/AiHubClient';
import type { WorksheetQuestionDef } from '@/modules/ai/worksheet-grader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Thẻ Flashcard & Phiếu bài tập Tự chấm — EduSpace',
  description:
    'Tạo bộ thẻ lật Flashcard ôn tập và phiếu bài tập trực tuyến chấm điểm tự động ngay cho học sinh.',
};

export default async function AiHubPage({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string; tab?: string }>;
}) {
  const params = await searchParams;
  if (params.tool) {
    redirect('/exam-studio');
  }

  const user = await getCurrentUser();

  const [decks, worksheets] = await Promise.all([
    db.flashcardDeck.findMany({
      where: user
        ? { OR: [{ visibility: 'PUBLIC' }, { authorId: user.id }] }
        : { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 15,
      include: { cards: { orderBy: { sortOrder: 'asc' } } },
    }),
    db.interactiveWorksheet.findMany({
      where: user
        ? { OR: [{ visibility: 'PUBLIC' }, { authorId: user.id }] }
        : { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 15,
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">
              Đang tải Thẻ Flashcard &amp; Phiếu bài tập...
            </div>
          }
        >
          <AiHubClient
            isLoggedIn={Boolean(user)}
            initialDecks={decks.map((d) => ({
              id: d.id,
              title: d.title,
              subject: d.subject,
              gradeLevel: d.gradeLevel,
              cards: d.cards,
            }))}
            initialWorksheets={worksheets.map((w) => ({
              id: w.id,
              title: w.title,
              subject: w.subject,
              gradeLevel: w.gradeLevel,
              timeLimitMin: w.timeLimitMin,
              questions: ((w.questionsJson as unknown as WorksheetQuestionDef[]) || []).map((q) => ({
                id: q.id,
                type: q.type,
                prompt: q.prompt,
                points: q.points,
                options: q.options,
              })),
            }))}
          />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
