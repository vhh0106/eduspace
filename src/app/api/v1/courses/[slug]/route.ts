import { randomBytes } from 'crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';
import { awardXp, todayKeyVN } from '@/modules/gamification/engine';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('enroll') }),
  z.object({
    action: z.literal('save_position'),
    lessonId: z.string().min(1),
    positionSec: z.number().int().min(0).max(86_400),
  }),
  z.object({
    action: z.literal('complete_lesson'),
    lessonId: z.string().min(1),
    quizAnswers: z.array(z.string()).optional(),
  }),
]);

function gradeQuiz(quiz: Array<{ answer: string }>, answers: string[] = []): number {
  if (quiz.length === 0) return 100;
  const correct = quiz.filter((q, i) => (answers[i] || '').trim() === q.answer.trim()).length;
  return Math.round((correct / quiz.length) * 100);
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const user = await getCurrentUser();
    const course = await db.course.findUnique({
      where: { slug },
      include: {
        sections: {
          orderBy: { position: 'asc' },
          include: { lessons: { orderBy: { position: 'asc' } } },
        },
      },
    });
    if (!course) return fail('NOT_FOUND', 'Không tìm thấy khóa học.', 404);

    const enrollment = user
      ? await db.courseEnrollment.findUnique({
          where: { courseId_userId: { courseId: course.id, userId: user.id } },
          include: { progress: true },
        })
      : null;

    // Paid lesson content hidden unless enrolled or preview
    const canAccess = (isPreview: boolean) => isPreview || Boolean(enrollment);
    return ok({
      course: {
        ...course,
        sections: course.sections.map((s) => ({
          ...s,
          lessons: s.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            contentType: l.contentType,
            durationMin: l.durationMin,
            isPreview: l.isPreview,
            locked: !canAccess(l.isPreview),
            videoUrl: canAccess(l.isPreview) ? l.videoUrl : null,
            content: canAccess(l.isPreview) ? l.content : null,
            // Never leak quiz answers to client
            quiz: canAccess(l.isPreview)
              ? ((l.quizJson as Array<{ prompt: string; options: string[] }> | null) || []).map((q) => ({
                  prompt: q.prompt,
                  options: q.options,
                }))
              : [],
          })),
        })),
      },
      enrollment,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để học khóa học.', 401);

    const { slug } = await params;
    const course = await db.course.findUnique({
      where: { slug },
      include: { sections: { include: { lessons: true } } },
    });
    if (!course) return fail('NOT_FOUND', 'Không tìm thấy khóa học.', 404);

    const input = actionSchema.parse(await req.json());

    if (input.action === 'enroll') {
      const existing = await db.courseEnrollment.findUnique({
        where: { courseId_userId: { courseId: course.id, userId: user.id } },
      });
      if (existing) return ok(existing);

      if (course.priceVnd > 0) {
        // Server-side entitlement verification for paid courses
        const entitlement = await db.entitlement.findFirst({
          where: { userId: user.id, revokedAt: null, product: { slug: `course-${course.slug}` } },
        });
        const isStaff = user.roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));
        if (!entitlement && !isStaff) {
          return fail(
            'PAYMENT_REQUIRED',
            `Khóa học trả phí (${course.priceVnd.toLocaleString('vi-VN')}đ). Vui lòng mua khóa học tại Cửa hàng để ghi danh.`,
            402
          );
        }
      }

      const enrollment = await db.$transaction(async (tx) => {
        const e = await tx.courseEnrollment.create({ data: { courseId: course.id, userId: user.id } });
        await tx.course.update({ where: { id: course.id }, data: { enrolledCount: { increment: 1 } } });
        return e;
      });
      return ok(enrollment, undefined, 201);
    }

    const enrollment = await db.courseEnrollment.findUnique({
      where: { courseId_userId: { courseId: course.id, userId: user.id } },
    });
    if (!enrollment) return fail('FORBIDDEN', 'Bạn cần ghi danh khóa học trước.', 403);

    const allLessons = course.sections.flatMap((s) => s.lessons);
    const lesson = allLessons.find((l) => l.id === input.lessonId);
    if (!lesson) return fail('NOT_FOUND', 'Không tìm thấy bài học trong khóa này.', 404);

    if (input.action === 'save_position') {
      const p = await db.$transaction(async (tx) => {
        const progress = await tx.lessonProgress.upsert({
          where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: lesson.id } },
          update: { lastPositionSec: input.positionSec },
          create: { enrollmentId: enrollment.id, lessonId: lesson.id, lastPositionSec: input.positionSec },
        });
        await tx.courseEnrollment.update({ where: { id: enrollment.id }, data: { lastLessonId: lesson.id } });
        return progress;
      });
      return ok(p);
    }

    // complete_lesson
    const quiz = (lesson.quizJson as Array<{ prompt: string; options: string[]; answer: string }> | null) || [];
    const quizScore = lesson.contentType === 'QUIZ' ? gradeQuiz(quiz, input.quizAnswers) : null;
    if (lesson.contentType === 'QUIZ' && (quizScore ?? 0) < 50) {
      return ok({ passed: false, quizScore, message: 'Em cần đạt tối thiểu 50% để hoàn thành bài kiểm tra. Hãy thử lại nhé!' });
    }

    const result = await db.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: lesson.id } },
        update: { completedAt: new Date(), quizScore },
        create: { enrollmentId: enrollment.id, lessonId: lesson.id, completedAt: new Date(), quizScore },
      });

      const completedCount = await tx.lessonProgress.count({
        where: { enrollmentId: enrollment.id, completedAt: { not: null } },
      });
      const progressPercent = allLessons.length === 0 ? 100 : Math.round((completedCount / allLessons.length) * 100);
      const justCompleted = progressPercent >= 100 && !enrollment.completedAt;

      const updatedEnrollment = await tx.courseEnrollment.update({
        where: { id: enrollment.id },
        data: {
          progressPercent,
          lastLessonId: lesson.id,
          ...(justCompleted
            ? {
                completedAt: new Date(),
                certificateCode: `EDU-CERT-${randomBytes(4).toString('hex').toUpperCase()}`,
              }
            : {}),
        },
      });

      await awardXp(tx, { userId: user.id, source: 'LESSON', refKey: `lesson:${lesson.id}`, amount: 20, coins: 5 });
      await awardXp(tx, {
        userId: user.id,
        source: 'QUEST',
        refKey: `quest:daily-lesson:${todayKeyVN()}`,
        amount: 20,
        coins: 5,
      });
      if (justCompleted) {
        await awardXp(tx, { userId: user.id, source: 'COURSE', refKey: `course:${course.id}`, amount: 100, coins: 30 });
      }
      return { enrollment: updatedEnrollment, justCompleted };
    });

    return ok({ passed: true, quizScore, ...result });
  } catch (err) {
    return handleApiError(err);
  }
}
