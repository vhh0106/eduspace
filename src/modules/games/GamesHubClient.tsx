'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  Flame,
  Gamepad2,
  Gift,
  Layers,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui/primitives';
import {
  calculateGameScore,
  DEFAULT_GAME_ITEMS,
  GAMES_40_CATALOG,
  type GameContentItem,
  type GameTemplateItem,
  type PlayableEngine,
} from './catalog';

export interface SavedGameSummary {
  id: string;
  title: string;
  templateSlug: string;
  subject: string;
  gradeLevel: string;
  playCount: number;
  authorName: string;
  items: GameContentItem[];
}

interface GamesHubClientProps {
  isLoggedIn: boolean;
  initialGames: SavedGameSummary[];
}

const ENGINE_LABELS: Record<PlayableEngine, string> = {
  quiz: 'Trắc nghiệm & Thi đấu',
  matching: 'Ghép cặp & Phân loại',
  word: 'Từ vựng & Sắp xếp chữ',
  box: 'Hộp bí mật & May mắn',
};

function scrambleText(input: string): string {
  const chars = input.replace(/\s+/g, '').split('');
  if (chars.length <= 2) return input;
  // Deterministic Fisher-Yates shuffle based on character codes to avoid hydration/render jitter
  const arr = [...chars];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + arr[i].charCodeAt(0)) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const joined = arr.join(' ');
  return joined.replace(/\s+/g, '') === chars.join('') ? arr.reverse().join(' ') : joined;
}

