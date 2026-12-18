'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Flame,
  Gamepad2,
  Gift,
  Layers,
  Link2,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Type,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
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

interface SignatureMode {
  engine: PlayableEngine;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIGNATURE_MODES: SignatureMode[] = [
  {
    engine: 'quiz',
    slug: 'speed-quiz',
    title: 'Speed Quiz',
    subtitle: 'Trắc nghiệm đếm giờ + chuỗi combo',
    badge: 'Thi đấu tốc độ',
    icon: Zap,
  },
  {
    engine: 'matching',
    slug: 'matching-pairs',
    title: 'Ghép cặp Nhanh',
    subtitle: 'Nối câu hỏi & đáp án theo lượt',
    badge: 'Tư duy liên kết',
    icon: Link2,
  },
  {
    engine: 'word',
    slug: 'unscramble',
    title: 'Giải mã Từ khóa',
    subtitle: 'Sắp xếp chữ cái & gợi ý thông minh',
    badge: 'Từ vựng & Ngôn ngữ',
    icon: Type,
  },
  {
    engine: 'box',
    slug: 'open-the-box',
    title: 'Mở hộp Bí mật',
    subtitle: 'Trình chiếu hộp câu hỏi cho cả lớp',
    badge: 'Trình chiếu lớp học',
    icon: Gift,
  },
];

function playGameSfx(kind: 'correct' | 'wrong' | 'win' | 'click', muted: boolean) {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const trigger = (freq: number, startOffset: number, dur: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + dur);
    };

    if (kind === 'correct') {
      trigger(587.33, 0, 0.12);
      trigger(880, 0.1, 0.22);
    } else if (kind === 'wrong') {
      trigger(220, 0, 0.2, 'triangle');
      trigger(175, 0.14, 0.22, 'triangle');
    } else if (kind === 'win') {
      trigger(523.25, 0, 0.14);
      trigger(659.25, 0.12, 0.14);
      trigger(783.99, 0.24, 0.14);
      trigger(1046.5, 0.36, 0.32);
    } else {
      trigger(680, 0, 0.08);
    }
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // ignore Web Audio block
  }
}

