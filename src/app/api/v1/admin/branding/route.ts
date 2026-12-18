import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { getBranding } from '@/lib/branding';
import { fail, handleApiError, ok } from '@/lib/api-response';

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Mã màu HEX không hợp lệ (ví dụ #4F46E5)');

const brandingSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  taglineVi: z.string().trim().min(5).max(240),
  taglineEn: z.string().trim().min(5).max(240),
  domain: z.string().trim().min(3).max(120),
  logoText: z.string().trim().min(1).max(40),
  logoUrl: z.string().trim().url('URL logo không hợp lệ').max(500).optional().or(z.literal('')),
  primaryColor: hexColor,
  secondaryColor: hexColor,
  accentColor: hexColor,
  supportEmail: z.string().trim().email(),
  hotline: z.string().trim().min(4).max(40),
  companyName: z.string().trim().min(2).max(150),
  address: z.string().trim().min(2).max(200),
});

export async function GET() {
  try {
    const branding = await getBranding();
    return ok(branding);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!hasPermission(user.permissions, 'branding:manage')) {
      return fail('FORBIDDEN', 'Bạn không có quyền chỉnh sửa thương hiệu hệ thống.', 403);
    }

    const input = brandingSchema.parse(await req.json());

    await db.$transaction(async (tx) => {
      await tx.siteSetting.upsert({
        where: { key: 'branding' },
        update: { value: input },
        create: { key: 'branding', value: input },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'BRANDING_UPDATED',
          targetType: 'SiteSetting',
          targetId: 'branding',
          metadata: { brandName: input.brandName, primaryColor: input.primaryColor },
        },
      });
    });

    return ok(input);
  } catch (err) {
    return handleApiError(err);
  }
}
