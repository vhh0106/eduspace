import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AiHubClient } from '@/modules/ai/AiHubClient';
import type { WorksheetQuestionDef } from '@/modules/ai/worksheet-grader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Studio Giáo viên — Giáo án 5512, Đề thi 7991, Flashcard & Worksheet',
  description:
    '8 Studio AI chuyên sâu chạy Gemini API cho giáo viên Việt Nam: Giáo án CV 5512, Đề kiểm tra CV 7991 liên thông Trộn mã đề, Nhận xét TT22, Flashcard & Bài tập tự chấm.',
};

export default async function AiHubPage() {
  const user = await getCurrentUser();

  const [history, decks, worksheets] = await Promise.all([
    user
      ? db.aiGeneration.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 15,
        })
      : [],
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
              Đang tải AI Studio Giáo viên...
            </div>
          }
        >
          <AiHubClient
            isLoggedIn={Boolean(user)}
            geminiConfigured={Boolean(process.env.GEMINI_API_KEY)}
            initialCredits={user?.creditBalance ?? 0}
            initialHistory={history.map((h) => ({
              id: h.id,
              toolSlug: h.toolSlug,
              provider: h.provider,
              model: h.model,
              outputText: h.outputText,
              creditsCharged: h.creditsCharged,
              createdAt: h.createdAt.toLocaleString('vi-VN'),
            }))}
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
