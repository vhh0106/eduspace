'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import type { DbTableSize, UsageCounters, ZeroCostLimits } from '@/lib/quota-guard';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import {
  Database,
  HardDrive,
  Mail,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface DataGuardPayload {
  limits: ZeroCostLimits;
  usage: UsageCounters;
  postgres: {
    totalBytes: number;
    totalMb: number;
    freeTierMb: number;
    tables: DbTableSize[];
  };
  r2: {
    configured: boolean;
    objectCount: number;
    totalBytes: number;
    totalMb: number;
    freeTierMb: number;
    orphanCount: number;
    orphanBytes: number;
    orphanKeys: string[];
  };
}

function MeterBar({
  label,
  usedText,
  capText,
  freeTierText,
  pct,
  icon: Icon,
}: {
  label: string;
  usedText: string;
  capText: string;
  freeTierText: string;
  pct: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const barColor =
    clamped >= 85 ? 'bg-danger' : clamped >= 65 ? 'bg-accent' : 'bg-emerald-500';
  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-ink">{label}</p>
            <p className="text-[11px] text-muted">Gói 0đ: {freeTierText}</p>
          </div>
        </div>
        <Badge variant={clamped >= 85 ? 'danger' : clamped >= 65 ? 'accent' : 'success'}>
          {clamped.toFixed(1)}%
        </Badge>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${clamped}%` }} />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-ink">{usedText}</span>
        <span className="text-muted">Trần khóa: {capText}</span>
      </div>
    </Card>
  );
}

export function ZeroCostGuardPanel() {
  const { toast } = useApp();
  const [data, setData] = useState<DataGuardPayload | null>(null);
  const [limitsForm, setLimitsForm] = useState<ZeroCostLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cleaning, setCleaning] = useState<'db' | 'all' | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/data-guard');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setLimitsForm(json.data.limits);
      } else {
        toast({ title: 'Không thể tải dữ liệu hạn mức', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!limitsForm) return;
    setSaving(true);
    try {
      const res = await fetch('/api/v1/admin/data-guard', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(limitsForm),
      });
      const json = await res.json();
      if (json.success) {
        setLimitsForm(json.data.limits);
        setData((prev) => (prev ? { ...prev, limits: json.data.limits } : prev));
        toast({ title: 'Đã lưu cấu hình Khóa Trần 0đ!', variant: 'success' });
      } else {
        toast({ title: 'Lỗi lưu cấu hình', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCleanup = async (purgeOrphanR2: boolean) => {
    if (
      purgeOrphanR2 &&
      !confirm('Xóa toàn bộ tệp mồ côi trên Cloudflare R2 (các tệp không gắn với sản phẩm, học liệu hoặc bài viết nào)?')
    ) {
      return;
    }
    setCleaning(purgeOrphanR2 ? 'all' : 'db');
    try {
      const res = await fetch('/api/v1/admin/data-guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purgeOrphanR2 }),
      });
      const json = await res.json();
      if (json.success) {
        setData({
          limits: json.data.limits,
          usage: json.data.usage,
          postgres: json.data.postgres,
          r2: json.data.r2,
        });
        const s = json.data.summary;
        toast({
          title: 'Dọn dữ liệu thành công!',
          description: `Đã xóa ${s.expiredSessionsDeleted} phiên hết hạn, ${s.oldAuditLogsDeleted} audit cũ, ${s.oldAiGenerationsDeleted} AI cũ, ${s.oldPdfChatsDeleted} PDF chat cũ, ${s.oldGameSessionsDeleted} phòng game cũ, ${s.orphanR2Deleted} tệp mồ côi R2. DB hiện tại: ${s.dbSizeMbAfter} MB.`,
          variant: 'success',
        });
      } else {
        toast({ title: 'Dọn dữ liệu thất bại', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setCleaning(null);
    }
  };

  if (loading || !data || !limitsForm) {
    return (
      <Card className="p-8 text-center text-sm text-muted">
        Đang đo dung lượng thực tế Neon PostgreSQL, Cloudflare R2, Resend &amp; Gemini...
      </Card>
    );
  }

  const dbPct = (data.postgres.totalMb / data.limits.dbMaxMb) * 100;
  const r2Pct = (data.r2.totalMb / data.limits.r2MaxMb) * 100;
  const emailDayPct = (data.usage.emailsToday / data.limits.emailMaxDaily) * 100;
  const aiDayPct = (data.usage.aiCallsToday / data.limits.aiMaxDaily) * 100;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <Card className="border-emerald-300 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="font-display text-lg font-extrabold text-ink">
                Hệ thống Khóa Trần 0đ (Zero-Cost Data &amp; Quota Guardrails)
              </h2>
              <Badge variant={limitsForm.enabled ? 'success' : 'danger'}>
                {limitsForm.enabled ? 'ĐANG BẢO VỆ 0Đ' : 'ĐÃ TẮT BẢO VỆ'}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Tự động chặn ghi/gửi/tải lên trước khi chạm hạn mức Miễn phí của <strong>Neon (512 MB)</strong>,{' '}
              <strong>Cloudflare R2 (10 GB)</strong>, <strong>Resend (100 thư/ngày · 3.000/tháng)</strong> &amp;{' '}
              <strong>Gemini AI</strong>. Cron tự động dọn rác mỗi ngày lúc 09:00 giờ Việt Nam.
            </p>
            {data.usage.lastCleanupAt && (
              <p className="text-[11px] text-muted">
                Lần dọn rác gần nhất: <strong>{data.usage.lastCleanupAt.replace('T', ' ').slice(0, 19)} UTC</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={loadData}>
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới số liệu
            </Button>
            <Button size="sm" variant="secondary" loading={cleaning === 'db'} onClick={() => handleCleanup(false)}>
              <Trash2 className="h-3.5 w-3.5" /> Dọn rác Database ngay
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={cleaning === 'all'}
              disabled={!data.r2.configured || data.r2.orphanCount === 0}
              onClick={() => handleCleanup(true)}
            >
              <HardDrive className="h-3.5 w-3.5" /> Xóa {data.r2.orphanCount} file mồ côi R2
            </Button>
          </div>
        </div>
      </Card>

      {/* 4 Live Quota Gauges */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MeterBar
          label="Neon PostgreSQL"
          usedText={`${data.postgres.totalMb} MB đang dùng`}
          capText={`${data.limits.dbMaxMb} MB`}
          freeTierText="512 MB / dự án"
          pct={dbPct}
          icon={Database}
        />
        <MeterBar
          label="Cloudflare R2 Storage"
          usedText={`${data.r2.totalMb} MB (${data.r2.objectCount} tệp)`}
          capText={`${(data.limits.r2MaxMb / 1024).toFixed(1)} GB`}
          freeTierText="10 GB · 0đ băng thông"
          pct={r2Pct}
          icon={HardDrive}
        />
        <MeterBar
          label="Resend Email (Hôm nay)"
          usedText={`${data.usage.emailsToday} hôm nay · ${data.usage.emailsMonth} tháng`}
          capText={`${data.limits.emailMaxDaily}/ngày · ${formatNumber(data.limits.emailMaxMonthly)}/tháng`}
          freeTierText="100/ngày · 3.000/tháng"
          pct={emailDayPct}
          icon={Mail}
        />
        <MeterBar
          label="Gemini AI (Hôm nay)"
          usedText={`${data.usage.aiCallsToday} hôm nay · ${data.usage.aiCallsMonth} tháng`}
          capText={`${data.limits.aiMaxDaily}/ngày · ${formatNumber(data.limits.aiMaxMonthly)}/tháng`}
          freeTierText="Khóa trần chống phát sinh phí"
          pct={aiDayPct}
          icon={Sparkles}
        />
      </div>

      {/* Split: Top Postgres Tables + Editable Hard Cap Config */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-ink">Bảng dữ liệu chiếm dung lượng nhất</h3>
            <Badge variant="neutral">{data.postgres.totalMb} / 512 MB</Badge>
          </div>
          <div className="space-y-2">
            {data.postgres.tables.map((t) => (
              <div
                key={t.tableName}
                className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2 text-xs"
              >
                <div>
                  <code className="font-bold text-ink">{t.tableName}</code>
                  <span className="ml-2 text-muted">({formatNumber(t.rowEstimate)} dòng)</span>
                </div>
                <span className="font-mono font-bold text-primary">{t.sizeMb} MB</span>
              </div>
            ))}
          </div>

          {data.r2.configured && (
            <div className="mt-4 rounded-xl border border-border bg-canvas p-3 text-xs space-y-1">
              <p className="font-bold text-ink">Kiểm tra tệp mồ côi Cloudflare R2</p>
              <p className="text-muted">
                Tổng tệp: <strong>{data.r2.objectCount}</strong> · Tệp không còn tham chiếu:{' '}
                <strong className={data.r2.orphanCount > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                  {data.r2.orphanCount} tệp ({(data.r2.orphanBytes / (1024 * 1024)).toFixed(2)} MB)
                </strong>
              </p>
              <p className="text-muted">
                Lượt tải lên R2 tháng này: <strong>{data.usage.r2UploadsMonth}</strong> /{' '}
                {formatNumber(data.limits.r2MaxMonthlyUploads)} (Miễn phí 1.000.000/tháng)
              </p>
            </div>
          )}
        </Card>

        <Card className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink">Tùy chỉnh Ngưỡng Khóa Trần 0đ &amp; Lưu trữ</h3>
              <p className="text-xs text-muted">
                Mọi giới hạn được chặn cứng ở máy chủ — không bao giờ vượt quá hạn mức miễn phí của nhà cung cấp.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
              <input
                type="checkbox"
                checked={limitsForm.enabled}
                onChange={(e) => setLimitsForm({ ...limitsForm, enabled: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              Bật Khóa 0đ
            </label>
          </div>

          <form onSubmit={handleSaveLimits} className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Trần Cloudflare R2 (MB, tối đa 9500 MB)"
              type="number"
              min={100}
              max={9500}
              value={limitsForm.r2MaxMb}
              onChange={(e) => setLimitsForm({ ...limitsForm, r2MaxMb: Number(e.target.value) })}
            />
            <Input
              label="Dung lượng tối đa mỗi tệp tải lên (MB)"
              type="number"
              min={1}
              max={25}
              value={limitsForm.r2MaxFileMb}
              onChange={(e) => setLimitsForm({ ...limitsForm, r2MaxFileMb: Number(e.target.value) })}
            />
            <Input
              label="Trần Email Resend / ngày (tối đa 98)"
              type="number"
              min={10}
              max={98}
              value={limitsForm.emailMaxDaily}
              onChange={(e) => setLimitsForm({ ...limitsForm, emailMaxDaily: Number(e.target.value) })}
            />
            <Input
              label="Trần Email Resend / tháng (tối đa 2950)"
              type="number"
              min={100}
              max={2950}
              value={limitsForm.emailMaxMonthly}
              onChange={(e) => setLimitsForm({ ...limitsForm, emailMaxMonthly: Number(e.target.value) })}
            />
            <Input
              label="Trần Gemini AI / ngày (toàn hệ thống)"
              type="number"
              min={10}
              max={10000}
              value={limitsForm.aiMaxDaily}
              onChange={(e) => setLimitsForm({ ...limitsForm, aiMaxDaily: Number(e.target.value) })}
            />
            <Input
              label="Trần Gemini AI / tháng (toàn hệ thống)"
              type="number"
              min={100}
              max={100000}
              value={limitsForm.aiMaxMonthly}
              onChange={(e) => setLimitsForm({ ...limitsForm, aiMaxMonthly: Number(e.target.value) })}
            />
            <Input
              label="Tự xóa Audit Log cũ hơn (ngày)"
              type="number"
              min={7}
              max={365}
              value={limitsForm.retentionAuditDays}
              onChange={(e) => setLimitsForm({ ...limitsForm, retentionAuditDays: Number(e.target.value) })}
            />
            <Input
              label="Tự xóa lịch sử AI & PDF Chat cũ hơn (ngày)"
              type="number"
              min={7}
              max={365}
              value={limitsForm.retentionAiDays}
              onChange={(e) =>
                setLimitsForm({
                  ...limitsForm,
                  retentionAiDays: Number(e.target.value),
                  retentionPdfChatDays: Number(e.target.value),
                })
              }
            />
            <div className="sm:col-span-2 pt-2">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" /> Lưu cấu hình Bảo vệ 0đ
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
