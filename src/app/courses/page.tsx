import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, GraduationCap, Star, Users } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Khóa học LMS Trực tuyến',
  description: 'Học theo lộ trình bài bản với video bài giảng, bài kiểm tra tương tác, lưu tiến độ và cấp chứng nhận hoàn thành.',
};

export default async function CoursesPage() {
  const [user, courses] = await Promise.all([
    getCurrentUser(),
    db.course.findMany({
      orderBy: [{ isFeatured: 'desc' }, { enrolledCount: 'desc' }],
    }),
  ]);

  const enrollments = user
    ? await db.courseEnrollment.findMany({
        where: { userId: user.id },
        select: { courseId: true, progressPercent: true, certificateCode: true },
      })
    : [];
  const enrollMap = new Map(enrollments.map((e) => [e.courseId, e]));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-primary to-violet-600 p-6 text-white shadow-lg sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <GraduationCap className="h-4 w-4" />
            EduSpace LMS · Học tập theo lộ trình & Cấp chứng nhận
          </div>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Khóa học dành cho Giáo viên & Học sinh</h1>
          <p className="mt-2 max-w-2xl text-sm text-indigo-100 sm:text-base">
            Tự động ghi nhớ vị trí bài học, làm bài kiểm tra cuối chương chấm điểm phía máy chủ và nhận mã chứng nhận hoàn thành ngay khi đạt 100%.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const enr = enrollMap.get(c.id);
            return (
              <Card key={c.id} className="flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={c.priceVnd === 0 ? 'success' : 'accent'}>
                      {c.priceVnd === 0 ? 'Miễn phí' : formatVnd(c.priceVnd)}
                    </Badge>
                    <Badge variant="neutral">{c.level}</Badge>
                  </div>
                  <h2 className="text-lg font-bold text-ink">{c.title}</h2>
                  <p className="line-clamp-3 text-xs text-muted">{c.summary}</p>
                  <p className="text-xs font-semibold text-ink">Giảng viên: {c.instructor}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" /> {c.lessonsCount} bài học
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {c.enrolledCount} học viên
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-500" /> {c.ratingAvg.toFixed(1)}
                    </span>
                  </div>

                  {enr && (
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] font-bold text-primary">
                        <span>Tiến độ của bạn</span>
                        <span>{enr.progressPercent}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${enr.progressPercent}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                <Link href={`/courses/${c.slug}`}>
                  <Button className="w-full" variant={enr ? 'primary' : 'outline'}>
                    {enr?.certificateCode
                      ? 'Xem lại khóa học & Chứng nhận'
                      : enr
                      ? 'Tiếp tục học'
                      : 'Xem chi tiết & Ghi danh'}
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
