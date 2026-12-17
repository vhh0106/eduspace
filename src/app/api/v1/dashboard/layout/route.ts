import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const widgetSchema = z.object({
  id: z.string().min(1),
  visible: z.boolean(),
});

const putLayoutSchema = z.object({
  roleScope: z.enum(['TEACHER', 'STUDENT', 'PARENT', 'ADMIN']).default('TEACHER'),
  widgets: z.array(widgetSchema).min(1).max(30),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const roleScope = req.nextUrl.searchParams.get('roleScope') || 'TEACHER';
    const layout = await db.dashboardLayout.findUnique({
      where: { userId_roleScope: { userId: user.id, roleScope } },
    });

    return ok({ widgets: layout?.widgets ?? null });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const input = putLayoutSchema.parse(await req.json());
    const saved = await db.dashboardLayout.upsert({
      where: { userId_roleScope: { userId: user.id, roleScope: input.roleScope } },
      update: { widgets: input.widgets },
      create: {
        userId: user.id,
        roleScope: input.roleScope,
        widgets: input.widgets,
      },
    });

    return ok({ widgets: saved.widgets });
  } catch (err) {
    return handleApiError(err);
  }
}
