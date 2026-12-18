import { db } from '@/lib/db';
import { deleteR2Objects, isR2Configured, listR2ObjectsSummary } from '@/lib/storage/r2';

export interface ZeroCostLimits {
  enabled: boolean;
  /** Neon Free Tier = 512 MB. Default hard safety cap = 420 MB (82%). */
  dbMaxMb: number;
  /** Cloudflare R2 Free Tier = 10 GB (10,240 MB). Default hard cap = 8,192 MB (8 GB). */
  r2MaxMb: number;
  /** Max single upload size in MB to prevent single-file bloat. */
  r2MaxFileMb: number;
  /** Cloudflare R2 Class A Free Tier = 1,000,000/month. Default cap = 50,000/month. */
  r2MaxMonthlyUploads: number;
  /** Resend Free Tier = 100 emails/day. Default hard cap = 90/day. */
  emailMaxDaily: number;
  /** Reserve last N daily emails strictly for transactional (order/password) emails. */
  emailReserveTransactional: number;
  /** Resend Free Tier = 3,000 emails/month. Default hard cap = 2,700/month. */
  emailMaxMonthly: number;
  /** Global daily Gemini AI request cap to guarantee zero runaway billing. */
  aiMaxDaily: number;
  /** Global monthly Gemini AI request cap. */
  aiMaxMonthly: number;
  /** Data retention windows in days for automatic cleanup. */
  retentionAuditDays: number;
  retentionAiDays: number;
  retentionPdfChatDays: number;
  retentionGameDays: number;
}

export const DEFAULT_ZERO_COST_LIMITS: ZeroCostLimits = {
  enabled: true,
  dbMaxMb: 420,
  r2MaxMb: 8192,
  r2MaxFileMb: 10,
  r2MaxMonthlyUploads: 50000,
  emailMaxDaily: 90,
  emailReserveTransactional: 15,
  emailMaxMonthly: 2700,
  aiMaxDaily: 200,
  aiMaxMonthly: 4000,
  retentionAuditDays: 30,
  retentionAiDays: 45,
  retentionPdfChatDays: 30,
  retentionGameDays: 14,
};

export interface UsageCounters {
  monthKey: string;
  dayKey: string;
  aiCallsToday: number;
  aiCallsMonth: number;
  emailsToday: number;
  emailsMonth: number;
  r2UploadsMonth: number;
  r2TrackedBytes: number;
  lastCleanupAt: string | null;
}

const LIMITS_KEY = 'zero_cost_limits';
const USAGE_KEY = 'zero_cost_usage';

function currentKeys() {
  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  const monthKey = dayKey.slice(0, 7); // YYYY-MM
  return { dayKey, monthKey };
}

export async function getZeroCostLimits(): Promise<ZeroCostLimits> {
  try {
    const row = await db.siteSetting.findUnique({ where: { key: LIMITS_KEY } });
    if (!row || typeof row.value !== 'object' || row.value === null) {
      return DEFAULT_ZERO_COST_LIMITS;
    }
    return {
      ...DEFAULT_ZERO_COST_LIMITS,
      ...(row.value as Partial<ZeroCostLimits>),
    };
  } catch {
    return DEFAULT_ZERO_COST_LIMITS;
  }
}

export async function saveZeroCostLimits(next: Partial<ZeroCostLimits>): Promise<ZeroCostLimits> {
  const current = await getZeroCostLimits();
  const merged: ZeroCostLimits = {
    ...current,
    ...next,
    // Enforce hard upper ceilings never exceeding provider Free Tiers when enabled
    dbMaxMb: Math.max(50, Math.min(480, Number(next.dbMaxMb ?? current.dbMaxMb))),
    r2MaxMb: Math.max(100, Math.min(9500, Number(next.r2MaxMb ?? current.r2MaxMb))),
    r2MaxFileMb: Math.max(1, Math.min(25, Number(next.r2MaxFileMb ?? current.r2MaxFileMb))),
    r2MaxMonthlyUploads: Math.max(100, Math.min(500000, Number(next.r2MaxMonthlyUploads ?? current.r2MaxMonthlyUploads))),
    emailMaxDaily: Math.max(10, Math.min(98, Number(next.emailMaxDaily ?? current.emailMaxDaily))),
    emailReserveTransactional: Math.max(0, Math.min(50, Number(next.emailReserveTransactional ?? current.emailReserveTransactional))),
    emailMaxMonthly: Math.max(100, Math.min(2950, Number(next.emailMaxMonthly ?? current.emailMaxMonthly))),
    aiMaxDaily: Math.max(10, Math.min(10000, Number(next.aiMaxDaily ?? current.aiMaxDaily))),
    aiMaxMonthly: Math.max(100, Math.min(100000, Number(next.aiMaxMonthly ?? current.aiMaxMonthly))),
    retentionAuditDays: Math.max(7, Math.min(365, Number(next.retentionAuditDays ?? current.retentionAuditDays))),
    retentionAiDays: Math.max(7, Math.min(365, Number(next.retentionAiDays ?? current.retentionAiDays))),
    retentionPdfChatDays: Math.max(7, Math.min(365, Number(next.retentionPdfChatDays ?? current.retentionPdfChatDays))),
    retentionGameDays: Math.max(3, Math.min(180, Number(next.retentionGameDays ?? current.retentionGameDays))),
  };

  await db.siteSetting.upsert({
    where: { key: LIMITS_KEY },
    update: { value: merged as unknown as object },
    create: { key: LIMITS_KEY, value: merged as unknown as object },
  });
  return merged;
}