export function GamesHubClient({ isLoggedIn, initialGames }: GamesHubClientProps) {
  const [savedGames, setSavedGames] = useState<SavedGameSummary[]>(initialGames);
  const [selectedTemplate, setSelectedTemplate] = useState<GameTemplateItem>(GAMES_40_CATALOG[0]);
  const [activeGameId, setActiveGameId] = useState<string>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Create Game modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Tổng hợp');
  const [newGrade, setNewGrade] = useState('Tiểu học');
  const [newTemplateSlug, setNewTemplateSlug] = useState('speed-quiz');
  const [newItemsText, setNewItemsText] = useState(
    'Thủ đô của Việt Nam là gì? | Hà Nội | Hà Nội; Đà Nẵng; Huế; Cần Thơ\nGiá trị của 5 × 6 bằng bao nhiêu? | 30 | 25; 30; 35; 40\nHành tinh đỏ trong Hệ Mặt Trời là gì? | Sao Hỏa | Sao Kim; Sao Hỏa; Sao Mộc; Sao Thổ'
  );
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Live PIN hosting state
  const [hostingId, setHostingId] = useState<string | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(true);
  const [hostedSession, setHostedSession] = useState<{ pin: string; joinUrl: string; title: string } | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(GAMES_40_CATALOG.map((g) => g.category)));
    return ['ALL', ...unique];
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_40_CATALOG.filter((g) => {
      if (selectedCategory !== 'ALL' && g.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        g.nameVi.toLowerCase().includes(q) ||
        g.nameEn.toLowerCase().includes(q) ||
        g.number.includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const activeItems: GameContentItem[] = useMemo(() => {
    if (activeGameId === 'default') return DEFAULT_GAME_ITEMS;
    const found = savedGames.find((g) => g.id === activeGameId);
    return found && found.items.length > 0 ? found.items : DEFAULT_GAME_ITEMS;
  }, [activeGameId, savedGames]);

  const activeGameTitle = useMemo(() => {
    if (activeGameId === 'default') return 'Bộ câu hỏi mẫu EduSpace (6 câu)';
    return savedGames.find((g) => g.id === activeGameId)?.title || 'Bộ câu hỏi mẫu EduSpace';
  }, [activeGameId, savedGames]);

  async function handleCreateGame(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    const lines = newItemsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const parsedItems: GameContentItem[] = lines
      .map((line) => {
        const [prompt, answer, rawOpts] = line.split('|').map((s) => s.trim());
        const options = rawOpts
          ? rawOpts
              .split(';')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined;
        return { prompt: prompt || '', answer: answer || '', options };
      })
      .filter((it) => it.prompt && it.answer);

    if (parsedItems.length < 2) {
      setCreateError('Cần ít nhất 2 dòng đúng định dạng: Câu hỏi | Đáp án | Lựa chọn 1; Lựa chọn 2');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/v1/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          templateSlug: newTemplateSlug,
          subject: newSubject,
          gradeLevel: newGrade,
          items: parsedItems,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCreateError(json?.error?.message || 'Không thể tạo trò chơi.');
        return;
      }
      const created: SavedGameSummary = {
        id: json.data.id,
        title: json.data.title,
        templateSlug: json.data.templateSlug,
        subject: json.data.subject,
        gradeLevel: json.data.gradeLevel,
        playCount: json.data.playCount || 0,
        authorName: 'Bạn',
        items: parsedItems,
      };
      setSavedGames((prev) => [created, ...prev]);
      setActiveGameId(created.id);
      const matchedTpl = GAMES_40_CATALOG.find((t) => t.slug === created.templateSlug);
      if (matchedTpl) setSelectedTemplate(matchedTpl);
      setNewTitle('');
      setCreateOpen(false);
    } catch {
      setCreateError('Lỗi kết nối máy chủ khi lưu trò chơi.');
    } finally {
      setCreating(false);
    }
  }

  async function handleHostPin(gameId: string, title: string) {
    setHostError(null);
    setHostingId(gameId);
    try {
      const res = await fetch('/api/v1/games/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, showLeaderboard }),
      });
      const json = await res.json();
      if (!res.ok) {
        setHostError(json?.error?.message || 'Không thể mở phòng thi đấu PIN.');
        return;
      }
      setHostedSession({
        pin: json.data.session.pin,
        joinUrl: json.data.joinUrl,
        title,
      });
    } catch {
      setHostError('Lỗi kết nối khi tạo phòng PIN.');
    } finally {
      setHostingId(null);
    }
  }

  function copyPin() {
    if (!hostedSession) return;
    navigator.clipboard?.writeText(hostedSession.pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-primary to-cyan-500 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Gamepad2 className="h-4 w-4" />
              Hệ sinh thái 40 Trò chơi Học tập & Thi đấu PIN trực tuyến
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              1 Bộ nội dung — Biến hóa thành 40 Trò chơi tương tác
            </h1>
            <p className="text-sm text-indigo-100 sm:text-base">
              Chọn bất kỳ mẫu trò chơi nào bên dưới để chơi thử ngay, chuyển đổi cơ chế chơi chỉ với 1 cú nhấp chuột, hoặc mở phòng thi đấu mã PIN 6 số cho cả lớp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/join">
              <Button variant="accent" size="lg">
                <Radio className="h-4 w-4" />
                Vào phòng bằng mã PIN
              </Button>
            </Link>
            {isLoggedIn ? (
              <Button
                variant="outline"
                size="lg"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Tạo trò chơi mới
              </Button>
            ) : (
              <Link href="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  Đăng nhập để tạo & mở phòng PIN
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Live Playable Stage */}
      <Card className="overflow-hidden border-2 border-primary/20 p-0">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-slate-50/80 px-5 py-4 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
              {selectedTemplate.number}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-ink">
                  {selectedTemplate.nameVi} ({selectedTemplate.nameEn})
                </h2>
                <Badge variant="primary">{ENGINE_LABELS[selectedTemplate.engine]}</Badge>
              </div>
              <p className="text-xs text-muted">
                Bộ dữ liệu đang dùng: <strong className="text-ink">{activeGameTitle}</strong> ({activeItems.length} mục)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn bộ nội dung trò chơi"
              value={activeGameId}
              onChange={(e) => setActiveGameId(e.target.value)}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="default">Bộ câu hỏi mẫu EduSpace (6 câu)</option>
              {savedGames.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.items.length} câu)
                </option>
              ))}
            </select>
            {activeGameId !== 'default' && isLoggedIn && (
              <Button
                size="sm"
                variant="secondary"
                loading={hostingId === activeGameId}
                onClick={() => handleHostPin(activeGameId, activeGameTitle)}
              >
                <Radio className="h-3.5 w-3.5" />
                Mở phòng PIN
              </Button>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <PlayableEngineStage
            key={`${selectedTemplate.slug}-${activeGameId}`}
            template={selectedTemplate}
            items={activeItems}
          />
        </div>
      </Card>

      {/* Hosted PIN Notification */}
      {hostError && (
        <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm font-medium text-danger">
          {hostError}
        </div>
      )}

      {hostedSession && (
        <Card className="border-2 border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Radio className="h-4 w-4 animate-pulse" />
                Phòng thi đấu trực tuyến đã mở!
              </div>
              <h3 className="text-lg font-bold text-ink">{hostedSession.title}</h3>
              <p className="text-sm text-muted">
                Học sinh truy cập <code className="rounded bg-surface px-1.5 py-0.5 font-semibold">/join</code> và nhập mã PIN:
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border-2 border-emerald-500 bg-surface px-5 py-2.5 text-center">
                <span className="font-mono text-3xl font-black tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                  {hostedSession.pin}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={copyPin}>
                <Copy className="h-4 w-4" />
                {copiedPin ? 'Đã sao chép' : 'Chép PIN'}
              </Button>
              <Link href={hostedSession.joinUrl}>
                <Button variant="primary" size="sm">
                  <Play className="h-4 w-4" />
                  Vào phòng ngay
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Saved Games in PostgreSQL */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink">Kho trò chơi đã lưu ({savedGames.length})</h2>
            <p className="text-sm text-muted">
              Các bộ trò chơi của giáo viên được lưu trong cơ sở dữ liệu — sẵn sàng mở phòng PIN thi đấu.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={showLeaderboard}
              onChange={(e) => setShowLeaderboard(e.target.checked)}
              className="h-4 w-4 rounded accent-primary"
            />
            Hiển thị bảng xếp hạng khi mở phòng PIN (tắt để bảo vệ tâm lý học sinh)
          </label>
        </div>

        {savedGames.length === 0 ? (
          <Card className="py-8 text-center">
            <p className="text-sm text-muted">
              Chưa có trò chơi tùy chỉnh nào. Nhấn <strong>&ldquo;Tạo trò chơi mới&rdquo;</strong> để lưu bộ câu hỏi đầu tiên vào PostgreSQL!
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedGames.map((g) => {
              const tpl = GAMES_40_CATALOG.find((t) => t.slug === g.templateSlug) || GAMES_40_CATALOG[2];
              return (
                <Card key={g.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">{tpl.nameVi}</Badge>
                      <span className="text-xs text-muted">{g.playCount} lượt tổ chức</span>
                    </div>
                    <h3 className="font-bold text-ink">{g.title}</h3>
                    <p className="text-xs text-muted">
                      {g.subject} • {g.gradeLevel} • {g.items.length} câu hỏi • Tác giả: {g.authorName}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setActiveGameId(g.id);
                        setSelectedTemplate(tpl);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Chơi thử
                    </Button>
                    {isLoggedIn && (
                      <Button
                        size="sm"
                        variant="primary"
                        className="flex-1"
                        loading={hostingId === g.id}
                        onClick={() => handleHostPin(g.id, g.title)}
                      >
                        <Radio className="h-3.5 w-3.5" />
                        Mở phòng PIN
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Full 40 Templates Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-ink">Danh mục đầy đủ 40 mẫu Trò chơi Học tập</h2>
            <p className="text-sm text-muted">
              Nhấn vào bất kỳ mẫu trò chơi nào để chuyển đổi ngay cơ chế hiển thị trên bộ nội dung hiện tại.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm trong 40 trò chơi..."
              className="w-full rounded-xl border border-border bg-surface py-2 pl-10 pr-3 text-sm text-ink"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {cat === 'ALL' ? `Tất cả (${GAMES_40_CATALOG.length})` : cat}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredCatalog.map((tpl) => {
            const isSelected = tpl.slug === selectedTemplate.slug;
            return (
              <button
                key={tpl.slug}
                type="button"
                onClick={() => {
                  setSelectedTemplate(tpl);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-border bg-surface hover:border-primary/50 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    #{tpl.number}
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-primary dark:bg-indigo-950/60">
                    {tpl.engine.toUpperCase()}
                  </span>
                </div>
                <div className="mt-3 space-y-0.5">
                  <p className="font-bold text-ink group-hover:text-primary">{tpl.nameVi}</p>
                  <p className="text-xs text-muted">{tpl.nameEn}</p>
                </div>
                <p className="mt-2 text-[11px] text-muted">{tpl.category}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Create Game Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo trò chơi học tập mới"
      >
        <form onSubmit={handleCreateGame} className="space-y-4">
          <Input
            label="Tên trò chơi"
            required
            placeholder="VD: Ôn tập Khoa học Tự nhiên lớp 5"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Môn học"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
            />
            <Input
              label="Khối lớp"
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
            />
          </div>
          <Select
            label="Mẫu trò chơi mặc định"
            value={newTemplateSlug}
            onChange={(e) => setNewTemplateSlug(e.target.value)}
            options={GAMES_40_CATALOG.map((g) => ({
              value: g.slug,
              label: `${g.number}. ${g.nameVi} (${g.nameEn})`,
            }))}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Danh sách câu hỏi (mỗi dòng: <code>Câu hỏi | Đáp án đúng | Lựa chọn 1; Lựa chọn 2; ...</code>)
            </label>
            <textarea
              rows={5}
              required
              value={newItemsText}
              onChange={(e) => setNewItemsText(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink"
            />
          </div>
          {createError && <p className="text-xs font-medium text-danger">{createError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={creating}>
              <Sparkles className="h-4 w-4" />
              Lưu trò chơi
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ================= 4 PLAYABLE INTERACTIVE ENGINES ================= */

function PlayableEngineStage({
  template,
  items,
}: {
  template: GameTemplateItem;
  items: GameContentItem[];
}) {
  if (template.engine === 'matching') {
    return <MatchingEngine items={items} />;
  }
  if (template.engine === 'word') {
    return <WordEngine items={items} />;
  }
  if (template.engine === 'box') {
    return <BoxEngine items={items} />;
  }
  return <QuizEngine items={items} />;
}

/* Engine 1: Quiz / Speed Quiz / True-False / Space Mission / Adventure Quest */
function QuizEngine({ items }: { items: GameContentItem[] }) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const current = items[idx];
  const options = useMemo(() => {
    if (!current) return [];
    if (current.options && current.options.length > 0) return current.options;
    const pool = items.map((i) => i.answer).filter((a) => a !== current.answer);
    return [current.answer, ...pool.slice(0, 3)];
  }, [current, items]);

  function pick(opt: string) {
    if (selected !== null) return;
    setSelected(opt);
    const correct = opt.trim().toLowerCase() === current.answer.trim().toLowerCase();
    const { delta, nextStreak } = calculateGameScore(correct, streak);
    setScore((s) => s + delta);
    setStreak(nextStreak);
  }

  function next() {
    if (idx + 1 >= items.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  }

  function reset() {
    setIdx(0);
    setScore(0);
    setStreak(0);
    setSelected(null);
    setFinished(false);
  }

  if (finished) {
    return (
      <div className="space-y-4 py-6 text-center">
        <Trophy className="mx-auto h-12 w-12 text-amber-500" />
        <h3 className="text-2xl font-extrabold text-ink">Hoàn thành thử thách!</h3>
        <p className="text-base text-muted">
          Tổng điểm của bạn: <strong className="text-2xl text-primary">{score}</strong> điểm
        </p>
        <Button onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Chơi lại
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-muted">
          Câu {idx + 1} / {items.length}
        </span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1 font-bold text-amber-600">
            <Flame className="h-4 w-4" /> Chuỗi {streak}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-primary">
            <Trophy className="h-4 w-4" /> {score} điểm
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-50 p-5 text-center dark:bg-slate-900">
        <p className="font-student text-lg font-bold text-ink sm:text-xl">{current.prompt}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt.trim().toLowerCase() === current.answer.trim().toLowerCase();
          let style = 'border-border bg-surface hover:border-primary';
          if (selected !== null) {
            if (isRight) style = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
            else if (isPicked) style = 'border-danger bg-danger/10 text-danger';
            else style = 'border-border bg-surface opacity-60';
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(opt)}
              className={`flex items-center justify-between rounded-2xl border-2 p-4 text-left text-sm font-semibold transition ${style}`}
            >
              <span>{opt}</span>
              {selected !== null && isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              {selected !== null && isPicked && !isRight && <XCircle className="h-5 w-5 text-danger" />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="flex justify-end">
          <Button onClick={next}>
            {idx + 1 >= items.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
          </Button>
        </div>
      )}
    </div>
  );
}

/* Engine 2: Matching Pairs / Memory / Group Sort / Drag & Drop */
function MatchingEngine({ items }: { items: GameContentItem[] }) {
  const [selectedPrompt, setSelectedPrompt] = useState<number | null>(null);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [moves, setMoves] = useState(0);

  const shuffledAnswers = useMemo(() => {
    return items
      .map((it, idx) => ({ idx, answer: it.answer }))
      .sort((a, b) => a.answer.localeCompare(b.answer));
  }, [items]);

  function handleSelectAnswer(answerIdx: number) {
    if (selectedPrompt === null || matchedIndices.includes(answerIdx)) return;
    setMoves((m) => m + 1);
    if (selectedPrompt === answerIdx) {
      setMatchedIndices((prev) => [...prev, answerIdx]);
      setSelectedPrompt(null);
    } else {
      setWrongFlash(true);
      setTimeout(() => setWrongFlash(false), 500);
    }
  }

  function reset() {
    setSelectedPrompt(null);
    setMatchedIndices([]);
    setMoves(0);
  }

  const allDone = matchedIndices.length === items.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">
          Chọn 1 câu hỏi bên trái, rồi nhấn đáp án khớp bên phải. Đã ghép:{' '}
          <strong className="text-primary">
            {matchedIndices.length}/{items.length}
          </strong>
        </span>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-muted">Số lượt: {moves}</span>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Làm lại
          </Button>
        </div>
      </div>

      {allDone ? (
        <div className="rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/30">
          <Trophy className="mx-auto mb-2 h-10 w-10 text-amber-500" />
          <p className="text-lg font-bold text-ink">Xuất sắc! Bạn đã ghép đúng tất cả {items.length} cặp sau {moves} lượt.</p>
          <Button className="mt-3" size="sm" onClick={reset}>
            Chơi lại
          </Button>
        </div>
      ) : (
        <div className={`grid gap-4 md:grid-cols-2 ${wrongFlash ? 'animate-pulse' : ''}`}>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Cột câu hỏi / Khái niệm</p>
            {items.map((it, idx) => {
              const matched = matchedIndices.includes(idx);
              const active = selectedPrompt === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={matched}
                  onClick={() => setSelectedPrompt(idx)}
                  className={`w-full rounded-xl border-2 p-3 text-left text-sm font-medium transition ${
                    matched
                      ? 'border-emerald-400 bg-emerald-50/70 text-emerald-700 line-through opacity-60 dark:bg-emerald-950/30'
                      : active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-surface text-ink hover:border-primary/50'
                  }`}
                >
                  {it.prompt}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Cột đáp án tương ứng</p>
            {shuffledAnswers.map((ans) => {
              const matched = matchedIndices.includes(ans.idx);
              return (
                <button
                  key={ans.idx}
                  type="button"
                  disabled={matched || selectedPrompt === null}
                  onClick={() => handleSelectAnswer(ans.idx)}
                  className={`w-full rounded-xl border-2 p-3 text-left text-sm font-semibold transition ${
                    matched
                      ? 'border-emerald-400 bg-emerald-50/70 text-emerald-700 opacity-60 dark:bg-emerald-950/30'
                      : selectedPrompt !== null
                      ? 'border-secondary/60 bg-surface text-ink hover:border-secondary hover:bg-secondary/5'
                      : 'border-border bg-surface text-muted'
                  }`}
                >
                  {ans.answer}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* Engine 3: Word Unscramble / Hangman / Anagram / Spelling Bee */
function WordEngine({ items }: { items: GameContentItem[] }) {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [score, setScore] = useState(0);

  const current = items[idx];
  const scrambled = useMemo(() => scrambleText(current?.answer || ''), [current]);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;
    if (guess.trim().toLowerCase() === current.answer.trim().toLowerCase()) {
      setStatus('correct');
      setScore((s) => s + 100);
    } else {
      setStatus('wrong');
    }
  }

  function nextWord() {
    setIdx((i) => (i + 1) % items.length);
    setGuess('');
    setStatus('idle');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-muted">
          Từ khóa {idx + 1} / {items.length}
        </span>
        <span className="font-bold text-primary">Điểm: {score}</span>
      </div>

      <div className="rounded-2xl bg-slate-50 p-5 text-center dark:bg-slate-900">
        <p className="text-sm text-muted">Gợi ý:</p>
        <p className="mt-1 text-lg font-bold text-ink">{current.prompt}</p>
        <div className="mt-4 inline-flex flex-wrap justify-center gap-1.5 rounded-xl bg-surface px-4 py-2 font-mono text-lg font-extrabold tracking-widest text-primary shadow-sm">
          {scrambled}
        </div>
      </div>

      <form onSubmit={handleCheck} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={guess}
          onChange={(e) => {
            setGuess(e.target.value);
            if (status !== 'idle') setStatus('idle');
          }}
          placeholder="Nhập từ khóa đúng..."
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink"
        />
        <Button type="submit">Kiểm tra</Button>
        <Button type="button" variant="outline" onClick={nextWord}>
          Từ tiếp theo →
        </Button>
      </form>

      {status === 'correct' && (
        <p className="text-sm font-semibold text-emerald-600">
          Chính xác! Đáp án là &ldquo;{current.answer}&rdquo; (+100 điểm).
        </p>
      )}
      {status === 'wrong' && (
        <p className="text-sm font-semibold text-danger">
          Chưa chính xác, hãy thử lại hoặc nhấn gợi ý chữ cái đầu: <strong>{current.answer.slice(0, 2)}...</strong>
        </p>
      )}
    </div>
  );
}

/* Engine 4: Open the Box / Lucky Number / Treasure Hunt / Bingo */
function BoxEngine({ items }: { items: GameContentItem[] }) {
  const [opened, setOpened] = useState<number[]>([]);
  const [activeBox, setActiveBox] = useState<number | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState(false);

  function openBox(i: number) {
    if (!opened.includes(i)) setOpened((prev) => [...prev, i]);
    setActiveBox(i);
    setRevealedAnswer(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">
          Nhấn vào một hộp bí mật để mở câu hỏi cho học sinh trên màn hình lớp học.
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setOpened([]);
            setActiveBox(null);
            setRevealedAnswer(false);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Đóng tất cả hộp
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        {items.map((_, i) => {
          const isOpened = opened.includes(i);
          const isActive = activeBox === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => openBox(i)}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 p-5 transition ${
                isActive
                  ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-md dark:bg-amber-950/40 dark:text-amber-300'
                  : isOpened
                  ? 'border-emerald-300 bg-emerald-50/50 text-emerald-700 opacity-75 dark:bg-emerald-950/20'
                  : 'border-primary/30 bg-gradient-to-br from-indigo-500 to-primary text-white shadow hover:scale-[1.03]'
              }`}
            >
              <Gift className="mb-1.5 h-7 w-7" />
              <span className="text-lg font-extrabold">Hộp #{i + 1}</span>
              <span className="text-[11px] opacity-90">{isOpened ? 'Đã mở' : 'Mở ngay'}</span>
            </button>
          );
        })}
      </div>

      {activeBox !== null && items[activeBox] && (
        <div className="rounded-2xl border-2 border-amber-400/50 bg-amber-50/50 p-5 text-center dark:bg-amber-950/20">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Layers className="h-3.5 w-3.5" /> Câu hỏi trong Hộp #{activeBox + 1}
          </div>
          <p className="font-student text-xl font-bold text-ink">{items[activeBox].prompt}</p>
          <div className="mt-4">
            {revealedAnswer ? (
              <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                Đáp án: {items[activeBox].answer}
              </p>
            ) : (
              <Button size="sm" variant="accent" onClick={() => setRevealedAnswer(true)}>
                <Users className="h-4 w-4" />
                Hiện đáp án
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
