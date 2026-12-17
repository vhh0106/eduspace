'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, FlaskConical, Search, ShieldCheck, Users, XCircle } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { STEAM_PILLARS } from './edp';

export interface SteamProjectSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  gradeBand: string;
  difficulty: string;
  durationMin: number;
  pillars: string[];
  materials: string[];
  costLevel: string;
  groupMode: string;
  groupSize: number;
}

interface GalleryItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  completedSteps: number;
  project: { title: string; slug: string };
  author: { displayName: string };
}

interface PendingItem {
  id: string;
  title: string;
  description: string;
  completedSteps: number;
  project: { title: string };
  author: { fullName: string; email: string };
}

const GRADE_BANDS = ['Tất cả', 'Mầm non', 'Tiểu học', 'THCS', 'THPT'];
const DURATION_FILTERS = [
  { id: 'all', label: 'Mọi thời lượng' },
  { id: 'short', label: '≤ 60 phút' },
  { id: 'medium', label: '61–120 phút' },
  { id: 'long', label: '> 120 phút' },
];

export function SteamHubClient({ projects, isLoggedIn }: { projects: SteamProjectSummary[]; isLoggedIn: boolean }) {
  const [query, setQuery] = useState('');
  const [grade, setGrade] = useState('Tất cả');
  const [pillar, setPillar] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState('Tất cả');
  const [duration, setDuration] = useState('all');
  const [cost, setCost] = useState('Tất cả');
  const [groupMode, setGroupMode] = useState('Tất cả');

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [pending, setPending] = useState<PendingItem[]>([]);
  const [isModerator, setIsModerator] = useState(false);
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  async function loadSubmissions() {
    const res = await fetch('/api/v1/steam/submissions', { cache: 'no-store' });
    const json = await res.json();
    if (res.ok) {
      setGallery(json.data.gallery || []);
      setPending(json.data.pending || []);
      setIsModerator(Boolean(json.data.isModerator));
    }
  }

  useEffect(() => {
    loadSubmissions();
  }, []);

  const difficulties = useMemo(() => ['Tất cả', ...Array.from(new Set(projects.map((p) => p.difficulty)))], [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (grade !== 'Tất cả' && p.gradeBand !== grade) return false;
      if (pillar && !p.pillars.includes(pillar)) return false;
      if (difficulty !== 'Tất cả' && p.difficulty !== difficulty) return false;
      if (cost !== 'Tất cả' && p.costLevel !== cost) return false;
      if (groupMode !== 'Tất cả' && p.groupMode !== groupMode) return false;
      if (duration === 'short' && p.durationMin > 60) return false;
      if (duration === 'medium' && (p.durationMin <= 60 || p.durationMin > 120)) return false;
      if (duration === 'long' && p.durationMin <= 120) return false;
      if (q && !`${p.title} ${p.summary} ${p.materials.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, query, grade, pillar, difficulty, cost, groupMode, duration]);

  async function moderate(submissionId: string, decision: 'APPROVED' | 'REJECTED') {
    setModeratingId(submissionId);
    try {
      const res = await fetch('/api/v1/steam/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          decision,
          moderatorNote:
            decision === 'APPROVED'
              ? 'Sản phẩm sáng tạo, đã được đưa vào triển lãm!'
              : 'Em hãy bổ sung thêm chi tiết các bước EDP và nộp lại nhé.',
        }),
      });
      if (res.ok) await loadSubmissions();
    } finally {
      setModeratingId(null);
    }
  }

  const selectCls = 'rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink';

  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-600 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          <FlaskConical className="h-4 w-4" />
          STEAM Education Hub · Quy trình 8 bước EDP
        </div>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Khám phá – Sáng tạo – Chế tạo – Chia sẻ</h1>
        <p className="mt-2 max-w-2xl text-sm text-emerald-50 sm:text-base">
          {projects.length} dự án Science · Technology · Engineering · Arts · Mathematics từ Mầm non đến THPT. Ghi nhật ký 8 bước
          Engineering Design Process, nộp sản phẩm và tham gia triển lãm có kiểm duyệt an toàn.
        </p>
      </div>

      {/* Filters */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm dự án, vật liệu..."
              className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <select aria-label="Độ khó" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={selectCls}>
            {difficulties.map((d) => (
              <option key={d}>{d === 'Tất cả' ? 'Mọi độ khó' : d}</option>
            ))}
          </select>
          <select aria-label="Thời lượng" value={duration} onChange={(e) => setDuration(e.target.value)} className={selectCls}>
            {DURATION_FILTERS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
          <select aria-label="Chi phí" value={cost} onChange={(e) => setCost(e.target.value)} className={selectCls}>
            {['Tất cả', 'Thấp', 'Trung bình', 'Cao'].map((c) => (
              <option key={c} value={c}>
                {c === 'Tất cả' ? 'Mọi chi phí' : `Chi phí ${c.toLowerCase()}`}
              </option>
            ))}
          </select>
          <select aria-label="Hình thức" value={groupMode} onChange={(e) => setGroupMode(e.target.value)} className={selectCls}>
            {['Tất cả', 'Cá nhân', 'Nhóm'].map((g) => (
              <option key={g} value={g}>
                {g === 'Tất cả' ? 'Cá nhân & Nhóm' : g}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {GRADE_BANDS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                grade === g ? 'bg-emerald-600 text-white' : 'border border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {g}
            </button>
          ))}
          <span className="mx-1 w-px bg-border" />
          {Object.entries(STEAM_PILLARS).map(([key, p]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPillar(pillar === key ? null : key)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${p.color} ${pillar === key ? 'ring-2 ring-offset-1 ring-emerald-500' : ''}`}
            >
              {key} · {p.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Project grid */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">Dự án STEAM ({filtered.length})</h2>
        {filtered.length === 0 ? (
          <Card className="py-8 text-center text-sm text-muted">Không có dự án phù hợp bộ lọc. Hãy thử nới rộng tiêu chí.</Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <Card key={p.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {p.pillars.map((k) => (
                      <span key={k} className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${STEAM_PILLARS[k]?.color || ''}`}>
                        {k}
                      </span>
                    ))}
                    <Badge>{p.gradeBand}</Badge>
                  </div>
                  <h3 className="font-bold text-ink">{p.title}</h3>
                  <p className="line-clamp-3 text-xs text-muted">{p.summary}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {p.durationMin} phút
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {p.groupMode === 'Nhóm' ? `Nhóm ${p.groupSize} HS` : 'Cá nhân'}
                    </span>
                    <span>Độ khó: {p.difficulty}</span>
                    <span>Chi phí: {p.costLevel}</span>
                  </div>
                </div>
                <Link href={`/steam/${p.slug}`}>
                  <Button size="sm" className="w-full">
                    Xem dự án & Ghi nhật ký EDP
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Moderation queue */}
      {isModerator && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Hàng chờ kiểm duyệt ({pending.length})
          </h2>
          {pending.length === 0 ? (
            <Card className="py-6 text-center text-sm text-muted">Không có sản phẩm nào đang chờ duyệt.</Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pending.map((s) => (
                <Card key={s.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">{s.project.title}</Badge>
                    <span className="text-xs text-muted">{s.completedSteps}/8 bước EDP</span>
                  </div>
                  <h3 className="font-bold text-ink">{s.title}</h3>
                  <p className="line-clamp-3 text-xs text-muted">{s.description}</p>
                  <p className="text-[11px] text-muted">
                    Tác giả: {s.author.fullName} ({s.author.email})
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" loading={moderatingId === s.id} onClick={() => moderate(s.id, 'APPROVED')}>
                      <CheckCircle2 className="h-4 w-4" /> Duyệt vào triển lãm
                    </Button>
                    <Button size="sm" variant="outline" disabled={moderatingId === s.id} onClick={() => moderate(s.id, 'REJECTED')}>
                      <XCircle className="h-4 w-4" /> Yêu cầu bổ sung
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Moderated gallery */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">Triển lãm sản phẩm học sinh ({gallery.length})</h2>
        <p className="text-xs text-muted">
          Chỉ hiển thị sản phẩm đã được giáo viên duyệt. Tên tác giả được rút gọn để bảo vệ quyền riêng tư của học sinh.
        </p>
        {gallery.length === 0 ? (
          <Card className="py-8 text-center text-sm text-muted">
            Chưa có sản phẩm nào trong triển lãm.{' '}
            {isLoggedIn ? 'Hãy chọn một dự án và nộp sản phẩm đầu tiên!' : 'Đăng nhập để nộp sản phẩm của em.'}
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((g) => (
              <Card key={g.id} className="space-y-2">
                {g.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.imageUrl} alt={g.title} className="h-40 w-full rounded-xl object-cover" loading="lazy" />
                )}
                <Badge variant="success">{g.project.title}</Badge>
                <h3 className="font-bold text-ink">{g.title}</h3>
                <p className="line-clamp-3 text-xs text-muted">{g.description}</p>
                <p className="text-[11px] text-muted">
                  Nhà sáng chế nhí: <strong>{g.author.displayName}</strong> · {g.completedSteps}/8 bước EDP
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
