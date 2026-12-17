import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const saveDesignSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2).max(160),
  productKind: z.string().min(2).max(60).default('Giấy khen'),
  pageSize: z.string().min(2).max(20).default('A4'),
  widthPx: z.number().int().min(200).max(2400).default(794),
  heightPx: z.number().int().min(200).max(2400).default(562),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#FFFFFF'),
  elements: z.array(z.record(z.string(), z.unknown())).max(100),
  isTemplate: z.boolean().default(false),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const projects = await db.designProject.findMany({
      where: user
        ? { OR: [{ authorId: user.id }, { isTemplate: true }] }
        : { isTemplate: true },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    });
    return ok(projects);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để lưu thiết kế.', 401);

    const input = saveDesignSchema.parse(await req.json());

    if (input.id) {
      const existing = await db.designProject.findFirst({
        where: { id: input.id, authorId: user.id },
      });
      if (!existing) return fail('NOT_FOUND', 'Không tìm thấy thiết kế của bạn.', 404);

      const updated = await db.designProject.update({
        where: { id: existing.id },
        data: {
          title: input.title,
          productKind: input.productKind,
          pageSize: input.pageSize,
          widthPx: input.widthPx,
          heightPx: input.heightPx,
          background: input.background,
          elementsJson: input.elements as object[],
          isTemplate: input.isTemplate,
        },
      });
      return ok(updated);
    }

    const created = await db.designProject.create({
      data: {
        authorId: user.id,
        title: input.title,
        productKind: input.productKind,
        pageSize: input.pageSize,
        widthPx: input.widthPx,
        heightPx: input.heightPx,
        background: input.background,
        elementsJson: input.elements as object[],
        isTemplate: input.isTemplate,
      },
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
