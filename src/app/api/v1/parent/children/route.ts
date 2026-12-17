import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { computeAttendanceRate, computeWeightedAverage } from '@/modules/classrooms/helpers';
import { fail, handleApiError, ok } from '@/lib/api-response';

const requestLinkSchema = z.object({
  studentEmail: z.string().trim().email('Email học sinh không hợp lệ'),
});

/**
 * Strictly server-isolated Parent API:
 * Parents can ONLY read academic data of students with status === 'VERIFIED'.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const verifiedLinks = await db.parentStudentLink.findMany({
      where: { parentId: user.id, status: 'VERIFIED' },
      include: {
        student: {
          include: {
            profile: true,
            classroomMemberships: {
              include: {
                classroom: { select: { id: true, name: true, subject: true, gradeLevel: true } },
                attendances: { orderBy: { dateKey: 'desc' }, take: 30 },
                submissions: {
                  where: { status: 'GRADED' },
                  orderBy: { gradedAt: 'desc' },
                  take: 15,
                  include: { assignment: { select: { title: true, maxScore: true, coefficient: true } } },
                },
                rewards: { orderBy: { createdAt: 'desc' }, take: 10 },
              },
            },
          },
        },
      },
    });

    const children = verifiedLinks.map((link) => {
      const memberships = link.student.classroomMemberships;
      const allAttendances = memberships.flatMap((m) => m.attendances);
      const allSubmissions = memberships.flatMap((m) => m.submissions);
      const allRewards = memberships.flatMap((m) => m.rewards);

      const attendanceStats = computeAttendanceRate(allAttendances);
      const avgScore = computeWeightedAverage(
        allSubmissions.map((s) => ({ score: s.score, coefficient: s.assignment.coefficient }))
      );

      return {
        linkId: link.id,
        verifiedAt: link.verifiedAt,
        student: {
          id: link.student.id,
          fullName: link.student.fullName,
          email: link.student.email,
          schoolName: link.student.profile?.schoolName || null,
          gradeLevel: link.student.profile?.gradeLevel || null,
        },
        classrooms: memberships.map((m) => ({
          classroomId: m.classroom.id,
          classroomName: m.classroom.name,
          subject: m.classroom.subject,
          rewardPoints: m.rewardPoints,
          starsCount: m.starsCount,
        })),
        attendanceStats,
        averageScore: avgScore,
        recentGrades: allSubmissions.slice(0, 8).map((s) => ({
          id: s.id,
          assignmentTitle: s.assignment.title,
          score: s.score,
          maxScore: s.assignment.maxScore,
          coefficient: s.assignment.coefficient,
          teacherFeedback: s.teacherFeedback,
          gradedAt: s.gradedAt,
        })),
        recentRewards: allRewards.slice(0, 6).map((r) => ({
          id: r.id,
          badgeTitle: r.badgeTitle,
          points: r.points,
          reason: r.reason,
          createdAt: r.createdAt,
        })),
      };
    });

    return ok(children);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const input = requestLinkSchema.parse(await req.json());
    const student = await db.user.findUnique({ where: { email: input.studentEmail.toLowerCase() } });
    if (!student) {
      return fail('NOT_FOUND', 'Không tìm thấy tài khoản học sinh với email này.', 404);
    }
    if (student.id === user.id) {
      return fail('BAD_REQUEST', 'Không thể tự liên kết với chính tài khoản của bạn.', 400);
    }

    const link = await db.parentStudentLink.upsert({
      where: { parentId_studentId: { parentId: user.id, studentId: student.id } },
      update: {},
      create: {
        parentId: user.id,
        studentId: student.id,
        status: 'PENDING',
      },
    });

    return ok(
      {
        link,
        message:
          'Đã gửi yêu cầu liên kết phụ huynh. Giáo viên chủ nhiệm hoặc quản trị viên cần xác minh trước khi dữ liệu học sinh được hiển thị.',
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
