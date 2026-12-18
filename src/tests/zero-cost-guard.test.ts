import { describe, expect, it } from 'vitest';
import {
  checkR2UploadQuota,
  DEFAULT_ZERO_COST_LIMITS,
  getPostgresStorageStats,
  runZeroCostCleanup,
  saveZeroCostLimits,
} from '@/lib/quota-guard';

describe('Zero-Cost Data & Quota Guardrails', () => {
  it('enforces hard Free Tier upper ceilings when saving limits', async () => {
    const saved = await saveZeroCostLimits({
      dbMaxMb: 9999,
      r2MaxMb: 50000,
      emailMaxDaily: 500,
      emailMaxMonthly: 99999,
    });
    expect(saved.dbMaxMb).toBeLessThanOrEqual(480);
    expect(saved.r2MaxMb).toBeLessThanOrEqual(9500);
    expect(saved.emailMaxDaily).toBeLessThanOrEqual(98);
    expect(saved.emailMaxMonthly).toBeLessThanOrEqual(2950);

    // Restore defaults cleanly
    await saveZeroCostLimits(DEFAULT_ZERO_COST_LIMITS);
  });

  it('blocks oversized single-file uploads before touching R2', async () => {
    const oversized = 15 * 1024 * 1024; // 15 MB > default 10 MB cap
    const check = await checkR2UploadQuota(oversized);
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain('10 MB');

    const small = 500 * 1024; // 500 KB
    const okCheck = await checkR2UploadQuota(small);
    expect(okCheck.allowed).toBe(true);
  });

  it('reads live PostgreSQL database size and runs retention cleanup cleanly', async () => {
    const pg = await getPostgresStorageStats();
    expect(pg.totalMb).toBeGreaterThan(0);
    expect(pg.freeTierMb).toBe(512);
    expect(Array.isArray(pg.tables)).toBe(true);

    const summary = await runZeroCostCleanup({ purgeOrphanR2: false });
    expect(summary.dbSizeMbAfter).toBeGreaterThan(0);
    expect(typeof summary.executedAt).toBe('string');
  });
});
