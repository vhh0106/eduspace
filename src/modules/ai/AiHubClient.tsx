'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Tabs } from '@/components/ui/primitives';
import {
  ClipboardCheck,
  FileSearch,
  FileText,
  Layers,
  Plus,
  RotateCw,
} from 'lucide-react';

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
  initialDecks,
  initialWorksheets,
}: {
  isLoggedIn: boolean;
  initialDecks: FlashcardDeckView[];
  initialWorksheets: WorksheetView[];
}) {
  const { toast } = useApp();
  const searchParams = useSearchParams();
  const [mainTab, setMainTab] = useState<'flashcards' | 'worksheets'>('flashcards');

  // Flashcards State
  const [decks, setDecks] = useState<FlashcardDeckView[]>(initialDecks);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckSubject, setDeckSubject] = useState('Toán');
  const [deckGrade, setDeckGrade] = useState('Lớp 7');
  const [cardsInput, setCardsInput] = useState(
    'Photosynthesis | Quang hợp ở thực vật | Thực vật tạo chất hữu cơ từ ánh sáng\nĐịnh lý Pythagore | a² + b² = c² | Áp dụng cho tam giác vuông\nH2O | Nước | Phân tử gồm 2 Hydro và 1 Oxy'
  );
  const [savingDeck, setSavingDeck] = useState(false);
  const [studyDeckId, setStudyDeckId] = useState(initialDecks[0]?.id ?? '');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Interactive Worksheets State
  const [worksheets, setWorksheets] = useState<WorksheetView[]>(initialWorksheets);
  const [wsTitle, setWsTitle] = useState('Phiếu luyện tập 15 phút');
  const [wsSubject, setWsSubject] = useState('Toán');
  const [wsGrade, setWsGrade] = useState('Lớp 7');
  const [wsSaving, setWsSaving] = useState(false);
  const [activeWsId, setActiveWsId] = useState(initialWorksheets[0]?.id ?? '');
  const [wsAnswers, setWsAnswers] = useState<Record<string, string>>({});
  const [wsResult, setWsResult] = useState<{ autoScore: number; maxScore: number } | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'worksheets') setMainTab('worksheets');
    else if (tabParam === 'flashcards') setMainTab('flashcards');
  }, [searchParams]);

  const createDeck = async () => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để lưu bộ Flashcard', variant: 'warning' });
      return;
    }
    const cards = cardsInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [front, back, hint] = line.split('|').map((p) => p.trim());
        return { front: front || '', back: back || '', hint: hint || '' };
      })
      .filter((c) => c.front && c.back);

    if (cards.length === 0) {
      toast({ title: 'Vui lòng nhập ít nhất 1 thẻ theo dạng: Mặt trước | Mặt sau | Gợi ý', variant: 'error' });
      return;
    }

    setSavingDeck(true);
    try {
      const res = await fetch('/api/v1/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: deckTitle || `Bộ thẻ ${deckSubject} ${deckGrade}`,
          subject: deckSubject,
          gradeLevel: deckGrade,
          cards,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tạo bộ thẻ', description: json.error?.message, variant: 'error' });
        return;
      }
      setDecks((prev) => [json.data, ...prev]);
      setStudyDeckId(json.data.id);
      setCardIdx(0);
      setFlipped(false);
      setDeckTitle('');
      toast({ title: 'Đã lưu bộ Flashcard thành công!', variant: 'success' });
    } finally {
      setSavingDeck(false);
    }
  };

  const createSampleWorksheet = async () => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để tạo phiếu bài tập tương tác', variant: 'warning' });
      return;
    }
    setWsSaving(true);
    try {
      const res = await fetch('/api/v1/worksheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: wsTitle,
          subject: wsSubject,
          gradeLevel: wsGrade,
          timeLimitMin: 15,
          questions: [
            { id: 'q1', type: 'mcq', prompt: 'Giá trị của 2^4 bằng bao nhiêu?', options: ['8', '12', '16', '32'], answer: '16', points: 4 },
            { id: 'q2', type: 'true_false', prompt: 'Mọi số khác 0 mũ 0 đều bằng 1.', options: ['Đúng', 'Sai'], answer: 'Đúng', points: 3 },
            { id: 'q3', type: 'fill_blank', prompt: 'Kết quả của 3^2 + 4^2 = ...', answer: '25', points: 3 },
          ],
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tạo phiếu bài tập', description: json.error?.message, variant: 'error' });
        return;
      }
      setWorksheets((prev) => [
        {
          id: json.data.id,
          title: json.data.title,
          subject: json.data.subject,
          gradeLevel: json.data.gradeLevel,
          timeLimitMin: json.data.timeLimitMin,
          questions: json.data.questionsJson || [],
        },
        ...prev,
      ]);
      setActiveWsId(json.data.id);
      toast({ title: 'Đã tạo phiếu bài tập tương tác tự chấm!', variant: 'success' });
    } finally {
      setWsSaving(false);
    }
  };

  const submitWorksheet = async (wsId: string) => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để nộp bài và lưu điểm', variant: 'warning' });
      return;
    }
    const res = await fetch(`/api/v1/worksheets/${wsId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: wsAnswers }),
    });
    const json = await res.json();
    if (!json.success) {
      toast({ title: 'Lỗi chấm bài', description: json.error?.message, variant: 'error' });
      return;
    }
    setWsResult({ autoScore: json.data.autoScore, maxScore: json.data.maxScore });
    toast({ title: `Đã chấm tự động: ${json.data.autoScore}/${json.data.maxScore} điểm!`, variant: 'success' });
  };

  const studyDeck = decks.find((d) => d.id === studyDeckId) ?? decks[0];
  const currentCard = studyDeck?.cards[cardIdx];
  const activeWs = worksheets.find((w) => w.id === activeWsId) ?? worksheets[0];

  return (
    <div className="space-y-6">
      {/* Focused Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-border bg-gradient-to-br from-indigo-50/80 via-surface to-cyan-50/60 p-6 dark:from-indigo-950/30 dark:to-cyan-950/20">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">Học tập Tương tác</Badge>
            <Badge variant="success">Lưu trữ đám mây</Badge>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Thẻ Flashcard &amp; Phiếu bài tập Tự chấm
          </h1>
          <p className="max-w-2xl text-sm text-muted">
            Tạo bộ thẻ lật ghi nhớ từ vựng/công thức và phiếu bài tập trực tuyến chấm điểm tự động ngay cho học sinh.
            Để soạn đề CV 7991, giáo án 4 Thông tư hay xuất PowerPoint, hãy mở Studio Khảo thí chuyên sâu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/exam-studio">
            <Button size="sm">
              <ClipboardCheck className="h-4 w-4" />
              Mở Studio Đề 7991 &amp; PowerPoint
            </Button>
          </Link>
          <Link href="/tools">
            <Button variant="outline" size="sm">
              <FileSearch className="h-4 w-4" />
              AI Chat With PDF
            </Button>
          </Link>
        </div>
      </div>

      <Tabs
        activeKey={mainTab}
        onChange={(k) => setMainTab(k as 'flashcards' | 'worksheets')}
        items={[
          { key: 'flashcards', label: `Thẻ Flashcard (${decks.length})` },
          { key: 'worksheets', label: `Phiếu bài tập tự chấm (${worksheets.length})` },
        ]}
      />

      {mainTab === 'flashcards' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Layers className="h-5 w-5 text-primary" /> Tạo bộ Flashcard mới
            </h2>
            <Input
              label="Tên bộ thẻ"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              placeholder="VD: Từ vựng Khoa học Tự nhiên 6"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Môn học" value={deckSubject} onChange={(e) => setDeckSubject(e.target.value)} />
              <Input label="Khối lớp" value={deckGrade} onChange={(e) => setDeckGrade(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">
                Mỗi dòng 1 thẻ: <code>Mặt trước | Mặt sau | Gợi ý</code>
              </label>
              <textarea
                rows={6}
                value={cardsInput}
                onChange={(e) => setCardsInput(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink"
              />
            </div>
            <Button onClick={createDeck} loading={savingDeck}>
              <Plus className="h-4 w-4" /> Lưu bộ Flashcard
            </Button>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Học lật thẻ tương tác</h2>
              {decks.length > 0 && (
                <select
                  aria-label="Chọn bộ thẻ"
                  value={studyDeck?.id || ''}
                  onChange={(e) => {
                    setStudyDeckId(e.target.value);
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.cards.length} thẻ)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {currentCard ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-3xl border-2 border-primary/30 bg-gradient-to-br from-indigo-50 to-cyan-50 p-8 text-center shadow-sm transition hover:border-primary dark:from-indigo-950/40 dark:to-cyan-950/30"
                >
                  <Badge variant={flipped ? 'success' : 'primary'}>
                    {flipped ? 'Mặt sau (Đáp án)' : 'Mặt trước (Nhấn để lật)'}
                  </Badge>
                  <p className="mt-4 font-display text-2xl font-extrabold text-ink">
                    {flipped ? currentCard.back : currentCard.front}
                  </p>
                  {!flipped && currentCard.hint && <p className="mt-2 text-xs text-muted">Gợi ý: {currentCard.hint}</p>}
                </button>
                <div className="flex items-center justify-between">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFlipped(false);
                      setCardIdx((i) => (i - 1 + studyDeck!.cards.length) % studyDeck!.cards.length);
                    }}
                  >
                    ← Thẻ trước
                  </Button>
                  <span className="text-xs font-bold text-muted">
                    {cardIdx + 1} / {studyDeck!.cards.length}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setFlipped(false);
                      setCardIdx((i) => (i + 1) % studyDeck!.cards.length);
                    }}
                  >
                    <RotateCw className="h-3.5 w-3.5" /> Thẻ tiếp →
                  </Button>
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-muted">Tạo bộ thẻ đầu tiên ở cột bên trái để bắt đầu ôn tập!</p>
            )}
          </Card>
        </div>
      )}

      {mainTab === 'worksheets' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <FileText className="h-5 w-5 text-primary" /> Tạo Phiếu bài tập Tương tác tự chấm
            </h2>
            <Input label="Tiêu đề phiếu bài tập" value={wsTitle} onChange={(e) => setWsTitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Môn học" value={wsSubject} onChange={(e) => setWsSubject(e.target.value)} />
              <Input label="Khối lớp" value={wsGrade} onChange={(e) => setWsGrade(e.target.value)} />
            </div>
            <p className="text-xs text-muted">
              Hỗ trợ câu hỏi Trắc nghiệm, Đúng/Sai và Điền khuyết — học sinh làm bài trực tuyến và hệ thống chấm điểm tự
              động ngay lập tức.
            </p>
            <Button onClick={createSampleWorksheet} loading={wsSaving}>
              <Plus className="h-4 w-4" /> Tạo &amp; Lưu phiếu bài tập mẫu
            </Button>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Làm thử &amp; Tự chấm điểm</h2>
              {worksheets.length > 0 && (
                <select
                  aria-label="Chọn phiếu bài tập"
                  value={activeWs?.id || ''}
                  onChange={(e) => {
                    setActiveWsId(e.target.value);
                    setWsAnswers({});
                    setWsResult(null);
                  }}
                  className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                >
                  {worksheets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeWs ? (
              <div className="space-y-4">
                {activeWs.questions.map((q, idx) => (
                  <div key={q.id} className="space-y-2 rounded-xl border border-border bg-canvas p-3.5 text-sm">
                    <p className="font-bold text-ink">
                      Câu {idx + 1} ({q.points}đ): {q.prompt}
                    </p>
                    {q.options && q.options.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setWsAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                              wsAnswers[q.id] === opt
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-surface text-ink'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={wsAnswers[q.id] || ''}
                        onChange={(e) => setWsAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập đáp án..."
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                      />
                    )}
                  </div>
                ))}
                <Button onClick={() => submitWorksheet(activeWs.id)}>Nộp bài &amp; Chấm tự động</Button>
                {wsResult && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                    Kết quả: {wsResult.autoScore} / {wsResult.maxScore} điểm!
                  </div>
                )}
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-muted">Chưa có phiếu bài tập nào. Nhấn tạo ở cột bên trái!</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
