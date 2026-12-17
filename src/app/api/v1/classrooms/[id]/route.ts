import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const classroomActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add_members'),
    students: z
      .array(
        z.object({
          studentName: z.string().trim().min(2).max(100),
          studentCode: z.string().trim().max(40).optional(),
          groupName: z.string().trim().max(40).optional(),
          email: z.string().trim().email().optional().or(z.literal('')),
        })
      )
      .min(1)
      .max(100),
  }),
  z.object({
    action: z.literal('record_attendance'),
    memberId: z.string().min(1),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có định dạng YYYY-MM-DD'),
    status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
    note: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal('create_assignment'),
    title: z.string().trim().min(3, 'Tên bài tập tối thiểu 3 ký tự').max(160),
    description: z.string().trim().max(1000).optional(),
    dueDate: z.string().optional(),
    maxScore: z.number().min(1).max(100).default(10),
    coefficient: z.number().int().min(1).max(3).default(1),
  }),
  z.object({
    action: z.literal('grade_submission'),
    assignmentId: z.string().min(1),
    memberId: z.string().min(1),
    score: z.number().min(0).max(100),
    teacherFeedback: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal('award_reward'),
    memberId: z.string().min(1),
    points: z.number().int().min(1).max(100).default(10),
    badgeTitle: z.string().trim().min(2).max(80),
    reason: z.string().trim().max(200).optional(),
  }),
]);

async function assertClassroomAccess(classroomId: string, userId: string, roles: string[]) {
  const classroom = await db.classroom.findUnique({ where: { id: classroomId } });
  if (!classroom) return { error: fail('NOT_FOUND', 'Không tìm thấy lớp học.', 404) };
  const isAdmin = roles.includes('ADMIN') || roles.includes('SUPER_ADMIN');
  if (classroom.teacherId !== userId && !isAdmin) {
    return { error: fail('FORBIDDEN', 'Bạn không có quyền quản lý lớp học này.', 403) };
  }
  return { classroom };
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const { id } = await params;
    const access = await assertClassroomAccess(id, user.id, user.roles);
    if (access.error) return access.error;

    const dateKey = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);

    const [members, attendances, assignments, rewards] = await Promise.all([
      db.classroomMember.findMany({
        where: { classroomId: id },
        orderBy: [{ studentName: 'asc' }],
        include: { user: { select: { email: true } } },
      }),
      db.attendanceRecord.findMany({
        where: { classroomId: id, dateKey },
      }),
      db.classroomAssignment.findMany({
        where: { classroomId: id },
        orderBy: { createdAt: 'desc' },
        include: { submissions: true },
      }),
      db.studentRewardLog.findMany({
        where: { classroomId: id },
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: { member: { select: { studentName: true } } },
      }),
    ]);

    return ok({
      classroom: access.classroom,
      dateKey,
      members,
      attendances,
      assignments,
      rewards,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const { id } = await params;
    const access = await assertClassroomAccess(id, user.id, user.roles);
    if (access.error) return access.error;

    const input = classroomActionSchema.parse(await req.json());

    if (input.action === 'add_members') {
      const createdMembers = [];
      for (const s of input.students) {
        let linkedUserId: string | null = null;
        if (s.email) {
          const matchedUser = await db.user.findUnique({ where: { email: s.email.toLowerCase() } });
          if (matchedUser) linkedUserId = matchedUser.id;
        }
        const member = await db.classroomMember.create({
          data: {
            classroomId: id,
            userId: linkedUserId,
            studentName: s.studentName,
            studentCode: s.studentCode || null,
            groupName: s.groupName || null,
          },
        });
        createdMembers.push(member);
      }

      const totalMembers = await db.classroomMember.count({ where: { classroomId: id } });
      await db.classroom.update({ where: { id }, data: { studentCount: totalMembers } });
      return ok({ added: createdMembers.length, members: createdMembers }, undefined, 201);
    }

    if (input.action === 'record_attendance') {
      const record = await db.attendanceRecord.upsert({
        where: {
          classroomId_memberId_dateKey: {
            classroomId: id,
            memberId: input.memberId,
            dateKey: input.dateKey,
          },
        },
        update: { status: input.status, note: input.note || null, recordedAt: new Date() },
        create: {
          classroomId: id,
          memberId: input.memberId,
          dateKey: input.dateKey,
          status: input.status,
          note: input.note || null,
        },
      });
      return ok(record);
    }

    if (input.action === 'create_assignment') {
      const assignment = await db.classroomAssignment.create({
        data: {
          classroomId: id,
          title: input.title,
          description: input.description || null,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          maxScore: input.maxScore,
          coefficient: input.coefficient,
        },
      });
      return ok(assignment, undefined, 201);
    }

    if (input.action === 'grade_submission') {
      const submission = await db.assignmentSubmission.upsert({
        where: {
          assignmentId_memberId: {
            assignmentId: input.assignmentId,
            memberId: input.memberId,
          },
        },
        update: {
          score: input.score,
          teacherFeedback: input.teacherFeedback || null,
          status: 'GRADED',
          gradedAt: new Date(),
        },
        create: {
          assignmentId: input.assignmentId,
          memberId: input.memberId,
          score: input.score,
          teacherFeedback: input.teacherFeedback || null,
          status: 'GRADED',
          submittedAt: new Date(),
          gradedAt: new Date(),
        },
      });
      return ok(submission);
    }

    // award_reward in ACID transaction
    const result = await db.$transaction(async (tx) => {
      const log = await tx.studentRewardLog.create({
        data: {
          classroomId: id,
          memberId: input.memberId,
          points: input.points,
          badgeTitle: input.badgeTitle,
          reason: input.reason || null,
        },
      });
      const member = await tx.classroomMember.update({
        where: { id: input.memberId },
        data: {
          rewardPoints: { increment: input.points },
          starsCount: { increment: 1 },
        },
      });
      return { log, member };
    });

    return ok(result, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