export async function getUsageCounters(): Promise<UsageCounters> {
  const { dayKey, monthKey } = currentKeys();
  const base: UsageCounters = {
    monthKey,
    dayKey,
    aiCallsToday: 0,
    aiCallsMonth: 0,
    emailsToday: 0,
    emailsMonth: 0,
    r2UploadsMonth: 0,
    r2TrackedBytes: 0,
    lastCleanupAt: null,
  };

  try {
    const row = await db.siteSetting.findUnique({ where: { key: USAGE_KEY } });
    if (!row || typeof row.value !== 'object' || row.value === null) return base;
    const saved = row.value as Partial<UsageCounters>;
    const sameMonth = saved.monthKey === monthKey;
    const sameDay = saved.dayKey === dayKey;
    return {
      monthKey,
      dayKey,
      aiCallsToday: sameDay ? saved.aiCallsToday ?? 0 : 0,
      aiCallsMonth: sameMonth ? saved.aiCallsMonth ?? 0 : 0,
      emailsToday: sameDay ? saved.emailsToday ?? 0 : 0,
      emailsMonth: sameMonth ? saved.emailsMonth ?? 0 : 0,
      r2UploadsMonth: sameMonth ? saved.r2UploadsMonth ?? 0 : 0,
      r2TrackedBytes: saved.r2TrackedBytes ?? 0,
      lastCleanupAt: saved.lastCleanupAt ?? null,
    };
  } catch {
    return base;
  }
}

async function persistUsage(next: UsageCounters): Promise<void> {
  await db.siteSetting.upsert({
    where: { key: USAGE_KEY },
    update: { value: next as unknown as object },
    create: { key: USAGE_KEY, value: next as unknown as object },
  });
}

/* ================= HARD QUOTA CHECKERS ================= */

export async function checkAndConsumeAiQuota(): Promise<{ allowed: boolean; reason?: string }> {
  const [limits, usage] = await Promise.all([getZeroCostLimits(), getUsageCounters()]);
  if (!limits.enabled) return { allowed: true };

  if (usage.aiCallsToday >= limits.aiMaxDaily) {
    return {
      allowed: false,
      reason: `Hệ thống đã đạt trần bảo vệ 0đ của Gemini AI hôm nay (${usage.aiCallsToday}/${limits.aiMaxDaily} lượt). Tự động mở lại vào ngày mai hoặc điều chỉnh tại /admin.`,
    };
  }
  if (usage.aiCallsMonth >= limits.aiMaxMonthly) {
    return {
      allowed: false,
      reason: `Hệ thống đã đạt trần bảo vệ 0đ của Gemini AI tháng này (${usage.aiCallsMonth}/${limits.aiMaxMonthly} lượt).`,
    };
  }

  await persistUsage({
    ...usage,
    aiCallsToday: usage.aiCallsToday + 1,
    aiCallsMonth: usage.aiCallsMonth + 1,
  });
  return { allowed: true };
}

export async function checkAndConsumeEmailQuota(options?: {
  priority?: 'transactional' | 'broadcast';
}): Promise<{ allowed: boolean; reason?: string }> {
  const [limits, usage] = await Promise.all([getZeroCostLimits(), getUsageCounters()]);
  if (!limits.enabled) return { allowed: true };

  const priority = options?.priority ?? 'transactional';
  const broadcastDailyCap = Math.max(0, limits.emailMaxDaily - limits.emailReserveTransactional);

  if (priority === 'broadcast' && usage.emailsToday >= broadcastDailyCap) {
    return {
      allowed: false,
      reason: `Đã dừng gửi bản tin hàng loạt hôm nay (${usage.emailsToday}/${broadcastDailyCap}) để giữ ${limits.emailReserveTransactional} email dự phòng cho xác nhận đơn hàng & mật khẩu trong gói Miễn phí Resend (100/ngày).`,
    };
  }
  if (usage.emailsToday >= limits.emailMaxDaily) {
    return {
      allowed: false,
      reason: `Đã đạt trần bảo vệ 0đ Resend hôm nay (${usage.emailsToday}/${limits.emailMaxDaily} email — dưới ngưỡng 100/ngày của gói miễn phí).`,
    };
  }
  if (usage.emailsMonth >= limits.emailMaxMonthly) {
    return {
      allowed: false,
      reason: `Đã đạt trần bảo vệ 0đ Resend tháng này (${usage.emailsMonth}/${limits.emailMaxMonthly} email — dưới ngưỡng 3.000/tháng của gói miễn phí).`,
    };
  }

  await persistUsage({
    ...usage,
    emailsToday: usage.emailsToday + 1,
    emailsMonth: usage.emailsMonth + 1,
  });
  return { allowed: true };
}

