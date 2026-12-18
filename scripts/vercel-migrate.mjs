import { execSync } from 'node:child_process';

/**
 * Runs `prisma migrate deploy` using Neon's direct (non-PgBouncer) endpoint when
 * DATABASE_URL points to a `-pooler` host, preventing P1002 advisory lock timeouts.
 */
const rawUrl = process.env.DATABASE_URL || '';
const directUrl = process.env.DIRECT_URL || (rawUrl ? rawUrl.replace('-pooler.', '.') : '');

const childEnv = { ...process.env };
if (directUrl) {
  childEnv.DATABASE_URL = directUrl;
}

console.log('[vercel-migrate] Running prisma migrate deploy...');
execSync('npx prisma migrate deploy', {
  stdio: 'inherit',
  env: childEnv,
});
