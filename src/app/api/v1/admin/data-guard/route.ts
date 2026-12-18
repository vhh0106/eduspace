import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import {
  getPostgresStorageStats,
  getR2HealthAndOrphans,
  getUsageCounters,
  getZeroCostLimits,
  runZeroCostCleanup,
  saveZeroCostLimits,
} from '@/lib/quota-guard';
import { fail, handleApiError, ok } from '@/lib/api-response';

const limitsPatchSchema = z.object({
  enabled: z.boolean().optional(),
  dbMaxMb: z.coerce.number().int().min(50).max(480).optional(),
  r2MaxMb: z.coerce.number().int().min(100).max(9500).optional(),
  r2MaxFileMb: z.coerce.number().int().min(1).max(25).optional(),
  r2MaxMonthlyUploads: z.coerce.number().int().min(100).max(500000).optional(),
  emailMaxDaily: z.coerce.number().int().min(10).max(98).optional(),
  emailReserveTransactional: z.coerce.number().int().min(0).max(50).optional(),
  emailMaxMonthly: z.coerce.number().int().min(100).max(2950).optional(),
  aiMaxDaily: z.coerce.number().int().min(10).max(10000).optional(),
  aiMaxMonthly: z.coerce.number().int().min(100).max(100000).optional(),
  retentionAuditDays: z.coerce.number().int().min(7).max(365).optional(),
  retentionAiDays: z.coerce.number().int().min(7).max(365).optional(),
  retentionPdfChatDays: z.coerce.number().int().min(7).max(365).optional(),
  retentionGameDays: z.coerce.number().int().min(3).max(180).optional(),
});

const cleanupPostSchema = z.object({
  purgeOrphanR2: z.boolean().default(false),
});

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401), user: null };
  if (!hasPermission(user.permissions, 'admin:access')) {
    return { error: fail('FORBIDDEN', 'Chỉ quản trị viên mới có quyền quản lý hạn mức dữ liệu.', 403), user: null };
  }
  return { error: null, user };
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const [limits, usage, postgres, r2] = await Promise.all([
      getZeroCostLimits(),
      getUsageCounters(),
      getPostgresStorageStats(),
      getR2HealthAndOrphans(),
    ]);

    return ok({ limits, usage, postgres, r2 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = limitsPatchSchema.parse(await req.json());
    const limits = await saveZeroCostLimits(input);

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_ZERO_COST_LIMITS_UPDATED',
        targetType: 'SiteSetting',
        targetId: 'zero_cost_limits',
        metadata: limits as unknown as object,
      },
    });

    return ok({ limits });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = cleanupPostSchema.parse(await req.json().catch(() => ({})));
    const summary = await runZeroCostCleanup({ purgeOrphanR2: input.purgeOrphanR2 });

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_ZERO_COST_CLEANUP',
        targetType: 'System',
        metadata: summary as unknown as object,
      },
    });

    const [limits, usage, postgres, r2] = await Promise.all([
      getZeroCostLimits(),
      getUsageCounters(),
      getPostgresStorageStats(),
      getR2HealthAndOrphans(),
    ]);

    return ok({ summary, limits, usage, postgres, r2 });
  } catch (err) {
    return handleApiError(err);
  }
}