export async function checkR2UploadQuota(fileBytes: number): Promise<{
  allowed: boolean;
  reason?: string;
  maxFileMb: number;
}> {
  const [limits, usage] = await Promise.all([getZeroCostLimits(), getUsageCounters()]);
  if (!limits.enabled) return { allowed: true, maxFileMb: limits.r2MaxFileMb };

  const maxFileBytes = limits.r2MaxFileMb * 1024 * 1024;
  if (fileBytes > maxFileBytes) {
    return {
      allowed: false,
      maxFileMb: limits.r2MaxFileMb,
      reason: `Tệp vượt quá giới hạn bảo vệ 0đ (${limits.r2MaxFileMb} MB/tệp). Hãy nén nhỏ tệp trước khi tải lên.`,
    };
  }

  const maxStorageBytes = limits.r2MaxMb * 1024 * 1024;
  if (usage.r2TrackedBytes + fileBytes > maxStorageBytes) {
    return {
      allowed: false,
      maxFileMb: limits.r2MaxFileMb,
      reason: `Kho lưu trữ Cloudflare R2 đã chạm trần bảo vệ 0đ (${(limits.r2MaxMb / 1024).toFixed(1)} GB / 10 GB miễn phí). Hãy dọn tệp mồ côi tại /admin để giải phóng dung lượng.`,
    };
  }

  if (usage.r2UploadsMonth >= limits.r2MaxMonthlyUploads) {
    return {
      allowed: false,
      maxFileMb: limits.r2MaxFileMb,
      reason: `Đã đạt trần số lượt tải lên R2 tháng này (${usage.r2UploadsMonth}/${limits.r2MaxMonthlyUploads}) để đảm bảo 0đ phí Class A.`,
    };
  }

  return { allowed: true, maxFileMb: limits.r2MaxFileMb };
}

export async function recordR2UploadBytes(fileBytes: number): Promise<void> {
  const usage = await getUsageCounters();
  await persistUsage({
    ...usage,
    r2UploadsMonth: usage.r2UploadsMonth + 1,
    r2TrackedBytes: Math.max(0, usage.r2TrackedBytes + fileBytes),
  });
}

/* ================= LIVE DATABASE & R2 STORAGE TELEMETRY ================= */

export interface DbTableSize {
  tableName: string;
  sizeBytes: number;
  sizeMb: number;
  rowEstimate: number;
}

export async function getPostgresStorageStats(): Promise<{
  totalBytes: number;
  totalMb: number;
  freeTierMb: number;
  tables: DbTableSize[];
}> {
  const sizeRows = await db.$queryRaw<Array<{ size_bytes: bigint }>>`
    SELECT pg_database_size(current_database()) AS size_bytes
  `;
  const totalBytes = Number(sizeRows[0]?.size_bytes ?? BigInt(0));

  const tableRows = await db.$queryRaw<
    Array<{ table_name: string; size_bytes: bigint; row_estimate: bigint }>
  >`
    SELECT
      relname AS table_name,
      pg_total_relation_size(relid) AS size_bytes,
      GREATEST(n_live_tup, 0)::bigint AS row_estimate
    FROM pg_stat_user_tables
    ORDER BY pg_total_relation_size(relid) DESC
    LIMIT 12
  `;

  return {
    totalBytes,
    totalMb: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    freeTierMb: 512,
    tables: tableRows.map((r) => ({
      tableName: r.table_name,
      sizeBytes: Number(r.size_bytes),
      sizeMb: Number((Number(r.size_bytes) / (1024 * 1024)).toFixed(2)),
      rowEstimate: Number(r.row_estimate),
    })),
  };
}

