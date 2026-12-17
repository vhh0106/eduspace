'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Flame,
  Gamepad2,
  Loader2,
  Radio,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';

interface LiveQuestion {
  index: number;
  prompt: string;
  options: string[];
}

interface LiveParticipant {
  id: string;
  displayName: string;
  score: number;
  correctCount: number;
  streak: number;
}

interface SessionPayload {
  pin: string;
  status: string;
  showLeaderboard: boolean;
  gameTitle: string;
  templateSlug: string;
  questions: LiveQuestion[];
  participants: LiveParticipant[];
  participantCount: number;
}

export function LivePlayClient({ pin }: { pin: string }) {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [me, setMe] = useState<LiveParticipant | null>(null);

  const [qIndex, setQIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    pointsEarned: number;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/games/sessions/${pin}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        setLoadError(json?.error?.message || 'Không tìm thấy phòng thi đấu.');
        return;
      }
      setSession(json.data);
      setLoadError(null);
    } catch {
      setLoadError('Không thể kết nối tới phòng thi đấu.');
    } finally {
      setLoading(false);
    }
  }, [pin]);

  useEffect(() => {
    fetchSession();
    const timer = setInterval(fetchSession, 4000);
    return () => clearInterval(timer);
  }, [fetchSession]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      setJoinError('Vui lòng nhập tên tối thiểu 2 ký tự.');
      return;
    }
    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetch(`/api/v1/games/sessions/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', displayName: displayName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setJoinError(json?.error?.message || 'Không thể tham gia phòng.');
        return;
      }
      setMe(json.data.participant);
      fetchSession();
    } catch {
      setJoinError('Lỗi kết nối máy chủ.');
    } finally {
      setJoining(false);
    }
  }

  async function handleAnswer(opt: string) {
    if (!me || submitting || lastFeedback) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/games/sessions/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'answer',
          participantId: me.id,
          questionIndex: qIndex,
          selectedAnswer: opt,
        }),
      });
      const json = await res.json();
      if (!res.ok) return;
      setMe(json.data.participant);
      setLastFeedback({
        isCorrect: json.data.isCorrect,
        correctAnswer: json.data.correctAnswer,
        pointsEarned: json.data.pointsEarned,
      });
      fetchSession();
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (!session) return;
    if (qIndex + 1 >= session.questions.length) {
      setFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setLastFeedback(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="flex items-center gap-3 text-muted">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span>Đang kết nối phòng PIN {pin}...</span>
        </div>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="font-student flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-md space-y-4 p-8 text-center">
          <XCircle className="mx-auto h-12 w-12 text-danger" />
          <h1 className="text-xl font-extrabold text-ink">Không tìm thấy phòng {pin}</h1>
          <p className="text-sm text-muted">{loadError}</p>
          <div className="flex justify-center gap-3">
            <Link href="/join">
              <Button>Nhập lại mã PIN</Button>
            </Link>
            <Link href="/games">
              <Button variant="outline">Kho 40 trò chơi</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const currentQ = session.questions[qIndex];

  return (
    <div className="font-student min-h-screen bg-gradient-to-b from-slate-50 to-indigo-50/50 px-4 py-8 dark:from-slate-950 dark:to-slate-900">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Live Room Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-ink sm:text-lg">{session.gameTitle}</h1>
              <div className="flex items-center gap-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                  <Radio className="h-3.5 w-3.5 animate-pulse" /> PIN: {session.pin}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {session.participantCount} người tham gia
                </span>
              </div>
            </div>
          </div>

          {me && (
            <div className="flex items-center gap-3">
              <Badge variant="primary">{me.displayName}</Badge>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                <Flame className="h-4 w-4" /> {me.streak}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-extrabold text-primary">
                <Trophy className="h-4 w-4" /> {me.score} điểm
              </span>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Play Column */}
          <div className="lg:col-span-2">
            {!me ? (
              <Card className="space-y-5 p-6 sm:p-8">
                <div className="space-y-1">
                  <h2 className="text-xl font-extrabold text-ink">Nhập tên để vào phòng chơi</h2>
                  <p className="text-sm text-muted">
                    Gồm {session.questions.length} câu hỏi. Trả lời đúng liên tiếp để nhận thêm điểm thưởng chuỗi (streak)!
                  </p>
                </div>
                <form onSubmit={handleJoin} className="space-y-4">
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Minh Anh - 5A"
                    className="w-full rounded-xl border-2 border-border bg-surface px-4 py-3 text-base font-semibold text-ink focus:border-primary focus:outline-none"
                  />
                  {joinError && <p className="text-sm font-medium text-danger">{joinError}</p>}
                  <Button type="submit" size="lg" loading={joining} className="w-full">
                    Bắt đầu chơi ngay!
                  </Button>
                </form>
              </Card>
            ) : finished ? (
              <Card className="space-y-5 p-8 text-center">
                <Trophy className="mx-auto h-14 w-14 text-amber-500" />
                <h2 className="text-2xl font-extrabold text-ink">Chúc mừng {me.displayName}!</h2>
                <p className="text-base text-muted">
                  Bạn đã hoàn thành toàn bộ {session.questions.length} câu hỏi với{' '}
                  <strong className="text-primary">{me.correctCount}</strong> câu đúng và tổng{' '}
                  <strong className="text-2xl text-primary">{me.score}</strong> điểm!
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Link href="/join">
                    <Button variant="outline">Vào phòng PIN khác</Button>
                  </Link>
                  <Link href="/games">
                    <Button>Khám phá 40 trò chơi</Button>
                  </Link>
                </div>
              </Card>
            ) : currentQ ? (
              <Card className="space-y-5 p-6">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
                  <span>
                    Câu hỏi {qIndex + 1} / {session.questions.length}
                  </span>
                  <span>Trả lời đúng: {me.correctCount}</span>
                </div>

                <div className="rounded-2xl bg-slate-50 p-5 text-center dark:bg-slate-900">
                  <p className="text-lg font-extrabold text-ink sm:text-xl">{currentQ.prompt}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {currentQ.options.map((opt) => {
                    const isRight =
                      lastFeedback &&
                      opt.trim().toLowerCase() === lastFeedback.correctAnswer.trim().toLowerCase();
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitting || lastFeedback !== null}
                        onClick={() => handleAnswer(opt)}
                        className={`rounded-2xl border-2 p-4 text-left text-base font-bold transition ${
                          lastFeedback
                            ? isRight
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-border bg-surface opacity-60'
                            : 'border-border bg-surface text-ink hover:border-primary hover:bg-primary/5'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {lastFeedback && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ${
                      lastFeedback.isCorrect
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {lastFeedback.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-5 w-5" />
                          Chính xác! +{lastFeedback.pointsEarned} điểm
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5" />
                          Chưa đúng! Đáp án là: {lastFeedback.correctAnswer}
                        </>
                      )}
                    </div>
                    <Button size="sm" onClick={handleNext}>
                      {qIndex + 1 >= session.questions.length ? 'Xem tổng kết' : 'Câu tiếp theo →'}
                    </Button>
                  </div>
                )}
              </Card>
            ) : null}
          </div>

          {/* Child-Safe Leaderboard Sidebar */}
          <Card className="h-fit space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-ink">
                <Trophy className="h-5 w-5 text-amber-500" />
                Bảng vinh danh
              </h3>
              <span className="text-xs text-muted">Tự động cập nhật</span>
            </div>

            {!session.showLeaderboard ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-muted dark:bg-slate-900">
                Giáo viên đã tắt bảng xếp hạng công khai để khuyến khích tiến bộ cá nhân và giảm áp lực cạnh tranh.
              </p>
            ) : session.participants.length === 0 ? (
              <p className="text-xs text-muted">Chưa có người chơi nào tham gia phòng này.</p>
            ) : (
              <ol className="space-y-2">
                {session.participants.map((p, idx) => (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                      me?.id === p.id
                        ? 'border-primary bg-primary/10 font-bold text-primary'
                        : 'border-border bg-surface text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {idx + 1}
                      </span>
                      <span className="truncate">{p.displayName}</span>
                    </div>
                    <span className="font-mono text-xs font-extrabold">{p.score}đ</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
