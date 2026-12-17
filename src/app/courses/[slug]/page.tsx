import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CoursePlayerClient } from '@/modules/lms/CoursePlayerClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await db.course.findUnique({ where: { slug } });
  return course ? { title: `${course.title} — EduSpace LMS`, description: course.summary } : { title: 'Không tìm thấy khóa học' };
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [user, course] = await Promise.all([getCurrentUser(), db.course.findUnique({ where: { slug } })]);
  if (!course) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <CoursePlayerClient slug={slug} isLoggedIn={Boolean(user)} />
      </main>
      <SiteFooter />
    </div>
  );
}
