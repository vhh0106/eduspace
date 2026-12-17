import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const updateSectionsSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string(),
      titleVi: z.string().trim().min(2).max(240),
      titleEn: z.string().trim().min(2).max(240),
      subtitleVi: z.string().trim().max(400).nullable().optional(),
      subtitleEn: z.string().trim().max(400).nullable().optional(),
      isVisible: z.boolean(),
      sortOrder: z.number().int().min(1).max(100),
    })
  ),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'landing:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền quản lý Landing Page.', 403);
    }

    const sections = await db.landingSection.findMany({ orderBy: { sortOrder: 'asc' } });
    return ok(sections);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'landing:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền chỉnh sửa Landing Page.', 403);
    }

    const input = updateSectionsSchema.parse(await req.json());

    await db.$transaction(async (tx) => {
      for (const sec of input.sections) {
        await tx.landingSection.update({
          where: { id: sec.id },
          data: {
            titleVi: sec.titleVi,
            titleEn: sec.titleEn,
            subtitleVi: sec.subtitleVi ?? null,
            subtitleEn: sec.subtitleEn ?? null,
            isVisible: sec.isVisible,
            sortOrder: sec.sortOrder,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'LANDING_CMS_UPDATED',
          targetType: 'LandingSection',
          metadata: { count: input.sections.length },
        },
      });
    });

    const updated = await db.landingSection.findMany({ orderBy: { sortOrder: 'asc' } });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
