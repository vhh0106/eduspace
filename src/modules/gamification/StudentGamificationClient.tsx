'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  Coins,
  Flame,
  Gamepad2,
  GraduationCap,
  Loader2,
  Lock,
  Sparkles,
  Target,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';

interface GamificationProfile {
  xp: number;
  coins: number;
  streakDays: number;
  longestStreak: number;
  avatar: { emoji: string; color: string; frame: string };
  progress: { level: number; currentLevelXp: number; nextLevelXp: number; percent: number };
  badges: Array<{ code: string; title: string; emoji: string; description: string; earnedAt: string }>;
  quests: Array<{ code: string; title: string; xp: number; coins: number; done: boolean }>;
  avatarOptions: {
    emojis: string[];
    colors: string[];
    frames: Array<{ id: string; title: string; minLevel: number }>;
  };
}

const FRAME_STYLES: Record<string, string> = {
  basic: 'ring-2 ring-slate-300',
  silver: 'ring-4 ring-slate-400 shadow-md',
  gold: 'ring-4 ring-amber-400 shadow-lg',
  galaxy: 'ring-4 ring-violet-500 shadow-xl',
};

export function StudentGamificationClient({ fullName }: { fullName: string }) {
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState({ emoji: '🦊', color: '#4F46E5', frame: 'basic' });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/v1/gamification/me', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && json.data) {
          setProfile(json.data);
          setDraftAvatar(json.data.avatar);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleCheckin() {
    setCheckingIn(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/gamification/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'daily_checkin' }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setProfile(json.data);
        setNotice('Điểm danh thành công! Em đã giữ vững chuỗi ngày học và nhận thêm XP & Xu.');
      }
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleSaveAvatar() {
    setSavingAvatar(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/gamification/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_avatar', ...draftAvatar }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể lưu avatar.');
        return;
      }
      setProfile(json.data);
      setNotice('Đã cập nhật Avatar học tập của em!');
    } finally {
      setSavingAvatar(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center py-16 text-muted">
        <Loader2 className="mr-2 h-6 w-6 animate-spin text-primary" />
        Đang tải hành trình học tập của em...
      </div>
    );
  }

  const dailyDone = profile.quests.find((q) => q.code === 'daily-login')?.done;

  return (
    <div className="space-y-6">
      {/* Greeting & Avatar Hero */}
      <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-surface to-indigo-50 dark:border-amber-900/50 dark:from-amber-950/20 dark:to-indigo-950/20">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${FRAME_STYLES[profile.avatar.frame] || FRAME_STYLES.basic}`}
              style={{ backgroundColor: profile.avatar.color }}
            >
              {profile.avatar.emoji}
            </div>
            <div>
              <Badge variant="accent">Học tập tích cực & An toàn</Badge>
              <h2 className="mt-1 text-2xl font-extrabold text-ink">Chào {fullName}!</h2>
              <p className="text-xs text-muted">
                Mỗi bước nhỏ hôm nay đều giúp em tiến bộ hơn hôm qua. Không công khai điểm thấp hay xếp hạng gây áp lực.
              </p>
            </div>
          </div>

          <Button onClick={handleCheckin} loading={checkingIn} disabled={dailyDone} variant={dailyDone ? 'outline' : 'accent'}>
            <CheckCircle2 className="h-4 w-4" />
            {dailyDone ? 'Đã điểm danh hôm nay' : 'Điểm danh nhận +10 XP'}
          </Button>
        </div>
      </Card>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-sm font-semibold text-danger">
          {error}
        </div>
      )}

      {/* 3 Positive KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-accent">
            <Flame className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">Chuỗi ngày học</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-ink">{profile.streakDays} ngày</p>
          <p className="mt-1 text-xs text-muted">Kỷ lục cá nhân: {profile.longestStreak} ngày</p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">Cấp độ & XP</span>
          </div>
          <p className="text-3xl font-extrabold text-ink">
            Cấp {profile.progress.level} · {profile.xp} XP
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${profile.progress.percent}%` }} />
          </div>
          <p className="text-[11px] text-muted">
            Còn {Math.max(0, profile.progress.nextLevelXp - profile.xp)} XP để lên Cấp {profile.progress.level + 1}
          </p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-amber-600">
            <Coins className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">Xu học tập & Huy hiệu</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-ink">{profile.coins} xu</p>
          <p className="mt-1 text-xs text-muted">Đã sưu tầm {profile.badges.length} huy hiệu thành tích</p>
        </Card>
      </div>

      {/* Quests & Badges */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-ink">
            <Target className="h-5 w-5 text-primary" />
            Nhiệm vụ hằng ngày
          </h3>
          <ul className="space-y-2">
            {profile.quests.map((q) => (
              <li
                key={q.code}
                className={`flex items-center justify-between rounded-xl border p-3 text-sm ${
                  q.done ? 'border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20' : 'border-border bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className={`h-4 w-4 ${q.done ? 'text-emerald-600' : 'text-muted'}`} />
                  <span className={q.done ? 'font-bold text-emerald-800 line-through dark:text-emerald-300' : 'font-semibold text-ink'}>
                    {q.title}
                  </span>
                </div>
                <span className="text-xs font-bold text-amber-600">
                  +{q.xp} XP · +{q.coins} xu
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-ink">
            <Award className="h-5 w-5 text-amber-500" />
            Bộ sưu tập huy hiệu ({profile.badges.length})
          </h3>
          {profile.badges.length === 0 ? (
            <p className="text-xs text-muted">
              Hãy điểm danh, hoàn thành bài học hoặc nộp dự án STEAM để mở khóa huy hiệu đầu tiên!
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {profile.badges.map((b) => (
                <div key={b.code} className="flex items-start gap-2.5 rounded-xl border border-border bg-canvas p-3">
                  <span className="text-2xl">{b.emoji}</span>
                  <div>
                    <p className="text-xs font-extrabold text-ink">{b.title}</p>
                    <p className="text-[11px] text-muted">{b.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Avatar Customizer */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-ink">Tùy chỉnh Avatar học tập</h3>
          <Button size="sm" loading={savingAvatar} onClick={handleSaveAvatar}>
            Lưu Avatar
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-bold text-muted">Chọn nhân vật</p>
            <div className="flex flex-wrap gap-2">
              {profile.avatarOptions.emojis.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraftAvatar((prev) => ({ ...prev, emoji: em }))}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl ${
                    draftAvatar.emoji === em ? 'border-primary bg-primary/10' : 'border-border bg-canvas'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-muted">Màu nền</p>
            <div className="flex flex-wrap gap-2">
              {profile.avatarOptions.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  onClick={() => setDraftAvatar((prev) => ({ ...prev, color: c }))}
                  className={`h-9 w-9 rounded-full ${draftAvatar.color === c ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-muted">Khung cấp độ</p>
            <div className="flex flex-wrap gap-2">
              {profile.avatarOptions.frames.map((f) => {
                const locked = profile.progress.level < f.minLevel;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setDraftAvatar((prev) => ({ ...prev, frame: f.id }))}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      draftAvatar.frame === f.id
                        ? 'border-primary bg-primary text-white'
                        : locked
                        ? 'cursor-not-allowed border-border bg-canvas text-muted opacity-60'
                        : 'border-border bg-surface text-ink'
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3" />}
                    {f.title} (Lv.{f.minLevel})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Quick Explore Links */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Gamepad2 className="h-8 w-8 text-primary" />
            <div>
              <h3 className="text-base font-extrabold text-ink">Tiếp tục hành trình hôm nay</h3>
              <p className="text-xs text-muted">Chơi trò chơi PIN, học khóa LMS hoặc nộp sản phẩm STEAM để nhận XP!</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/games">
              <Button size="sm">Kho 40 Trò chơi</Button>
            </Link>
            <Link href="/steam">
              <Button variant="outline" size="sm">
                <Target className="h-4 w-4" /> Dự án STEAM
              </Button>
            </Link>
            <Link href="/courses">
              <Button variant="outline" size="sm">
                <GraduationCap className="h-4 w-4" /> Khóa học LMS
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