async function getReferencedR2Keys(): Promise<Set<string>> {
  const [products, resources, posts, listings] = await Promise.all([
    db.product.findMany({ where: { fileKey: { not: null } }, select: { fileKey: true } }),
    db.resource.findMany({ where: { fileUrl: { not: null } }, select: { fileUrl: true } }),
    db.post.findMany({ where: { coverImage: { not: null } }, select: { coverImage: true } }),
    db.creatorListing.findMany({ where: { fileUrl: { not: null } }, select: { fileUrl: true } }),
  ]);

  const keys = new Set<string>();
  const addRef = (val: string | null) => {
    if (!val) return;
    keys.add(val);
    try {
      if (val.startsWith('http')) {
        const u = new URL(val);
        keys.add(u.pathname.replace(/^\//, ''));
      }
    } catch {
      // ignore invalid url
    }
  };

  products.forEach((p) => addRef(p.fileKey));
  resources.forEach((r) => addRef(r.fileUrl));
  posts.forEach((p) => addRef(p.coverImage));
  listings.forEach((l) => addRef(l.fileUrl));
  return keys;
}

export async function getR2HealthAndOrphans() {
  if (!isR2Configured()) {
    return {
      configured: false,
      objectCount: 0,
      totalBytes: 0,
      totalMb: 0,
      freeTierMb: 10240,
      orphanCount: 0,
      orphanBytes: 0,
      orphanKeys: [] as string[],
    };
  }

  const [summary, referenced] = await Promise.all([listR2ObjectsSummary(1000), getReferencedR2Keys()]);
  const orphans = summary.objects.filter((o) => !referenced.has(o.key));
  const orphanBytes = orphans.reduce((s, o) => s + o.sizeBytes, 0);

  // Sync live R2 bytes back into usage tracker so quota checks stay exact
  const usage = await getUsageCounters();
  if (usage.r2TrackedBytes !== summary.totalBytes) {
    await persistUsage({ ...usage, r2TrackedBytes: summary.totalBytes });
  }

  return {
    configured: true,
    objectCount: summary.objectCount,
    totalBytes: summary.totalBytes,
    totalMb: Number((summary.totalBytes / (1024 * 1024)).toFixed(2)),
    freeTierMb: 10240,
    orphanCount: orphans.length,
    orphanBytes,
    orphanKeys: orphans.map((o) => o.key),
  };
}

/* ================= AUTOMATED & MANUAL DATA RETENTION CLEANUP ================= */

export interface CleanupSummary {
  expiredSessionsDeleted: number;
  oldAuditLogsDeleted: number;
  oldAiGenerationsDeleted: number;
  oldPdfChatsDeleted: number;
  oldGameSessionsDeleted: number;
  orphanR2Deleted: number;
  dbSizeMbAfter: number;
  executedAt: string;
}

export async function runZeroCostCleanup(options?: {
  purgeOrphanR2?: boolean;
}): Promise<CleanupSummary> {
  const limits = await getZeroCostLimits();
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  // 1. Delete expired auth sessions
  const expiredSessions = await db.session.deleteMany({
    where: { expiresAt: { lt: now } },
  });

  // 2. Trim old audit logs beyond retention window (always keep newest 500)
  const newest500 = await db.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 500,
    select: { id: true },
  });
  const keepAuditIds = newest500.map((x) => x.id);
  const oldAudit = await db.auditLog.deleteMany({
    where: {
      createdAt: { lt: daysAgo(limits.retentionAuditDays) },
      ...(keepAuditIds.length > 0 ? { id: { notIn: keepAuditIds } } : {}),
    },
  });

  // 3. Trim old AI generations beyond retention window
  const oldAi = await db.aiGeneration.deleteMany({
    where: { createdAt: { lt: daysAgo(limits.retentionAiDays) } },
  });

  // 4. Trim old PDF chat sessions (large text blobs) beyond retention window
  const oldPdf = await db.pdfChatSession.deleteMany({
    where: { updatedAt: { lt: daysAgo(limits.retentionPdfChatDays) } },
  });

  // 5. Trim finished or stale game sessions beyond retention window
  const oldGames = await db.gameSession.deleteMany({
    where: {
      createdAt: { lt: daysAgo(limits.retentionGameDays) },
      status: { in: ['FINISHED', 'WAITING'] },
    },
  });

  // 6. Optional orphan R2 file purge
  let orphanR2Deleted = 0;
  if (options?.purgeOrphanR2 && isR2Configured()) {
    const r2 = await getR2HealthAndOrphans();
    if (r2.orphanKeys.length > 0) {
      orphanR2Deleted = await deleteR2Objects(r2.orphanKeys);
      await getR2HealthAndOrphans(); // re-sync live byte count
    }
  }

  const usage = await getUsageCounters();
  const executedAt = now.toISOString();
  await persistUsage({ ...usage, lastCleanupAt: executedAt });

  const dbAfter = await getPostgresStorageStats();

  return {
    expiredSessionsDeleted: expiredSessions.count,
    oldAuditLogsDeleted: oldAudit.count,
    oldAiGenerationsDeleted: oldAi.count,
    oldPdfChatsDeleted: oldPdf.count,
    oldGameSessionsDeleted: oldGames.count,
    orphanR2Deleted,
    dbSizeMbAfter: dbAfter.totalMb,
    executedAt,
  };
}
