'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AI_25_TOOLS } from '@/modules/ai/tools-registry';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Select, Tabs } from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Layers,
  Plus,
  RotateCw,
  Sparkles,
} from 'lucide-react';

interface AiHistoryRow {
  id: string;
  toolSlug: string;
  provider: string;
  model: string;
  outputText: string;
  creditsCharged: number;
  createdAt: string;
}

interface FlashcardDeckView {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  cards: Array<{ id: string; front: string; back: string; hint: string | null }>;
}

interface WorksheetView {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  timeLimitMin: number;
  questions: Array<{
    id: string;
    type: string;
    prompt: string;
    points: number;
    options?: string[];
  }>;
}

export function AiHubClient({
  isLoggedIn,
  geminiConfigured,
  initialCredits,
  initialHistory,
  initialDecks,
  initialWorksheets,
}: {
  isLoggedIn: boolean;
  geminiConfigured: boolean;
  initialCredits: number;
  initialHistory: AiHistoryRow[];
  initialDecks: FlashcardDeckView[];
  initialWorksheets: WorksheetView[];
}) {
  const { toast } = useApp();
  const [mainTab, setMainTab] = useState('ai-tools');
  const [credits, setCredits] = useState(initialCredits);

  // 25 AI Tools state
  const [selectedSlug, setSelectedSlug] = useState('lesson-plan');
  const [subject, setSubject] = useState('Toán học');
  const [gradeLevel, setGradeLevel] = useState('Lớp 7');
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [currentOutput, setCurrentOutput] = useState('');
  const [history, setHistory] = useState(initialHistory);

  // Flashcards state
  const [decks, setDecks] = useState(initialDecks);
  const [deckTitle, setDeckTitle] = useState('');
  const [cardsInput, setCardsInput] = useState(
    'Photosynthesis | Quang hợp | Quá trình cây xanh tạo chất hữu cơ\nEcosystem | Hệ sinh thái | Quần xã sinh vật + môi trường\nGravity | Trọng lực | Lực hút của Trái Đất'
  );
  const [savingDeck, setSavingDeck] = useState(false);
  const [studyDeckId, setStudyDeckId] = useState<string | null>(initialDecks[0]?.id ?? null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Interactive Worksheet state
  const [worksheets, setWorksheets] = useState(initialWorksheets);
  const [wsTitle, setWsTitle] = useState('Phiếu kiểm tra nhanh Toán 7 — Lũy thừa');
  const [wsSaving, setWsSaving] = useState(false);
  const [activeWsId, setActiveWsId] = useState<string | null>(initialWorksheets[0]?.id ?? null);
  const [wsAnswers, setWsAnswers] = useState<Record<string, string>>({});
  const [wsResult, setWsResult] = useState<{ autoScore: number; maxScore: number } | null>(null);

  const selectedTool = AI_25_TOOLS.find((t) => t.slug === selectedSlug) || AI_25_TOOLS[0];

  const runAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({ title: 'Cần đăng nhập', description: 'Vui lòng đăng nhập để dùng 25 công cụ AI.', variant: 'warning' });
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/v1/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolSlug: selectedTool.slug, prompt, subject, gradeLevel }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tạo nội dung AI', description: json.error?.message, variant: 'error' });
        return;
      }
      setCurrentOutput(json.data.generation.outputText);
      setCredits(json.data.remainingCredits);
      setHistory((prev) => [
        {
          id: json.data.generation.id,
          toolSlug: json.data.generation.toolSlug,
          provider: json.data.generation.provider,
          model: json.data.generation.model,
          outputText: json.data.generation.outputText,
          creditsCharged: json.data.generation.creditsCharged,
          createdAt: new Date().toLocaleString('vi-VN'),
        },
        ...prev,
      ]);
      toast({
        title: `Hoàn tất ${selectedTool.name}!`,
        description: `Đã trừ ${selectedTool.creditCost} AI Credit · Còn lại ${json.data.remainingCredits}.`,
        variant: 'success',
      });
    } finally {
      setGenerating(false);
    }
  };

  const downloadWord = (text: string, name: string) => {
    const html = `<html><head><meta charset="utf-8"><style>body{font-family:"Times New Roman",serif;font-size:13pt;white-space:pre-wrap;line-height:1.6}</style></head><body>${text.replace(/</g, '&lt;')}</body></html>`;
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createDeck = async () => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để lưu bộ Flashcard', variant: 'warning' });
      return;
    }
    const cards = cardsInput
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts[0] && parts[1])
      .map((parts) => ({ front: parts[0], back: parts[1], hint: parts[2] || null }));

    if (!deckTitle.trim() || cards.length === 0) {
      toast({ title: 'Nhập tên bộ thẻ và ít nhất 1 dòng Mặt trước | Mặt sau', variant: 'warning' });
      return;
    }

    setSavingDeck(true);
    try {
      const res = await fetch('/api/v1/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: deckTitle, subject, gradeLevel, cards }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi lưu Flashcard', description: json.error?.message, variant: 'error' });
        return;
      }
      const created: FlashcardDeckView = {
        id: json.data.id,
        title: json.data.title,
        subject: json.data.subject,
        gradeLevel: json.data.gradeLevel,
        cards: json.data.cards,
      };
      setDecks((prev) => [created, ...prev]);
      setStudyDeckId(created.id);
      setCardIdx(0);
      setFlipped(false);
      setDeckTitle('');
      toast({ title: 'Đã lưu bộ Flashcard vào PostgreSQL!', variant: 'success' });
    } finally {
      setSavingDeck(false);
    }
  };

  const createSampleWorksheet = async () => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để tạo phiếu bài tập', variant: 'warning' });
      return;
    }
    setWsSaving(true);
    try {
      const res = await fetch('/api/v1/worksheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: wsTitle,
          subject,
          gradeLevel,
          timeLimitMin: 15,
          questions: [
            {
              id: 'q1',
              type: 'SINGLE_CHOICE',
              prompt: 'Giá trị của 2^3 là bao nhiêu?',
              points: 2,
              options: ['6', '8', '9', '12'],
              correctAnswer: '8',
            },
            {
              id: 'q2',
              type: 'TRUE_FALSE',
              prompt: 'Mọi số tự nhiên khác 0 mũ 0 đều bằng 1. Đúng hay Sai?',
              points: 2,
              options: ['Đúng', 'Sai'],
              correctAnswer: 'Đúng',
            },
            {
              id: 'q3',
              type: 'FILL_BLANK',
              prompt: 'Điền số thích hợp: 3^2 + 4^2 = ...',
              points: 3,
              correctAnswer: '25',
            },
          ],
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi tạo phiếu bài tập', description: json.error?.message, variant: 'error' });
        return;
      }
      const created: WorksheetView = {
        id: json.data.id,
        title: json.data.title,
        subject: json.data.subject,
        gradeLevel: json.data.gradeLevel,
        timeLimitMin: json.data.timeLimitMin,
        questions: json.data.questionsJson,
      };
      setWorksheets((prev) => [created, ...prev]);
      setActiveWsId(created.id);
      setWsAnswers({});
      setWsResult(null);
      toast({ title: 'Đã tạo phiếu bài tập tương tác!', variant: 'success' });
    } finally {
      setWsSaving(false);
    }
  };

  const submitWorksheet = async (wsId: string) => {
    const res = await fetch(`/api/v1/worksheets/${wsId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: wsAnswers }),
    });
    const json = await res.json();
    if (json.success) {
      setWsResult({
        autoScore: json.data.graded.autoScore,
        maxScore: json.data.graded.maxScore,
      });
      toast({
        title: `Nộp bài thành công: ${json.data.graded.autoScore}/${json.data.graded.maxScore} điểm`,
        variant: 'success',
      });
    } else {
      toast({ title: 'Lỗi nộp bài', description: json.error?.message, variant: 'error' });
    }
  };

  const activeDeck = decks.find((d) => d.id === studyDeckId) || decks[0];
  const activeWs = worksheets.find((w) => w.id === activeWsId) || worksheets[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">Giai đoạn 5 • 25 Công cụ AI Giáo viên</Badge>
            <Badge variant={geminiConfigured ? 'success' : 'accent'}>
              {geminiConfigured ? 'Gemini API LIVE' : 'Sandbox Adapter (chưa gắn GEMINI_API_KEY)'}
            </Badge>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Trung tâm AI Giáo dục, Flashcard & Bài tập Tương tác
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <Badge variant="primary" className="px-3 py-1.5 text-sm">
              <Sparkles className="h-4 w-4" /> Số dư: {formatNumber(credits)} AI Credit
            </Badge>
          ) : (
            <Link href="/login">
              <Button size="sm">Đăng nhập để dùng AI</Button>
            </Link>
          )}
        </div>
      </div>

      <Tabs
        activeKey={mainTab}
        onChange={setMainTab}
        items={[
          { key: 'ai-tools', label: '25 Công cụ AI Giáo viên' },
          { key: 'flashcards', label: `Flashcard Builder (${decks.length})` },
          { key: 'worksheets', label: `Interactive Worksheet (${worksheets.length})` },
        ]}
      />

      {mainTab === 'ai-tools' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: 25 AI Tools List */}
          <Card className="max-h-[580px] overflow-y-auto p-3 lg:col-span-4">
            <p className="mb-2 px-2 text-xs font-bold uppercase text-muted">Chọn 1 trong 25 công cụ AI</p>
            <div className="space-y-1">
              {AI_25_TOOLS.map((tool) => {
                const active = tool.slug === selectedSlug;
                return (
                  <button
                    key={tool.slug}
                    type="button"
                    onClick={() => setSelectedSlug(tool.slug)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-canvas text-ink hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-bold">
                        {tool.number}. {tool.name}
                      </p>
                      <p className={active ? 'text-indigo-100' : 'text-muted'}>{tool.labelVi}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold">
                      {tool.creditCost} CR
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Right: Generator + Output + History */}
          <div className="space-y-5 lg:col-span-8">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {selectedTool.number}. {selectedTool.name} — {selectedTool.labelVi}
                  </h2>
                  <p className="text-xs text-muted">Chi phí: {selectedTool.creditCost} AI Credit / lượt (trừ nguyên tử trong PostgreSQL)</p>
                </div>
                <Badge variant="secondary">Gemini Ready</Badge>
              </div>

              <form onSubmit={runAi} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Môn học" value={subject} onChange={(e) => setSubject(e.target.value)} />
                  <Select
                    label="Khối lớp"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    options={[
                      { value: 'Mầm non', label: 'Mầm non' },
                      { value: 'Tiểu học', label: 'Tiểu học (Lớp 1–5)' },
                      { value: 'Lớp 6', label: 'Lớp 6' },
                      { value: 'Lớp 7', label: 'Lớp 7' },
                      { value: 'Lớp 8', label: 'Lớp 8' },
                      { value: 'Lớp 9', label: 'Lớp 9' },
                      { value: 'THPT', label: 'THPT (Lớp 10–12)' },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">Mô tả yêu cầu chi tiết</label>
                  <textarea
                    rows={4}
                    required
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={selectedTool.placeholder}
                    className="w-full rounded-xl border border-border bg-canvas p-3.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>

                <Button type="submit" loading={generating}>
                  <Sparkles className="h-4 w-4" /> Tạo nội dung ({selectedTool.creditCost} AI Credit)
                </Button>
              </form>
            </Card>

            {currentOutput && (
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">Kết quả AI</h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(currentOutput);
                        toast({ title: 'Đã sao chép kết quả', variant: 'info' });
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => downloadWord(currentOutput, `EduSpace_${selectedTool.slug}`)}
                    >
                      <Download className="h-3.5 w-3.5" /> Tải Word (.doc)
                    </Button>
                  </div>
                </div>
                <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-canvas p-4 text-sm text-ink">
                  {currentOutput}
                </pre>
              </Card>
            )}

            {history.length > 0 && (
              <Card>
                <h3 className="mb-3 font-display text-sm font-bold text-ink">Lịch sử tạo AI gần đây</h3>
                <div className="space-y-2">
                  {history.slice(0, 5).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setCurrentOutput(h.outputText)}
                      className="flex w-full items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2 text-left text-xs hover:border-primary"
                    >
                      <span className="font-semibold text-ink">{h.toolSlug} ({h.provider})</span>
                      <span className="text-muted">-{h.creditsCharged} CR · {h.createdAt}</span>
                    </button>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {mainTab === 'flashcards' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-ink">
              <Layers className="mr-1 inline h-4 w-4 text-primary" /> Tạo bộ Flashcard mới
            </h2>
            <Input label="Tên bộ thẻ" value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} placeholder="Từ vựng KHTN 6 — Sinh học" />
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Danh sách thẻ (Mỗi dòng: Mặt trước | Mặt sau | Gợi ý)
              </label>
              <textarea
                rows={6}
                value={cardsInput}
                onChange={(e) => setCardsInput(e.target.value)}
                className="w-full rounded-xl border border-border bg-canvas p-3 text-xs text-ink"
              />
            </div>
            <Button onClick={createDeck} loading={savingDeck} className="w-full">
              <Plus className="h-4 w-4" /> Lưu bộ Flashcard
            </Button>
          </Card>

          <Card className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-base font-bold text-ink">Chế độ học Lật thẻ (Flip Study)</h2>
            {!activeDeck || activeDeck.cards.length === 0 ? (
              <p className="text-sm text-muted">Hãy tạo bộ Flashcard đầu tiên ở bên trái để bắt đầu học!</p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="primary">{activeDeck.title}</Badge>
                  <span className="text-xs text-muted">
                    Thẻ {cardIdx + 1} / {activeDeck.cards.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-2xl border-2 border-primary/40 bg-canvas p-8 text-center shadow-soft transition hover:border-primary"
                >
                  <span className="mb-2 text-xs font-bold uppercase text-primary">
                    {flipped ? 'Mặt sau (Đáp án)' : 'Mặt trước (Nhấn để lật)'}
                  </span>
                  <p className="font-display text-2xl font-extrabold text-ink">
                    {flipped ? activeDeck.cards[cardIdx].back : activeDeck.cards[cardIdx].front}
                  </p>
                  {!flipped && activeDeck.cards[cardIdx].hint && (
                    <p className="mt-2 text-xs text-muted">Gợi ý: {activeDeck.cards[cardIdx].hint}</p>
                  )}
                </button>
                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={cardIdx === 0}
                    onClick={() => { setCardIdx((i) => i - 1); setFlipped(false); }}
                  >
                    ← Thẻ trước
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setFlipped((f) => !f)}>
                    <RotateCw className="h-4 w-4" /> Lật thẻ
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={cardIdx >= activeDeck.cards.length - 1}
                    onClick={() => { setCardIdx((i) => i + 1); setFlipped(false); }}
                  >
                    Thẻ sau →
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {mainTab === 'worksheets' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-ink">
              <ClipboardCheck className="mr-1 inline h-4 w-4 text-primary" /> Tạo Interactive Worksheet
            </h2>
            <p className="text-xs text-muted">
              Hỗ trợ chấm tự động cho Trắc nghiệm, Đúng/Sai, Điền chỗ trống và lưu kết quả vào PostgreSQL.
            </p>
            <Input label="Tên phiếu bài tập" value={wsTitle} onChange={(e) => setWsTitle(e.target.value)} />
            <Button onClick={createSampleWorksheet} loading={wsSaving} className="w-full">
              <Plus className="h-4 w-4" /> Tạo phiếu bài tập mẫu (3 câu hỏi tự chấm)
            </Button>
          </Card>

          <Card className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-base font-bold text-ink">Làm bài trực tuyến & Chấm tự động</h2>
            {!activeWs ? (
              <p className="text-sm text-muted">Nhấn nút bên trái để tạo phiếu bài tập tương tác đầu tiên.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="primary">{activeWs.title}</Badge>
                  <span className="text-xs text-muted">{activeWs.timeLimitMin} phút</span>
                </div>

                {activeWs.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl border border-border bg-canvas p-4 space-y-2">
                    <p className="text-sm font-bold text-ink">
                      Câu {idx + 1} ({q.points}đ): {q.prompt}
                    </p>
                    {q.options && q.options.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setWsAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                              wsAnswers[q.id] === opt
                                ? 'border-primary bg-primary text-white'
                                : 'border-border bg-surface text-ink hover:border-primary'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <Input
                        placeholder="Nhập câu trả lời..."
                        value={wsAnswers[q.id] || ''}
                        onChange={(e) => setWsAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}

                <Button onClick={() => submitWorksheet(activeWs.id)}>
                  <CheckCircle2 className="h-4 w-4" /> Nộp bài & Chấm điểm tự động
                </Button>

                {wsResult && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
                    Kết quả chấm tự động: {wsResult.autoScore} / {wsResult.maxScore} điểm!
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
