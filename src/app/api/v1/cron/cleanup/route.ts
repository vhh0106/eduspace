import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { runZeroCostCleanup } from '@/lib/quota-guard';
import { fail, handleApiError, ok } from '@/lib/api-response';

export const maxDuration = 30;

/**
 * Daily automated retention cleanup triggered by Vercel Cron (0 2 * * * UTC = 09:00 VN).
 * Purges expired sessions, old audit logs, old AI/PDF/Game history to keep Neon Free Tier < 512 MB forever.
 */
export async function GET(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = req.headers.get('authorization');
    const isVercelCron = req.headers.get('x-vercel-cron') === '1';

    let authorized = false;
    if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
      authorized = true;
    } else if (!cronSecret && isVercelCron) {
      authorized = true;
    } else {
      const user = await getCurrentUser();
      if (user && hasPermission(user.permissions, 'admin:access')) {
        authorized = true;
      }
    }

    if (!authorized) {
      return fail('UNAUTHORIZED', 'Không có quyền kích hoạt tác vụ dọn dữ liệu tự động.', 401);
    }

    const summary = await runZeroCostCleanup({ purgeOrphanR2: false });
    return ok({ scheduled: true, summary });
  } catch (err) {
    return handleApiError(err);
  }
}