function scrambleText(input: string): string {
  const chars = input.replace(/\s+/g, '').split('');
  if (chars.length <= 2) return input;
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
  const [selectedTemplate, setSelectedTemplate] = useState<GameTemplateItem>(
    GAMES_40_CATALOG.find((t) => t.slug === 'speed-quiz') || GAMES_40_CATALOG[0]
  );
  const [activeGameId, setActiveGameId] = useState<string>('default');
  const [soundMuted, setSoundMuted] = useState(false);

  // Collapsible 40-theme browser
  const [themesOpen, setThemesOpen] = useState(false);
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

  function selectSignatureMode(mode: SignatureMode) {
    const matched = GAMES_40_CATALOG.find((t) => t.slug === mode.slug);
    if (matched) setSelectedTemplate(matched);
    playGameSfx('click', soundMuted);
  }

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
      playGameSfx('win', soundMuted);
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
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Gamepad2 className="h-4 w-4" />
              Game Arena — 4 Chế độ Chơi Chính &amp; Thi đấu PIN 6 số
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Soạn 1 bộ câu hỏi — Chơi ngay 4 chế độ tương tác
            </h1>
            <p className="text-sm text-indigo-100 sm:text-base">
              Chuyển đổi tức thì giữa Speed Quiz đếm giờ, Ghép cặp, Giải mã Từ khóa &amp; Hộp bí mật — có hiệu ứng âm thanh và mở phòng PIN cho cả lớp thi đấu trực tuyến.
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
                Tạo bộ câu hỏi mới
              </Button>
            ) : (
              <Link href="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  Đăng nhập để tạo &amp; mở phòng PIN
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 4 Signature Playable Mode Selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SIGNATURE_MODES.map((mode) => {
          const Icon = mode.icon;
          const active = selectedTemplate.engine === mode.engine;
          return (
            <button
              key={mode.engine}
              type="button"
              onClick={() => selectSignatureMode(mode)}
              className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                active
                  ? 'border-primary bg-primary/5 shadow-sm ring-2 ring-primary/15'
                  : 'border-border bg-surface hover:border-primary/40 hover:bg-canvas'
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  active ? 'bg-primary text-white' : 'bg-indigo-50 text-primary dark:bg-indigo-950/60'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-ink">{mode.title}</p>
                <p className="mt-0.5 text-xs text-muted">{mode.subtitle}</p>
                <span className="mt-1.5 inline-block rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {mode.badge}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Playable Stage */}
      <Card className="overflow-hidden border-2 border-primary/20 p-0">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-slate-50/80 px-5 py-4 dark:bg-slate-900/60">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-extrabold text-ink">
                {selectedTemplate.nameVi}
              </h2>
              <Badge variant="primary">{selectedTemplate.category}</Badge>
            </div>
            <p className="text-xs text-muted">
              Bộ dữ liệu: <strong className="text-ink">{activeGameTitle}</strong> ({activeItems.length} mục)
            </p>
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
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSoundMuted((m) => !m)}
              aria-label={soundMuted ? 'Bật âm thanh trò chơi' : 'Tắt âm thanh trò chơi'}
            >
              {soundMuted ? <VolumeX className="h-4 w-4 text-muted" /> : <Volume2 className="h-4 w-4 text-primary" />}
              <span className="hidden sm:inline">{soundMuted ? 'Tắt tiếng' : 'Âm thanh'}</span>
            </Button>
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
            muted={soundMuted}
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
            <h2 className="font-display text-xl font-extrabold text-ink">
              Kho bộ câu hỏi đã lưu ({savedGames.length})
            </h2>
            <p className="text-sm text-muted">
              Các bộ câu hỏi của giáo viên được lưu trong cơ sở dữ liệu — sẵn sàng chơi ngay hoặc mở phòng PIN.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={showLeaderboard}
              onChange={(e) => setShowLeaderboard(e.target.checked)}
              className="h-4 w-4 rounded accent-primary"
            />
            Hiện bảng xếp hạng khi mở phòng PIN
          </label>
        </div>

        {savedGames.length === 0 ? (
          <Card className="py-8 text-center">
            <p className="text-sm text-muted">
              Chưa có bộ trò chơi tùy chỉnh nào. Nhấn <strong>&ldquo;Tạo bộ câu hỏi mới&rdquo;</strong> để bắt đầu!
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
                      Chơi ngay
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

      {/* Collapsible 40-Theme Template Browser */}
      <Card className="p-0 overflow-hidden">
        <button
          type="button"
          onClick={() => setThemesOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-canvas/70"
        >
          <div>
            <h2 className="font-display text-base font-extrabold text-ink">
              Thư viện 40 chủ đề &amp; biến thể mẫu ({GAMES_40_CATALOG.length} mẫu)
            </h2>
            <p className="text-xs text-muted">
              Mở rộng để tìm theo môn học hoặc chuyển đổi nhanh nhãn mẫu trò chơi.
            </p>
          </div>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-muted transition ${themesOpen ? 'rotate-180 text-primary' : ''}`}
          />
        </button>

        {themesOpen && (
          <div className="space-y-4 border-t border-border p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedCategory === cat
                        ? 'bg-primary text-white'
                        : 'border border-border bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    {cat === 'ALL' ? `Tất cả (${GAMES_40_CATALOG.length})` : cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm biến thể..."
                  className="w-full rounded-xl border border-border bg-canvas py-1.5 pl-9 pr-3 text-xs text-ink"
                />
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredCatalog.map((tpl) => {
                const isSelected = tpl.slug === selectedTemplate.slug;
                return (
                  <button
                    key={tpl.slug}
                    type="button"
                    onClick={() => {
                      setSelectedTemplate(tpl);
                      playGameSfx('click', soundMuted);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-canvas hover:border-primary/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">{tpl.nameVi}</p>
                      <p className="truncate text-[11px] text-muted">{tpl.nameEn}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {tpl.engine}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Create Game Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo bộ câu hỏi trò chơi mới"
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
            label="Chế độ chơi mặc định"
            value={newTemplateSlug}
            onChange={(e) => setNewTemplateSlug(e.target.value)}
            options={SIGNATURE_MODES.map((m) => ({
              value: m.slug,
              label: `${m.title} — ${m.subtitle}`,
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

/* ================= 4 ELEVATED PLAYABLE INTERACTIVE ENGINES ================= */

function PlayableEngineStage({
  template,
  items,
  muted,
}: {
  template: GameTemplateItem;
  items: GameContentItem[];
  muted: boolean;
}) {
  if (template.engine === 'matching') {
    return <MatchingEngine items={items} muted={muted} />;
  }
  if (template.engine === 'word') {
    return <WordEngine items={items} muted={muted} />;
  }
  if (template.engine === 'box') {
    return <BoxEngine items={items} muted={muted} />;
  }
  return <QuizEngine items={items} muted={muted} />;
}

/* Engine 1: Speed Quiz with optional 15s Timer + Speed Bonus + SFX */
function QuizEngine({ items, muted }: { items: GameContentItem[]; muted: boolean }) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [timedMode, setTimedMode] = useState(true);
  const [secLeft, setSecLeft] = useState(15);

  const current = items[idx];
  const options = useMemo(() => {
    if (!current) return [];
    if (current.options && current.options.length > 0) return current.options;
    const pool = items.map((i) => i.answer).filter((a) => a !== current.answer);
    return [current.answer, ...pool.slice(0, 3)];
  }, [current, items]);

  useEffect(() => {
    if (!timedMode || selected !== null || finished) return;
    const id = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          setSelected('__TIMEOUT__');
          setStreak(0);
          playGameSfx('wrong', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timedMode, selected, finished, muted]);

  function pick(opt: string) {
    if (selected !== null) return;
    setSelected(opt);
    const correct = opt.trim().toLowerCase() === current.answer.trim().toLowerCase();
    const { delta, nextStreak } = calculateGameScore(correct, streak);
    const speedBonus = correct && timedMode ? secLeft * 5 : 0;
    setScore((s) => s + delta + speedBonus);
    setStreak(nextStreak);
    if (correct) {
      setCorrectCount((c) => c + 1);
      playGameSfx('correct', muted);
    } else {
      playGameSfx('wrong', muted);
    }
  }

  function next() {
    if (idx + 1 >= items.length) {
      setFinished(true);
      playGameSfx('win', muted);
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
      setSecLeft(15);
    }
  }

  function reset() {
    setIdx(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setFinished(false);
    setSecLeft(15);
  }

  if (finished) {
    const pct = Math.round((correctCount / Math.max(1, items.length)) * 100);
    return (
      <div className="space-y-4 py-8 text-center">
        <Trophy className="mx-auto h-14 w-14 text-amber-500" />
        <h3 className="font-display text-2xl font-extrabold text-ink">Hoàn thành thử thách!</h3>
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <Badge variant="primary" className="px-4 py-1.5 text-sm">
            Tổng điểm: {score}
          </Badge>
          <Badge variant="success" className="px-4 py-1.5 text-sm">
            Đúng {correctCount}/{items.length} câu ({pct}%)
          </Badge>
        </div>
        <Button size="lg" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Chơi lại ngay
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <span className="font-bold text-ink">
            Câu {idx + 1} / {items.length}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={timedMode}
              onChange={(e) => {
                setTimedMode(e.target.checked);
                setSecLeft(15);
              }}
              className="accent-primary"
            />
            Đếm giờ 15s (+điểm tốc độ)
          </label>
        </div>
        <div className="flex items-center gap-4">
          {timedMode && (
            <span
              className={`inline-flex items-center gap-1 font-mono font-bold ${
                secLeft <= 5 ? 'text-danger' : 'text-secondary'
              }`}
            >
              <Clock className="h-4 w-4" /> {secLeft}s
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-bold text-amber-600">
            <Flame className="h-4 w-4" /> Chuỗi {streak}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-primary">
            <Trophy className="h-4 w-4" /> {score} điểm
          </span>
        </div>
      </div>

      {/* Progress / Timer bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`h-full transition-all duration-500 ${
            timedMode && secLeft <= 5 ? 'bg-danger' : 'bg-primary'
          }`}
          style={{
            width: timedMode ? `${(secLeft / 15) * 100}%` : `${((idx + 1) / items.length) * 100}%`,
          }}
        />
      </div>

      <div className="rounded-2xl bg-slate-50 p-6 text-center dark:bg-slate-900">
        <p className="font-student text-lg font-bold text-ink sm:text-2xl">{current.prompt}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((opt, optIdx) => {
          const isPicked = selected === opt;
          const isRight = opt.trim().toLowerCase() === current.answer.trim().toLowerCase();
          const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
          let style = 'border-border bg-surface hover:border-primary hover:bg-primary/5';
          if (selected !== null) {
            if (isRight) style = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
            else if (isPicked) style = 'border-danger bg-danger/10 text-danger';
            else style = 'border-border bg-surface opacity-55';
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(opt)}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left text-sm font-semibold transition ${style}`}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-canvas font-mono text-xs font-bold text-primary">
                  {letter}
                </span>
                <span>{opt}</span>
              </span>
              {selected !== null && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
              {selected !== null && isPicked && !isRight && <XCircle className="h-5 w-5 shrink-0 text-danger" />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">
            {selected === '__TIMEOUT__' ? `Hết giờ! Đáp án đúng: ${current.answer}` : ''}
          </span>
          <Button onClick={next}>
            {idx + 1 >= items.length ? 'Xem tổng kết' : 'Câu tiếp theo →'}
          </Button>
        </div>
      )}
    </div>
  );
}

/* Engine 2: Matching Pairs with SFX */
function MatchingEngine({ items, muted }: { items: GameContentItem[]; muted: boolean }) {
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
      const nextMatched = [...matchedIndices, answerIdx];
      setMatchedIndices(nextMatched);
      setSelectedPrompt(null);
      playGameSfx(nextMatched.length === items.length ? 'win' : 'correct', muted);
    } else {
      setWrongFlash(true);
      playGameSfx('wrong', muted);
      setTimeout(() => setWrongFlash(false), 450);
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
          Chọn câu hỏi bên trái, rồi ghép đáp án bên phải:{' '}
          <strong className="text-primary">
            {matchedIndices.length}/{items.length} cặp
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
        <div className="rounded-2xl bg-emerald-50 p-8 text-center dark:bg-emerald-950/30">
          <Trophy className="mx-auto mb-2 h-12 w-12 text-amber-500" />
          <p className="font-display text-xl font-extrabold text-ink">
            Xuất sắc! Hoàn thành {items.length} cặp sau {moves} lượt.
          </p>
          <Button className="mt-4" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> Chơi lại
          </Button>
        </div>
      ) : (
        <div className={`grid gap-4 md:grid-cols-2 ${wrongFlash ? 'animate-pulse' : ''}`}>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Câu hỏi / Khái niệm</p>
            {items.map((it, idx) => {
              const matched = matchedIndices.includes(idx);
              const active = selectedPrompt === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={matched}
                  onClick={() => {
                    setSelectedPrompt(idx);
                    playGameSfx('click', muted);
                  }}
                  className={`w-full rounded-xl border-2 p-3.5 text-left text-sm font-medium transition ${
                    matched
                      ? 'border-emerald-400 bg-emerald-50/70 text-emerald-700 line-through opacity-60 dark:bg-emerald-950/30'
                      : active
                      ? 'border-primary bg-primary/10 text-primary shadow-sm'
                      : 'border-border bg-surface text-ink hover:border-primary/50'
                  }`}
                >
                  {it.prompt}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Đáp án tương ứng</p>
            {shuffledAnswers.map((ans) => {
              const matched = matchedIndices.includes(ans.idx);
              return (
                <button
                  key={ans.idx}
                  type="button"
                  disabled={matched || selectedPrompt === null}
                  onClick={() => handleSelectAnswer(ans.idx)}
                  className={`w-full rounded-xl border-2 p-3.5 text-left text-sm font-semibold transition ${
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

/* Engine 3: Word Unscramble with Hint & SFX */
function WordEngine({ items, muted }: { items: GameContentItem[]; muted: boolean }) {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hintChars, setHintChars] = useState(0);
  const [score, setScore] = useState(0);

  const current = items[idx];
  const scrambled = useMemo(() => scrambleText(current?.answer || ''), [current]);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;
    if (guess.trim().toLowerCase() === current.answer.trim().toLowerCase()) {
      setStatus('correct');
      setScore((s) => s + Math.max(40, 100 - hintChars * 20));
      playGameSfx('correct', muted);
    } else {
      setStatus('wrong');
      playGameSfx('wrong', muted);
    }
  }

  function nextWord() {
    setIdx((i) => (i + 1) % items.length);
    setGuess('');
    setStatus('idle');
    setHintChars(0);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-muted">
          Từ khóa {idx + 1} / {items.length}
        </span>
        <span className="font-bold text-primary">Điểm: {score}</span>
      </div>

      <div className="rounded-2xl bg-slate-50 p-6 text-center dark:bg-slate-900">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Gợi ý câu hỏi</p>
        <p className="mt-1 font-student text-lg font-bold text-ink sm:text-xl">{current.prompt}</p>
        <div className="mt-4 inline-flex flex-wrap justify-center gap-1.5 rounded-xl bg-surface px-5 py-2.5 font-mono text-xl font-extrabold tracking-widest text-primary shadow-sm">
          {scrambled}
        </div>
        {hintChars > 0 && (
          <p className="mt-3 text-xs font-semibold text-amber-600">
            Gợi ý bắt đầu bằng: <span className="font-mono text-sm">{current.answer.slice(0, hintChars)}...</span>
          </p>
        )}
      </div>

      <form onSubmit={handleCheck} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={guess}
          onChange={(e) => {
            setGuess(e.target.value);
            if (status !== 'idle') setStatus('idle');
          }}
          placeholder="Nhập đáp án đúng..."
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink"
        />
        <Button type="submit">Kiểm tra</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setHintChars((h) => Math.min(current.answer.length - 1, h + 2))}
        >
          Gợi ý chữ
        </Button>
        <Button type="button" variant="secondary" onClick={nextWord}>
          Từ tiếp theo →
        </Button>
      </form>

      {status === 'correct' && (
        <p className="text-sm font-semibold text-emerald-600">
          Chính xác! Đáp án là &ldquo;{current.answer}&rdquo;.
        </p>
      )}
      {status === 'wrong' && (
        <p className="text-sm font-semibold text-danger">
          Chưa chính xác — thử lại hoặc nhấn &ldquo;Gợi ý chữ&rdquo; nhé!
        </p>
      )}
    </div>
  );
}

/* Engine 4: Open the Box with SFX & Projector Clarity */
function BoxEngine({ items, muted }: { items: GameContentItem[]; muted: boolean }) {
  const [opened, setOpened] = useState<number[]>([]);
  const [activeBox, setActiveBox] = useState<number | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState(false);

  function openBox(i: number) {
    if (!opened.includes(i)) setOpened((prev) => [...prev, i]);
    setActiveBox(i);
    setRevealedAnswer(false);
    playGameSfx('click', muted);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">
          Đã mở <strong className="text-primary">{opened.length}/{items.length}</strong> hộp câu hỏi trên màn hình lớp học.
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
        <div className="rounded-2xl border-2 border-amber-400/50 bg-amber-50/50 p-6 text-center dark:bg-amber-950/20">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Layers className="h-3.5 w-3.5" /> Câu hỏi trong Hộp #{activeBox + 1}
          </div>
          <p className="font-student text-xl font-bold text-ink sm:text-2xl">{items[activeBox].prompt}</p>
          <div className="mt-4">
            {revealedAnswer ? (
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                Đáp án: {items[activeBox].answer}
              </p>
            ) : (
              <Button
                size="sm"
                variant="accent"
                onClick={() => {
                  setRevealedAnswer(true);
                  playGameSfx('correct', muted);
                }}
              >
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
