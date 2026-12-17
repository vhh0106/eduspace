import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { calculateCouponDiscount } from '@/modules/ecommerce/billing';
import { fail, handleApiError, ok } from '@/lib/api-response';

const validateSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  subtotalVnd: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const input = validateSchema.parse(await req.json());
    const coupon = await db.coupon.findUnique({ where: { code: input.code } });
    if (!coupon) {
      return fail('COUPON_NOT_FOUND', 'Mã giảm giá không tồn tại.', 404);
    }

    const result = calculateCouponDiscount(coupon, input.subtotalVnd);
    if (!result.valid) {
      return fail('COUPON_INVALID', result.reason, 400);
    }

    return ok({
      code: coupon.code,
      description: coupon.description,
      discountVnd: result.discountVnd,
      finalTotalVnd: Math.max(0, input.subtotalVnd - result.discountVnd),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
