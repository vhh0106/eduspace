import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DiscountType } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Mã giảm giá tối thiểu 3 ký tự')
    .max(32)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, '')),
  description: z.string().trim().max(240).optional(),
  discountType: z.enum(['PERCENT', 'FIXED']).default('PERCENT'),
  value: z.coerce.number().int().min(1),
  minOrderVnd: z.coerce.number().int().min(0).default(0),
  maxDiscount: z.coerce.number().int().min(0).optional().nullable(),
  usageLimit: z.coerce.number().int().min(1).optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

const patchCouponSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401), user: null };
  if (!hasPermission(user.permissions, 'admin:access')) {
    return { error: fail('FORBIDDEN', 'Bạn không có quyền quản trị mã giảm giá.', 403), user: null };
  }
  return { error: null, user };
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const coupons = await db.coupon.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    return ok(coupons);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = createCouponSchema.parse(await req.json());
    if (input.discountType === 'PERCENT' && input.value > 100) {
      return fail('VALIDATION_ERROR', 'Phần trăm giảm giá không được vượt quá 100%.', 400);
    }

    const exists = await db.coupon.findUnique({ where: { code: input.code } });
    if (exists) {
      return fail('CONFLICT', `Mã giảm giá "${input.code}" đã tồn tại.`, 409);
    }

    const coupon = await db.coupon.create({
      data: {
        code: input.code,
        description: input.description || null,
        discountType: input.discountType as DiscountType,
        value: input.value,
        minOrderVnd: input.minOrderVnd,
        maxDiscount: input.maxDiscount && input.maxDiscount > 0 ? input.maxDiscount : null,
        usageLimit: input.usageLimit && input.usageLimit > 0 ? input.usageLimit : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        isActive: true,
      },
    });

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_COUPON_CREATED',
        targetType: 'Coupon',
        targetId: coupon.id,
        metadata: { code: coupon.code, value: coupon.value, discountType: coupon.discountType },
      },
    });

    return ok(coupon, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = patchCouponSchema.parse(await req.json());
    const coupon = await db.coupon.update({
      where: { id: input.id },
      data: { isActive: input.isActive },
    });

    return ok(coupon);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const id = req.nextUrl.searchParams.get('id');
    if (!id) return fail('BAD_REQUEST', 'Thiếu ID mã giảm giá.', 400);

    await db.coupon.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
