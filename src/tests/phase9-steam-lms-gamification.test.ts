import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { containsPersonalInfo, countCompletedEdpSteps, EDP_STEPS } from '@/modules/steam/edp';
import { awardXp, computeNextStreak, levelFromXp, xpRequiredForLevel } from '@/modules/gamification/engine';

describe('Phase 9 — STEAM Hub (8-step EDP), LMS & Child-Safe Gamification', () => {
  it('validates 8-step EDP helpers and child-safety personal info filter', () => {
    expect(EDP_STEPS).toHaveLength(8);
    expect(
      countCompletedEdpSteps({
        ask: 'Làm thế nào để xây cầu giấy chịu được chai nước 500ml?',
        research: 'Tìm hiểu kết cấu tam giác và nếp gấp tăng độ cứng.',
        imagine: 'Quá ngắn',
      })
    ).toBe(2);

    expect(containsPersonalInfo('Liên hệ 0912345678 để xem thêm')).toBe(true);
    expect(containsPersonalInfo('Email em là test@gmail.com')).toBe(true);
    expect(containsPersonalInfo('Xem trên facebook.com/abc')).toBe(true);
    expect(containsPersonalInfo('Cây cầu giấy chịu được 1.5kg nước')).toBe(false);
  });

  it('computes XP levels and child-safe streaks accurately', () => {
    expect(xpRequiredForLevel(1)).toBe(0);
    expect(xpRequiredForLevel(2)).toBe(200);
    expect(xpRequiredForLevel(3)).toBe(600);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(199)).toBe(1);
    expect(levelFromXp(200)).toBe(2);
    expect(levelFromXp(650)).toBe(3);

    expect(computeNextStreak(null, '2026-12-17', 0)).toEqual({ streakDays: 1, changed: true });
    expect(computeNextStreak('2026-12-16', '2026-12-17', 3)).toEqual({ streakDays: 4, changed: true });
    expect(computeNextStreak('2026-12-17', '2026-12-17', 4)).toEqual({ streakDays: 4, changed: false });
    expect(computeNextStreak('2026-12-10', '2026-12-17', 5)).toEqual({ streakDays: 1, changed: true });
  });

  it('enforces idempotent XP awarding, STEAM moderated submission, and LMS enrollment in PostgreSQL', async () => {
    const [student, project, course] = await Promise.all([
      db.user.findUnique({ where: { email: 'student@eduspace.local' } }),
      db.steamProject.findFirst({ where: { slug: 'thiet-ke-cau-giay-chiu-luc' } }),
      db.course.findFirst({ where: { slug: 'ung-dung-ai-trong-day-hoc-hien-dai' }, include: { sections: { include: { lessons: true } } } }),
    ]);
    expect(student).toBeTruthy();
    expect(project).toBeTruthy();
    expect(course).toBeTruthy();
    expect(course!.sections.length).toBeGreaterThan(0);

    const refKey = `test-phase9-${Date.now()}`;
    let submissionId: string | null = null;
    let enrollmentId: string | null = null;

    try {
      // 1. Idempotent XP award
      const first = await db.$transaction((tx) =>
        awardXp(tx, { userId: student!.id, source: 'QUEST', refKey, amount: 25, coins: 5 })
      );
      const duplicate = await db.$transaction((tx) =>
        awardXp(tx, { userId: student!.id, source: 'QUEST', refKey, amount: 25, coins: 5 })
      );
      expect(first).toBeTruthy();
      expect(duplicate).toBeNull();

      // 2. STEAM 8-step EDP submission
      const sub = await db.steamSubmission.create({
        data: {
          projectId: project!.id,
          authorId: student!.id,
          title: '[TEST] Cầu giấy hình vòm',
          description: 'Mô hình cầu giấy sử dụng kết cấu tam giác chịu lực 1.2kg.',
          edpJson: {
            ask: 'Làm cầu giấy chịu tải trọng 1kg.',
            research: 'Tìm hiểu hình tam giác bền vững.',
            imagine: 'Thiết kế vòm kết hợp dầm gấp sóng.',
            plan: 'Dùng 4 tờ A4 và băng dính giấy.',
          },
          completedSteps: 4,
          status: 'PENDING',
        },
      });
      submissionId = sub.id;
      expect(sub.status).toBe('PENDING');

      // 3. LMS Enrollment + Lesson Progress
      const firstLesson = course!.sections[0].lessons[0];
      const enr = await db.courseEnrollment.upsert({
        where: { courseId_userId: { courseId: course!.id, userId: student!.id } },
        update: {},
        create: { courseId: course!.id, userId: student!.id },
      });
      enrollmentId = enr.id;

      const prog = await db.lessonProgress.upsert({
        where: { enrollmentId_lessonId: { enrollmentId: enr.id, lessonId: firstLesson.id } },
        update: { lastPositionSec: 95, completedAt: new Date() },
        create: { enrollmentId: enr.id, lessonId: firstLesson.id, lastPositionSec: 95, completedAt: new Date() },
      });
      expect(prog.lastPositionSec).toBe(95);
    } finally {
      if (submissionId) await db.steamSubmission.delete({ where: { id: submissionId } }).catch(() => {});
      if (enrollmentId) await db.courseEnrollment.delete({ where: { id: enrollmentId } }).catch(() => {});
      await db.xpEvent.deleteMany({ where: { userId: student!.id, refKey } });
    }
  });
});
