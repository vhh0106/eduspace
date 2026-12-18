import { execSync } from 'node:child_process';

/**
 * Runs `prisma migrate deploy` using Neon's direct (non-PgBouncer) endpoint when
 * DATABASE_URL points to a `-pooler` host, and disables Prisma's session advisory lock
 * (per pris.ly/d/migrate-advisory-locking) to prevent P1002 timeouts on serverless Postgres.
 */
const rawUrl = process.env.DATABASE_URL || '';
const directUrl = process.env.DIRECT_URL || (rawUrl ? rawUrl.replace('-pooler.', '.') : '');

const childEnv = {
  ...process.env,
  PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: '1',
};
if (directUrl) {
  childEnv.DATABASE_URL = directUrl;
}

console.log('[vercel-migrate] Running prisma migrate deploy...');
execSync('npx prisma migrate deploy', {
  stdio: 'inherit',
  env: childEnv,
});
