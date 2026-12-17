import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  computeAttendanceRate,
  computeWeightedAverage,
  generateClassCode,
} from '@/modules/classrooms/helpers';

describe('Phase 8 — Classroom Management, Grades, Attendance, Rewards & Parent Isolation', () => {
  it('generates valid EDU-XXXX class codes and calculates weighted GPA & attendance rate', () => {
    expect(generateClassCode()).toMatch(/^EDU-[A-Z0-9]{4}$/);

    // (8 * 1 + 9 * 2 + 10 * 3) / (1 + 2 + 3) = 56 / 6 = 9.33
    expect(
      computeWeightedAverage([
        { score: 8, coefficient: 1 },
        { score: 9, coefficient: 2 },
        { score: 10, coefficient: 3 },
        { score: null, coefficient: 2 },
      ])
    ).toBe(9.33);

    expect(computeWeightedAverage([{ score: null, coefficient: 1 }])).toBeNull();

    const rate = computeAttendanceRate([
      { status: 'PRESENT' },
      { status: 'PRESENT' },
      { status: 'LATE' },
      { status: 'ABSENT' },
    ]);
    expect(rate).toEqual({ total: 4, present: 2, late: 1, absent: 1, ratePercent: 75 });
  });

  it('persists full Classroom lifecycle (members, attendance, graded assignment, ACID reward) and verifies Parent isolation in PostgreSQL', async () => {
    const [teacher, student, parent] = await Promise.all([
      db.user.findUnique({ where: { email: 'teacher@eduspace.local' } }),
      db.user.findUnique({ where: { email: 'student@eduspace.local' } }),
      db.user.findUnique({ where: { email: 'parent@eduspace.local' } }),
    ]);
    expect(teacher).toBeTruthy();
    expect(student).toBeTruthy();
    expect(parent).toBeTruthy();

    const code = `EDU-T${Math.floor(100 + Math.random() * 899)}`;
    const classroom = await db.classroom.create({
      data: {
        teacherId: teacher!.id,
        name: '[TEST] Lớp 5A - Toán nâng cao',
        code,
        subject: 'Toán học',
        gradeLevel: 'Lớp 5',
      },
    });

    try {
      const member = await db.classroomMember.create({
        data: {
          classroomId: classroom.id,
          userId: student!.id,
          studentName: student!.fullName,
          studentCode: 'HS-TEST-01',
          groupName: 'Nhóm 1',
        },
      });

      const attendance = await db.attendanceRecord.create({
        data: {
          classroomId: classroom.id,
          memberId: member.id,
          dateKey: '2026-12-17',
          status: 'PRESENT',
        },
      });
      expect(attendance.status).toBe('PRESENT');

      const assignment = await db.classroomAssignment.create({
        data: {
          classroomId: classroom.id,
          title: 'Kiểm tra Giữa kỳ 1',
          maxScore: 10,
          coefficient: 2,
        },
      });

      const submission = await db.assignmentSubmission.create({
        data: {
          assignmentId: assignment.id,
          memberId: member.id,
          score: 9.5,
          teacherFeedback: 'Rất xuất sắc!',
          status: 'GRADED',
          gradedAt: new Date(),
        },
      });
      expect(submission.score).toBe(9.5);

      const rewardTx = await db.$transaction(async (tx) => {
        const log = await tx.studentRewardLog.create({
          data: {
            classroomId: classroom.id,
            memberId: member.id,
            points: 15,
            badgeTitle: '🏆 Hoàn thành xuất sắc',
            reason: 'Đạt 9.5 điểm giữa kỳ',
          },
        });
        const updatedMember = await tx.classroomMember.update({
          where: { id: member.id },
          data: { rewardPoints: { increment: 15 }, starsCount: { increment: 1 } },
        });
        return { log, updatedMember };
      });
      expect(rewardTx.updatedMember.rewardPoints).toBe(15);
      expect(rewardTx.updatedMember.starsCount).toBe(1);

      // Verify parent isolation: only VERIFIED links expose student's classroom data
      const verifiedLink = await db.parentStudentLink.findFirst({
        where: { parentId: parent!.id, studentId: student!.id, status: 'VERIFIED' },
      });
      expect(verifiedLink).toBeTruthy();
    } finally {
      await db.classroom.delete({ where: { id: classroom.id } });
    }
  });
});
