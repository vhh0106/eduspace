import { db } from '@/lib/db';
import { getExternalIntegrationsStatus } from '@/lib/adapters';
import { getAppEnv } from '@/lib/env';
import { ok, fail } from '@/lib/api-response';

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return ok({
      status: 'healthy',
      environment: getAppEnv(),
      branch: process.env.VERCEL_GIT_COMMIT_REF || 'local',
      database: 'connected',
      domain: process.env.NEXT_PUBLIC_DOMAIN || 'vhhedu.tech',
      integrations: getExternalIntegrationsStatus(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return fail('DB_UNAVAILABLE', 'Không thể kết nối cơ sở dữ liệu.', 503);
  }
}
