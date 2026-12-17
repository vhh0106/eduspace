import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
  phone: z.string().trim().max(25).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  schoolName: z.string().trim().max(150).optional().nullable(),
  subjectArea: z.string().trim().max(120).optional().nullable(),
  gradeLevel: z.string().trim().max(60).optional().nullable(),
  province: z.string().trim().max(80).optional().nullable(),
  preferredLocale: z.enum(['vi', 'en']).optional(),
  preferredTheme: z.enum(['light', 'dark']).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const input = profileSchema.parse(await req.json());

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          fullName: input.fullName,
          ...(input.preferredLocale ? { preferredLocale: input.preferredLocale } : {}),
          ...(input.preferredTheme ? { preferredTheme: input.preferredTheme } : {}),
        },
      });

      await tx.profile.upsert({
        where: { userId: user.id },
        update: {
          phone: input.phone ?? null,
          bio: input.bio ?? null,
          schoolName: input.schoolName ?? null,
          subjectArea: input.subjectArea ?? null,
          gradeLevel: input.gradeLevel ?? null,
          province: input.province ?? null,
        },
        create: {
          userId: user.id,
          phone: input.phone ?? null,
          bio: input.bio ?? null,
          schoolName: input.schoolName ?? null,
          subjectArea: input.subjectArea ?? null,
          gradeLevel: input.gradeLevel ?? null,
          province: input.province ?? null,
        },
      });
    });

    return ok({ updated: true });
  } catch (err) {
    return handleApiError(err);
  }
}
