import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { generateClassCode } from '@/modules/classrooms/helpers';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createClassSchema = z.object({
  name: z.string().trim().min(2, 'Tên lớp tối thiểu 2 ký tự').max(120),
  subject: z.string().trim().max(80).optional(),
  gradeLevel: z.string().trim().max(40).optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để xem danh sách lớp học.', 401);

    const classrooms = await db.classroom.findMany({
      where: { teacherId: user.id, isArchived: false },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { members: true, assignments: true, attendances: true },
        },
      },
    });
    return ok(classrooms);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tạo lớp học.', 401);

    const input = createClassSchema.parse(await req.json());

    let code = generateClassCode();
    for (let i = 0; i < 5; i++) {
      const exists = await db.classroom.findUnique({ where: { code } });
      if (!exists) break;
      code = generateClassCode();
    }

    const created = await db.classroom.create({
      data: {
        teacherId: user.id,
        name: input.name,
        code,
        subject: input.subject || 'Tổng hợp',
        gradeLevel: input.gradeLevel || 'Tiểu học',
      },
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
