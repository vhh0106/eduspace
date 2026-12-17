'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Loader2,
  Lock,
  PlayCircle,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';

interface LessonData {
  id: string;
  title: string;
  contentType: string;
  durationMin: number;
  isPreview: boolean;
  locked: boolean;
  videoUrl: string | null;
  content: string | null;
  quiz: Array<{ prompt: string; options: string[] }>;
}

interface SectionData {
  id: string;
  title: string;
  lessons: LessonData[];
}

interface ProgressData {
  lessonId: string;
  lastPositionSec: number;
  quizScore: number | null;
  completedAt: string | null;
}

interface CoursePayload {
  course: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    instructor: string;
    level: string;
    priceVnd: number;
    lessonsCount: number;
    sections: SectionData[];
  };
  enrollment: {
    id: string;
    progressPercent: number;
    lastLessonId: string | null;
    completedAt: string | null;
    certificateCode: string | null;
    progress: ProgressData[];
  } | null;
}

export function CoursePlayerClient({ slug, isLoggedIn }: { slug: string; isLoggedIn: boolean }) {
  const [data, setData] = useState<CoursePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/courses/${slug}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.data) {
        const payload = json.data as CoursePayload;
        setData(payload);
        const allLessons = payload.course.sections.flatMap((s) => s.lessons);
        setActiveLessonId((prev) => prev || payload.enrollment?.lastLessonId || allLessons[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  async function handleEnroll() {
    setEnrolling(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/courses/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'enroll' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể ghi danh khóa học.');
        return;
      }
      setFeedback('Ghi danh khóa học thành công! Chúc bạn học tập hiệu quả.');
      await loadCourse();
    } finally {
      setEnrolling(false);
    }
  }

  async function handleCompleteLesson(lesson: LessonData) {
    setCompleting(true);
    setError(null);
    setFeedback(null);
    try {
      const answers =
        lesson.contentType === 'QUIZ' ? lesson.quiz.map((_, i) => quizAnswers[i] || '') : undefined;
      const res = await fetch(`/api/v1/courses/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete_lesson',
          lessonId: lesson.id,
          quizAnswers: answers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể hoàn thành bài học.');
        return;
      }
      if (!json.data.passed) {
        setError(json.data.message || 'Chưa đạt điểm tối thiểu.');
        return;
      }
      setFeedback(
        json.data.justCompleted
          ? 'Chúc mừng! Bạn đã hoàn thành 100% khóa học và được cấp Chứng nhận (+100 XP)!'
          : `Đã hoàn thành bài học${json.data.quizScore !== null ? ` (Điểm quiz: ${json.data.quizScore}%)` : ''} (+20 XP)!`
      );
      setQuizAnswers({});
      await loadCourse();
    } finally {
      setCompleting(false);
    }
  }

  async function handleBookmarkPosition(lessonId: string) {
    await fetch(`/api/v1/courses/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_position', lessonId, positionSec: 120 }),
    });
    setFeedback('Đã lưu vị trí học hiện tại để tiếp tục lần sau.');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted">
        <Loader2 className="mr-2 h-6 w-6 animate-spin text-primary" />
        Đang tải nội dung khóa học...
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-muted">Không tìm thấy khóa học.</p>
        <Link href="/courses" className="mt-3 inline-block text-sm font-bold text-primary hover:underline">
          Quay lại danh sách khóa học
        </Link>
      </Card>
    );
  }

  const { course, enrollment } = data;
  const allLessons = course.sections.flatMap((s) => s.lessons);
  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0] || null;
  const completedIds = new Set(
    (enrollment?.progress || []).filter((p) => p.completedAt).map((p) => p.lessonId)
  );

  return (
    <div className="space-y-6">
      <Link href="/courses" className="text-sm font-semibold text-primary hover:underline">
        ← Quay lại danh sách khóa học
      </Link>

      {/* Course Header */}
      <Card className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant={course.priceVnd === 0 ? 'success' : 'accent'}>
              {course.priceVnd === 0 ? 'Miễn phí' : formatVnd(course.priceVnd)}
            </Badge>
            <Badge variant="neutral">{course.level}</Badge>
            <Badge variant="primary">{course.lessonsCount} bài học</Badge>
          </div>
          <h1 className="text-2xl font-extrabold text-ink">{course.title}</h1>
          <p className="text-sm text-muted">
            Giảng viên: <strong className="text-ink">{course.instructor}</strong> · {course.summary}
          </p>
        </div>

        <div className="min-w-[220px] space-y-2">
          {enrollment ? (
            <>
              <div className="flex justify-between text-xs font-bold text-primary">
                <span>Tiến độ hoàn thành</span>
                <span>{enrollment.progressPercent}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${enrollment.progressPercent}%` }}
                />
              </div>
            </>
          ) : isLoggedIn ? (
            <Button size="lg" className="w-full" loading={enrolling} onClick={handleEnroll}>
              {course.priceVnd === 0 ? 'Ghi danh miễn phí ngay' : 'Kiểm tra quyền & Ghi danh'}
            </Button>
          ) : (
            <Link href="/login">
              <Button size="lg" className="w-full">
                Đăng nhập để ghi danh
              </Button>
            </Link>
          )}
        </div>
      </Card>

      {/* Certificate Banner */}
      {enrollment?.certificateCode && (
        <Card className="border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-surface to-emerald-50 dark:from-amber-950/20 dark:to-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="h-10 w-10 text-amber-500" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Chứng nhận hoàn thành khóa học EduSpace
                </p>
                <h2 className="text-lg font-extrabold text-ink">{course.title}</h2>
                <p className="font-mono text-xs text-muted">
                  Mã xác thực chứng nhận: <strong className="text-ink">{enrollment.certificateCode}</strong>
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              In / Lưu PDF chứng nhận
            </Button>
          </div>
        </Card>
      )}

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-danger">
          {error}{' '}
          {course.priceVnd > 0 && !enrollment && (
            <Link href="/shop" className="underline">
              Đi tới Cửa hàng →
            </Link>
          )}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Main Split: Player + Curriculum Sidebar */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {!activeLesson ? (
            <Card className="py-10 text-center text-sm text-muted">Khóa học chưa có bài giảng nào.</Card>
          ) : activeLesson.locked ? (
            <Card className="space-y-4 py-12 text-center">
              <Lock className="mx-auto h-10 w-10 text-muted" />
              <h2 className="text-lg font-bold text-ink">{activeLesson.title}</h2>
              <p className="text-sm text-muted">Hãy ghi danh khóa học để mở khóa toàn bộ nội dung bài giảng này.</p>
            </Card>
          ) : (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <Badge variant="primary">{activeLesson.contentType}</Badge>
                  <h2 className="mt-1 text-xl font-bold text-ink">{activeLesson.title}</h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Clock className="h-3.5 w-3.5" /> {activeLesson.durationMin} phút
                </span>
              </div>

              {activeLesson.contentType === 'VIDEO' && activeLesson.videoUrl && (
                <div className="aspect-video overflow-hidden rounded-2xl bg-black">
                  <iframe
                    src={activeLesson.videoUrl}
                    title={activeLesson.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              {activeLesson.content && (
                <div className="whitespace-pre-line rounded-2xl bg-canvas p-5 text-sm leading-relaxed text-ink">
                  {activeLesson.content}
                </div>
              )}

              {activeLesson.contentType === 'QUIZ' && activeLesson.quiz.length > 0 && (
                <div className="space-y-4">
                  {activeLesson.quiz.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-2 rounded-2xl border border-border bg-canvas p-4">
                      <p className="text-sm font-bold text-ink">
                        Câu {qIdx + 1}: {q.prompt}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: opt }))}
                            className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-semibold transition ${
                              quizAnswers[qIdx] === opt
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-surface text-ink hover:border-primary/40'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {enrollment && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Button size="sm" variant="outline" onClick={() => handleBookmarkPosition(activeLesson.id)}>
                    Lưu vị trí đang học
                  </Button>
                  <Button
                    loading={completing}
                    onClick={() => handleCompleteLesson(activeLesson)}
                    variant={completedIds.has(activeLesson.id) ? 'secondary' : 'primary'}
                  >
                    <Sparkles className="h-4 w-4" />
                    {completedIds.has(activeLesson.id)
                      ? 'Đã hoàn thành (Học lại / Làm lại)'
                      : activeLesson.contentType === 'QUIZ'
                      ? 'Nộp bài kiểm tra & Hoàn thành'
                      : 'Đánh dấu hoàn thành bài học (+20 XP)'}
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Curriculum Sidebar */}
        <Card className="h-fit space-y-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-ink">
            <BookOpen className="h-4 w-4 text-primary" />
            Nội dung khóa học
          </h3>
          <div className="space-y-4">
            {course.sections.map((sec) => (
              <div key={sec.id} className="space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{sec.title}</p>
                <ul className="space-y-1">
                  {sec.lessons.map((l) => {
                    const isDone = completedIds.has(l.id);
                    const isActive = activeLesson?.id === l.id;
                    const Icon =
                      l.locked
                        ? Lock
                        : isDone
                        ? CheckCircle2
                        : l.contentType === 'VIDEO'
                        ? PlayCircle
                        : l.contentType === 'QUIZ'
                        ? HelpCircle
                        : FileText;
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveLessonId(l.id);
                            setQuizAnswers({});
                            setError(null);
                            setFeedback(null);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                            isActive
                              ? 'bg-primary text-white'
                              : 'bg-canvas text-ink hover:bg-primary/10'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Icon className={`h-4 w-4 shrink-0 ${isDone && !isActive ? 'text-emerald-600' : ''}`} />
                            <span className="truncate">{l.title}</span>
                          </span>
                          <span className="shrink-0 opacity-75">{l.durationMin}p</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
