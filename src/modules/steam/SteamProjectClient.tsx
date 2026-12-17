'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Package, ShieldAlert, Sparkles, Users } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { countCompletedEdpSteps, EDP_STEPS, STEAM_PILLARS, type EdpJournal } from './edp';
import type { SteamProjectSummary } from './SteamHubClient';

interface MySubmission {
  id: string;
  title: string;
  status: string;
  completedSteps: number;
  moderatorNote: string | null;
  project: { slug: string };
}

const STATUS_LABEL: Record<string, { label: string; variant: 'success' | 'primary' | 'accent' }> = {
  PENDING: { label: 'Đang chờ giáo viên duyệt', variant: 'accent' },
  APPROVED: { label: 'Đã vào triển lãm', variant: 'success' },
  REJECTED: { label: 'Cần bổ sung thêm', variant: 'primary' },
};

export function SteamProjectClient({
  project,
  safetyNote,
  isLoggedIn,
}: {
  project: SteamProjectSummary;
  safetyNote: string | null;
  isLoggedIn: boolean;
}) {
  const draftKey = `eduspace-edp-${project.id}`;
  const [journal, setJournal] = useState<EdpJournal>({});
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mine, setMine] = useState<MySubmission[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) setJournal(JSON.parse(raw));
    } catch {
      /* ignore malformed draft */
    }
  }, [draftKey]);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(journal));
  }, [journal, draftKey]);

  async function loadMine() {
    if (!isLoggedIn) return;
    const res = await fetch(`/api/v1/steam/submissions?projectId=${project.id}`, { cache: 'no-store' });
    const json = await res.json();
    if (res.ok) setMine((json.data.mine || []).filter((m: MySubmission) => m.project.slug === project.slug));
  }

  useEffect(() => {
    loadMine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completed = countCompletedEdpSteps(journal);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/steam/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id, title, description, imageUrl, edp: journal }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể nộp sản phẩm.');
        return;
      }
      const xp = json.data.gamification ? ` Em nhận được +${20 + completed * 10} XP!` : '';
      setSuccess(`Đã nộp sản phẩm thành công, đang chờ giáo viên duyệt vào triển lãm.${xp}`);
      setTitle('');
      setDescription('');
      setImageUrl('');
      setJournal({});
      localStorage.removeItem(draftKey);
      loadMine();
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/steam" className="text-sm font-semibold text-primary hover:underline">
        ← Quay lại STEAM Hub
      </Link>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {project.pillars.map((k) => (
            <span key={k} className={`rounded-md px-2 py-0.5 text-xs font-bold ${STEAM_PILLARS[k]?.color || ''}`}>
              {k} · {STEAM_PILLARS[k]?.label}
            </span>
          ))}
          <Badge>{project.gradeBand}</Badge>
          <Badge variant="primary">{project.difficulty}</Badge>
        </div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{project.title}</h1>
        <p className="text-sm text-muted">{project.summary}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-canvas p-3 text-sm">
            <Clock className="mb-1 h-4 w-4 text-primary" />
            <strong className="text-ink">{project.durationMin} phút</strong>
            <p className="text-xs text-muted">Thời lượng dự kiến</p>
          </div>
          <div className="rounded-xl bg-canvas p-3 text-sm">
            <Users className="mb-1 h-4 w-4 text-primary" />
            <strong className="text-ink">{project.groupMode === 'Nhóm' ? `Nhóm ${project.groupSize} học sinh` : 'Cá nhân'}</strong>
            <p className="text-xs text-muted">Hình thức tổ chức</p>
          </div>
          <div className="rounded-xl bg-canvas p-3 text-sm">
            <Package className="mb-1 h-4 w-4 text-primary" />
            <strong className="text-ink">Chi phí {project.costLevel.toLowerCase()}</strong>
            <p className="text-xs text-muted">{project.materials.length} loại vật liệu</p>
          </div>
        </div>
        {project.materials.length > 0 && (
          <div>
            <h2 className="mb-2 text-sm font-bold text-ink">Vật liệu cần chuẩn bị</h2>
            <ul className="flex flex-wrap gap-2">
              {project.materials.map((m) => (
                <li key={m} className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-ink">
                  {m}
                </li>
              ))}
            </ul>
          </div>
        )}
        {safetyNote && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Lưu ý an toàn:</strong> {safetyNote}
            </span>
          </div>
        )}
      </Card>

      {/* EDP Journal */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink">Nhật ký Thiết kế Kỹ thuật 8 bước (EDP)</h2>
            <p className="text-xs text-muted">Bản nháp được tự động lưu trên thiết bị của em. Hoàn thành ít nhất 4/8 bước để nộp sản phẩm.</p>
          </div>
          <div className="min-w-[180px]">
            <div className="mb-1 flex justify-between text-xs font-bold text-ink">
              <span>Tiến độ</span>
              <span>{completed}/8 bước</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(completed / 8) * 100}%` }} />
            </div>
          </div>
        </div>

        {!isLoggedIn ? (
          <div className="rounded-xl bg-canvas p-5 text-center text-sm text-muted">
            <Link href="/login" className="font-bold text-primary hover:underline">
              Đăng nhập
            </Link>{' '}
            để ghi nhật ký EDP và nộp sản phẩm vào triển lãm.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <ol className="grid gap-4 md:grid-cols-2">
              {EDP_STEPS.map((step, idx) => {
                const done = (journal[step.key] || '').trim().length >= 10;
                return (
                  <li key={step.key} className="space-y-1.5">
                    <label htmlFor={`edp-${step.key}`} className="flex items-center gap-2 text-sm font-bold text-ink">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                          done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                      </span>
                      {step.label}
                    </label>
                    <textarea
                      id={`edp-${step.key}`}
                      rows={3}
                      maxLength={2000}
                      value={journal[step.key] || ''}
                      onChange={(e) => setJournal((prev) => ({ ...prev, [step.key]: e.target.value }))}
                      placeholder={step.hint}
                      className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
                    />
                  </li>
                );
              })}
            </ol>

            <div className="grid gap-3 border-t border-border pt-5 md:grid-cols-2">
              <Input label="Tên sản phẩm" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Cây cầu giấy siêu bền" />
              <Input
                label="Đường dẫn ảnh sản phẩm (tùy chọn)"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                hint="Không chụp khuôn mặt hoặc thông tin cá nhân."
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="steam-desc" className="block text-sm font-medium text-ink">
                Mô tả ngắn sản phẩm
              </label>
              <textarea
                id="steam-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
                placeholder="Sản phẩm của em giải quyết vấn đề gì và hoạt động như thế nào?"
              />
            </div>
            {error && <p className="text-sm font-semibold text-danger">{error}</p>}
            {success && <p className="text-sm font-semibold text-emerald-600">{success}</p>}
            <Button type="submit" loading={submitting} disabled={completed < 4}>
              <Sparkles className="h-4 w-4" />
              Nộp sản phẩm vào triển lãm ({completed}/8)
            </Button>
          </form>
        )}
      </Card>

      {mine.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-ink">Sản phẩm em đã nộp cho dự án này</h2>
          <ul className="space-y-2">
            {mine.map((m) => {
              const st = STATUS_LABEL[m.status] || STATUS_LABEL.PENDING;
              return (
                <li key={m.id} className="rounded-xl border border-border bg-canvas p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-ink">{m.title}</strong>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {m.completedSteps}/8 bước EDP{m.moderatorNote ? ` · Nhận xét: ${m.moderatorNote}` : ''}
                  </p>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
