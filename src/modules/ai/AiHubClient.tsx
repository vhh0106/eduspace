'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Select, Tabs } from '@/components/ui/primitives';
import { MarkdownView, markdownToWordHtml } from '@/components/ui/MarkdownView';
import { formatNumber } from '@/lib/utils';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  Eye,
  FileSearch,
  FileText,
  FlaskConical,
  Gamepad2,
  Languages,
  Layers,
  MessageSquare,
  Palette,
  Plus,
  Printer,
  RotateCw,
  Shuffle,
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

interface FlagshipStudio {
  slug: string;
  title: string;
  subtitle: string;
  creditCost: number;
  icon: React.ComponentType<{ className?: string }>;
  placeholder: string;
  quickPrompts: string[];
}

const FLAGSHIP_STUDIOS: FlagshipStudio[] = [
  {
    slug: 'lesson-plan',
    title: 'Giáo án CV 5512 Pro',
    subtitle: 'Đủ 4 hoạt động, năng lực, phẩm chất & phiếu học tập',
    creditCost: 2,
    icon: BookOpen,
    placeholder: 'VD: Bài 12 — Định lý Pythagore (Toán 8), nhấn mạnh hoạt động thực hành nhóm',
    quickPrompts: [
      'Bài: Quang hợp ở thực vật (KHTN 7) — dạy học theo trạm',
      'Bài: Định lý Pythagore (Toán 8) — gắn tình huống thực tế',
      'Unit 4: My Neighbourhood (Tiếng Anh 6) — hoạt động cặp đôi',
    ],
  },
  {
    slug: 'exam',
    title: 'Đề kiểm tra CV 7991',
    subtitle: 'Sinh ma trận, đề trắc nghiệm chuẩn trộn mã đề & đáp án',
    creditCost: 2,
    icon: ClipboardCheck,
    placeholder: 'VD: Kiểm tra giữa kỳ I môn Toán 7 — Chương Số hữu tỉ & Số thực',
    quickPrompts: [
      'Kiểm tra 15 phút Khoa học tự nhiên 6 — Tế bào',
      'Đề giữa kỳ I Toán 7 — Số hữu tỉ & Đường thẳng song song',
      'Đề ôn tập Tiếng Anh 5 — Global Success Học kỳ I',
    ],
  },
  {
    slug: 'worksheet',
    title: 'Phiếu bài tập Phân hóa',
    subtitle: 'Tự động chia 3 mức độ: Cơ bản — Chuẩn — Nâng cao',
    creditCost: 1,
    icon: FileText,
    placeholder: 'VD: Phiếu luyện tập Phép nhân phân số lớp 5 gồm 3 mức độ năng lực',
    quickPrompts: [
      'Phiếu bài tập phân hóa Phân số lớp 5',
      'Phiếu luyện tập Phương trình bậc nhất lớp 8',
      'Phiếu bài tập Đọc hiểu văn bản nghị luận Ngữ văn 9',
    ],
  },
  {
    slug: 'feedback',
    title: 'Nhận xét TT22 & Rubric',
    subtitle: 'Lời nhận xét học bạ nhân văn, phụ huynh & bảng Rubric',
    creditCost: 1,
    icon: CheckCircle2,
    placeholder: 'VD: Viết 5 mẫu nhận xét cho học sinh chăm chỉ, mạnh tư duy hình học, cần rèn tính cẩn thận',
    quickPrompts: [
      '5 mẫu nhận xét học bạ mức Tốt/Khá/Đạt môn Toán THCS',
      'Rubric 4 mức chấm thuyết trình dự án STEAM nhóm',
      'Tin nhắn gửi phụ huynh báo lịch họp cuối kỳ & khen ngợi con',
    ],
  },
  {
    slug: 'presentation',
    title: 'Slide & Sơ đồ Tư duy',
    subtitle: 'Dàn ý từng slide, gợi ý hình ảnh & nhánh sơ đồ tư duy',
    creditCost: 2,
    icon: Palette,
    placeholder: 'VD: Bài giảng 8 slide về Hệ Mặt Trời cho lớp 6 kèm câu hỏi khởi động',
    quickPrompts: [
      'Bài giảng 8 slide về Vòng tuần hoàn nước (Lớp 4)',
      'Sơ đồ tư duy ôn tập Chương Hàm số bậc nhất (Toán 8)',
      '10 slide chuyên đề An toàn trên không gian mạng cho học sinh',
    ],
  },
  {
    slug: 'reading',
    title: 'Studio Tiếng Anh A1–C1',
    subtitle: 'Đọc hiểu, từ vựng phiên âm IPA, ngữ pháp & dịch học thuật',
    creditCost: 1,
    icon: Languages,
    placeholder: 'VD: Tạo bài đọc hiểu trình độ A2 chủ đề Green Living (150 từ) + 5 câu hỏi + 8 từ vựng IPA',
    quickPrompts: [
      'Bài đọc hiểu A2 chủ đề School Clubs + 5 câu hỏi trắc nghiệm',
      '15 từ vựng chủ đề Science & Inventions kèm IPA & câu ví dụ',
      '10 câu bài tập thì Hiện tại hoàn thành lớp 7 có giải thích',
    ],
  },
  {
    slug: 'steam',
    title: 'Thiết kế Dự án STEAM',
    subtitle: 'Đầy đủ 8 bước EDP, vật liệu tái chế, an toàn & Rubric',
    creditCost: 2,
    icon: FlaskConical,
    placeholder: 'VD: Dự án STEAM chế tạo máy lọc nước mini từ chai nhựa cho lớp 6 (90 phút)',
    quickPrompts: [
      'Dự án STEAM làm cầu giấy chịu lực (Tiểu học, 60 phút)',
      'Dự án STEAM làm đèn học tái chế (THCS, 90 phút)',
      'Dự án STEAM hệ thống tưới cây cảm biến độ ẩm (THCS/THPT)',
    ],
  },
  {
    slug: 'chat',
    title: 'Trợ lý Sư phạm & Tóm tắt',
    subtitle: 'Tư vấn tình huống lớp học, tóm tắt công văn & ý tưởng dạy học',
    creditCost: 1,
    icon: MessageSquare,
    placeholder: 'VD: Gợi ý 3 hoạt động khởi động 5 phút giúp lớp 7 hào hứng vào tiết chiều thứ 6',
    quickPrompts: [
      '3 cách xử lý nhẹ nhàng khi học sinh mất tập trung trong giờ',
      'Tóm tắt ý chính công văn hướng dẫn kiểm tra định kỳ',
      'Ý tưởng tổ chức tiết sinh hoạt lớp cuối tuần gắn kết',
    ],
  },
];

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
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useApp();

  const [mainTab, setMainTab] = useState('ai-tools');
  const [credits, setCredits] = useState(initialCredits);

  // Flagship AI Studio state
  const [selectedSlug, setSelectedSlug] = useState('lesson-plan');
  const [subject, setSubject] = useState('Toán học');
  const [gradeLevel, setGradeLevel] = useState('Lớp 7');
  const [prompt, setPrompt] = useState('');

  // Structured tool-specific parameters
  const [textbook, setTextbook] = useState('Kết nối tri thức');
  const [durationPeriods, setDurationPeriods] = useState('1 tiết (45 phút)');
  const [mcqCount, setMcqCount] = useState('10');
  const [essayCount, setEssayCount] = useState('2');
  const [feedbackTone, setFeedbackTone] = useState('Khích lệ & tích cực');
  const [englishLevel, setEnglishLevel] = useState('A2 (THCS)');

  const [generating, setGenerating] = useState(false);
  const [currentOutput, setCurrentOutput] = useState('');
  const [editingOutput, setEditingOutput] = useState(false);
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

  useEffect(() => {
    const qTab = searchParams.get('tab');
    const qTool = searchParams.get('tool');
    if (qTab && ['ai-tools', 'flashcards', 'worksheets'].includes(qTab)) {
      setMainTab(qTab);
    }
    if (qTool && FLAGSHIP_STUDIOS.some((s) => s.slug === qTool)) {
      setSelectedSlug(qTool);
      setMainTab('ai-tools');
    }
  }, [searchParams]);

  const selectedStudio = FLAGSHIP_STUDIOS.find((t) => t.slug === selectedSlug) || FLAGSHIP_STUDIOS[0];

  function buildStructuredPrompt(): string {
    const extras: string[] = [];
    if (selectedStudio.slug === 'lesson-plan') {
      extras.push(`Bộ sách: ${textbook}. Thời lượng: ${durationPeriods}. Trình bày chuẩn Công văn 5512.`);
    } else if (selectedStudio.slug === 'exam') {
      extras.push(
        `Số câu trắc nghiệm: ${mcqCount} câu (định dạng chuẩn để trộn đề: "Câu 1: ..." và đáp án đúng đánh dấu * ở đầu như "*A. ..."). Số câu tự luận: ${essayCount} câu. Kèm bảng ma trận 4 mức độ nhận thức CV 7991.`
      );
    } else if (selectedStudio.slug === 'feedback') {
      extras.push(`Giọng văn: ${feedbackTone}. Chuẩn Thông tư 22.`);
    } else if (selectedStudio.slug === 'reading') {
      extras.push(`Trình độ Tiếng Anh: ${englishLevel}.`);
    }
    return [prompt.trim(), ...extras].filter(Boolean).join('\n');
  }

  const runAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({ title: 'Cần đăng nhập', description: 'Vui lòng đăng nhập để sử dụng AI Studio.', variant: 'warning' });
      return;
    }
    setGenerating(true);
    setEditingOutput(false);
    try {
      const res = await fetch('/api/v1/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: selectedStudio.slug,
          prompt: buildStructuredPrompt(),
          subject,
          gradeLevel,
        }),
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
        title: `Hoàn tất ${selectedStudio.title}!`,
        description: `Đã trừ ${selectedStudio.creditCost} AI Credit · Còn lại ${json.data.remainingCredits}.`,
        variant: 'success',
      });
    } finally {
      setGenerating(false);
    }
  };

  const downloadWord = (text: string, name: string) => {
    const html = markdownToWordHtml(text, selectedStudio.title);
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Đã tải xuống file Word (.doc) chuẩn định dạng!', variant: 'success' });
  };

  const sendToExamShuffler = () => {
    if (!currentOutput.trim()) return;
    sessionStorage.setItem('eduspace_draft_exam', currentOutput);
    toast({ title: 'Đã chuyển đề sang Trình trộn nhiều mã đề!', variant: 'success' });
    router.push('/documents');
  };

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
          title: deckTitle || `Bộ thẻ ${subject} ${gradeLevel}`,
          subject,
          gradeLevel,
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
          subject,
          gradeLevel,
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
          questions: json.data.questionsJson,
        },
        ...prev,
      ]);
      setActiveWsId(json.data.id);
      setWsAnswers({});
      setWsResult(null);
      toast({ title: 'Đã tạo phiếu bài tập tương tác!', variant: 'success' });
    } finally {
      setWsSaving(false);
    }
  };

  const submitWorksheet = async (wsId: string) => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để nộp bài tự chấm', variant: 'warning' });
      return;
    }
    const res = await fetch(`/api/v1/worksheets/${wsId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: wsAnswers }),
    });
    const json = await res.json();
    if (!json.success) {
      toast({ title: 'Không thể nộp bài', description: json.error?.message, variant: 'error' });
      return;
    }
    setWsResult({ autoScore: json.data.autoScore, maxScore: json.data.maxScore });
    toast({ title: `Chấm tự động xong: ${json.data.autoScore}/${json.data.maxScore} điểm!`, variant: 'success' });
  };

  const studyDeck = decks.find((d) => d.id === studyDeckId) || decks[0] || null;
  const currentCard = studyDeck?.cards[cardIdx] || null;
  const activeWs = worksheets.find((w) => w.id === activeWsId) || worksheets[0] || null;

  return (
    <div className="space-y-6">
      {/* Clean Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-indigo-200/70 bg-gradient-to-r from-indigo-50 via-surface to-cyan-50/70 p-6 dark:border-indigo-900/50 dark:from-indigo-950/30 dark:to-cyan-950/20">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={geminiConfigured ? 'success' : 'accent'}>
              {geminiConfigured ? 'Gemini 2.5 Flash · LIVE' : 'Sandbox Adapter'}
            </Badge>
            <Badge variant="primary">8 AI Studio Chuyên sâu</Badge>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            AI Studio dành cho Giáo viên Việt Nam
          </h1>
          <p className="max-w-2xl text-sm text-muted">
            Tập trung vào 8 tác vụ soạn giảng giá trị nhất — định dạng đẹp chuẩn hành chính, xuất Word ngay hoặc đẩy thẳng sang Trộn đề & Trò chơi PIN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl border border-border bg-surface px-4 py-2.5 text-right shadow-sm">
            <p className="text-[11px] font-medium text-muted">AI Credit khả dụng</p>
            <p className="font-display text-xl font-extrabold text-primary">
              {isLoggedIn ? formatNumber(credits) : '—'}
            </p>
          </div>
          <Link href="/exam-studio">
            <Button size="sm">
              <ClipboardCheck className="h-4 w-4" />
              Studio Đề 7991 &amp; PowerPoint (.pptx)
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
        onChange={setMainTab}
        items={[
          { key: 'ai-tools', label: '8 AI Studio Chuyên sâu' },
          { key: 'flashcards', label: `Thẻ Flashcard (${decks.length})` },
          { key: 'worksheets', label: `Phiếu bài tập tự chấm (${worksheets.length})` },
        ]}
      />

      {mainTab === 'ai-tools' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: 8 Clean Focused Studios */}
          <div className="space-y-2 lg:col-span-4">
            {FLAGSHIP_STUDIOS.map((st) => {
              const Icon = st.icon;
              const active = st.slug === selectedStudio.slug;
              return (
                <button
                  key={st.slug}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(st.slug);
                    setPrompt('');
                  }}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
                      : 'border-border bg-surface hover:border-primary/40'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-primary text-white' : 'bg-canvas text-primary'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-ink">{st.title}</p>
                      <span className="shrink-0 rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-bold text-muted">
                        {st.creditCost} cr
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted">{st.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Structured Prompt Builder + Rich Markdown Output */}
          <div className="space-y-5 lg:col-span-8">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-ink">{selectedStudio.title}</h2>
                  <p className="text-xs text-muted">{selectedStudio.subtitle}</p>
                </div>
                <Badge variant="primary">{selectedStudio.creditCost} AI Credit / lượt</Badge>
              </div>

              <form onSubmit={runAi} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Môn học" value={subject} onChange={(e) => setSubject(e.target.value)} />
                  <Input label="Khối lớp" value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} />
                </div>

                {/* Contextual Structured Parameters per Studio */}
                {selectedStudio.slug === 'lesson-plan' && (
                  <div className="grid gap-3 rounded-2xl bg-canvas p-3.5 sm:grid-cols-2">
                    <Select
                      label="Bộ sách giáo khoa"
                      value={textbook}
                      onChange={(e) => setTextbook(e.target.value)}
                      options={[
                        { value: 'Kết nối tri thức', label: 'Kết nối tri thức với cuộc sống' },
                        { value: 'Chân trời sáng tạo', label: 'Chân trời sáng tạo' },
                        { value: 'Cánh diều', label: 'Cánh diều' },
                        { value: 'Global Success', label: 'Global Success (Tiếng Anh)' },
                      ]}
                    />
                    <Select
                      label="Thời lượng tiết dạy"
                      value={durationPeriods}
                      onChange={(e) => setDurationPeriods(e.target.value)}
                      options={[
                        { value: '1 tiết (45 phút)', label: '1 tiết (45 phút)' },
                        { value: '2 tiết (90 phút)', label: '2 tiết (90 phút)' },
                        { value: 'Chuyên đề 3 tiết', label: 'Chuyên đề 3 tiết' },
                      ]}
                    />
                  </div>
                )}

                {selectedStudio.slug === 'exam' && (
                  <div className="grid gap-3 rounded-2xl bg-canvas p-3.5 sm:grid-cols-2">
                    <Select
                      label="Số câu trắc nghiệm"
                      value={mcqCount}
                      onChange={(e) => setMcqCount(e.target.value)}
                      options={[
                        { value: '8', label: '8 câu (Kiểm tra 15 phút)' },
                        { value: '12', label: '12 câu (Giữa kỳ)' },
                        { value: '20', label: '20 câu (Cuối kỳ)' },
                      ]}
                    />
                    <Select
                      label="Số câu tự luận"
                      value={essayCount}
                      onChange={(e) => setEssayCount(e.target.value)}
                      options={[
                        { value: '0', label: '0 câu (100% Trắc nghiệm)' },
                        { value: '2', label: '2 câu tự luận' },
                        { value: '3', label: '3 câu tự luận' },
                      ]}
                    />
                  </div>
                )}

                {selectedStudio.slug === 'feedback' && (
                  <div className="rounded-2xl bg-canvas p-3.5">
                    <Select
                      label="Giọng văn & Đối tượng nhận"
                      value={feedbackTone}
                      onChange={(e) => setFeedbackTone(e.target.value)}
                      options={[
                        { value: 'Khích lệ & tích cực', label: 'Khích lệ & tích cực (Chuẩn học bạ TT22)' },
                        { value: 'Ấm áp gửi phụ huynh', label: 'Ấm áp, phối hợp gửi phụ huynh' },
                        { value: 'Chuyên môn chi tiết (Rubric)', label: 'Chuyên môn chi tiết (Bảng tiêu chí Rubric)' },
                      ]}
                    />
                  </div>
                )}

                {selectedStudio.slug === 'reading' && (
                  <div className="rounded-2xl bg-canvas p-3.5">
                    <Select
                      label="Trình độ Tiếng Anh (CEFR)"
                      value={englishLevel}
                      onChange={(e) => setEnglishLevel(e.target.value)}
                      options={[
                        { value: 'A1 (Tiểu học)', label: 'A1 — Tiểu học' },
                        { value: 'A2 (THCS)', label: 'A2 — THCS' },
                        { value: 'B1 (THPT)', label: 'B1 — THPT' },
                        { value: 'B2 / IELTS', label: 'B2 / Luyện thi nâng cao' },
                      ]}
                    />
                  </div>
                )}

                {/* Quick Example Chips */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted">Gợi ý nhanh (nhấn để điền):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedStudio.quickPrompts.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => setPrompt(qp)}
                        className="rounded-full border border-border bg-canvas px-3 py-1 text-[11px] font-medium text-ink transition hover:border-primary hover:text-primary"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">Yêu cầu chi tiết</label>
                  <textarea
                    rows={4}
                    required
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={selectedStudio.placeholder}
                    className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!isLoggedIn ? (
                    <Link href="/login">
                      <Button type="button" size="lg">
                        Đăng nhập để tạo nội dung AI
                      </Button>
                    </Link>
                  ) : (
                    <Button type="submit" size="lg" loading={generating}>
                      <Sparkles className="h-4 w-4" />
                      Tạo ngay với Gemini AI (-{selectedStudio.creditCost} Credit)
                    </Button>
                  )}
                  <Link href="/shop" className="text-xs font-semibold text-primary hover:underline">
                    Cần thêm AI Credit? Nạp ngay →
                  </Link>
                </div>
              </form>
            </Card>

            {/* Rich Rendered Result */}
            {currentOutput && (
              <Card className="space-y-4 border-2 border-primary/20">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <h3 className="font-display text-base font-extrabold text-ink">
                    Kết quả AI — {selectedStudio.title}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => setEditingOutput((v) => !v)}>
                      {editingOutput ? <Eye className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                      {editingOutput ? 'Xem đẹp' : 'Chỉnh sửa'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(currentOutput);
                        toast({ title: 'Đã sao chép toàn bộ nội dung!', variant: 'success' });
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" /> In PDF
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => downloadWord(currentOutput, `EduSpace_${selectedStudio.slug}`)}>
                      <Download className="h-3.5 w-3.5" /> Xuất Word (.doc)
                    </Button>
                  </div>
                </div>

                {editingOutput ? (
                  <textarea
                    rows={16}
                    value={currentOutput}
                    onChange={(e) => setCurrentOutput(e.target.value)}
                    className="w-full rounded-xl border border-border bg-canvas p-4 font-mono text-xs text-ink"
                  />
                ) : (
                  <div className="max-h-[540px] overflow-y-auto rounded-2xl bg-canvas p-5">
                    <MarkdownView content={currentOutput} />
                  </div>
                )}

                {/* Cross-module 1-Click Handoff */}
                {(selectedStudio.slug === 'exam' || selectedStudio.slug === 'worksheet') && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50/80 p-3.5 dark:bg-indigo-950/30">
                    <span className="text-xs font-semibold text-ink">
                      Bước tiếp theo — Biến đề vừa tạo thành nhiều mã đề hoặc trò chơi lớp học:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="primary" onClick={sendToExamShuffler}>
                        <Shuffle className="h-3.5 w-3.5" />
                        Chuyển sang Trộn mã đề
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                      <Link href="/games">
                        <Button size="sm" variant="outline">
                          <Gamepad2 className="h-3.5 w-3.5" />
                          Mở Kho Trò chơi PIN
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </Card>
            )}

            {history.length > 0 && (
              <Card className="space-y-3">
                <h3 className="font-display text-sm font-bold text-ink">Lịch sử tạo gần đây ({history.length})</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {history.slice(0, 6).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setCurrentOutput(h.outputText);
                        setEditingOutput(false);
                      }}
                      className="rounded-xl border border-border bg-canvas p-3 text-left transition hover:border-primary"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Badge variant="neutral">{h.toolSlug}</Badge>
                        <span className="text-[11px] text-muted">{h.createdAt}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs text-ink/90">{h.outputText}</p>
                    </button>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {mainTab === 'flashcards' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Layers className="h-5 w-5 text-primary" /> Tạo bộ Flashcard mới
            </h2>
            <Input label="Tên bộ thẻ" value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} placeholder="VD: Từ vựng Khoa học Tự nhiên 6" />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">
                Mỗi dòng 1 thẻ: <code>Mặt trước | Mặt sau | Gợi ý</code>
              </label>
              <textarea rows={6} value={cardsInput} onChange={(e) => setCardsInput(e.target.value)} className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink" />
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
                  <Badge variant={flipped ? 'success' : 'primary'}>{flipped ? 'Mặt sau (Đáp án)' : 'Mặt trước (Nhấn để lật)'}</Badge>
                  <p className="mt-4 font-display text-2xl font-extrabold text-ink">{flipped ? currentCard.back : currentCard.front}</p>
                  {!flipped && currentCard.hint && <p className="mt-2 text-xs text-muted">Gợi ý: {currentCard.hint}</p>}
                </button>
                <div className="flex items-center justify-between">
                  <Button size="sm" variant="outline" onClick={() => { setFlipped(false); setCardIdx((i) => (i - 1 + studyDeck!.cards.length) % studyDeck!.cards.length); }}>
                    ← Thẻ trước
                  </Button>
                  <span className="text-xs font-bold text-muted">{cardIdx + 1} / {studyDeck!.cards.length}</span>
                  <Button size="sm" onClick={() => { setFlipped(false); setCardIdx((i) => (i + 1) % studyDeck!.cards.length); }}>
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
            <h2 className="font-display text-lg font-bold text-ink">Tạo Phiếu bài tập Tương tác tự chấm</h2>
            <Input label="Tiêu đề phiếu bài tập" value={wsTitle} onChange={(e) => setWsTitle(e.target.value)} />
            <p className="text-xs text-muted">
              Hỗ trợ câu hỏi Trắc nghiệm, Đúng/Sai và Điền khuyết — học sinh làm bài trực tuyến và hệ thống chấm điểm tự động ngay lập tức.
            </p>
            <Button onClick={createSampleWorksheet} loading={wsSaving}>
              <Plus className="h-4 w-4" /> Tạo & Lưu phiếu bài tập mẫu
            </Button>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Làm thử & Tự chấm điểm</h2>
              {worksheets.length > 0 && (
                <select
                  aria-label="Chọn phiếu bài tập"
                  value={activeWs?.id || ''}
                  onChange={(e) => { setActiveWsId(e.target.value); setWsAnswers({}); setWsResult(null); }}
                  className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                >
                  {worksheets.map((w) => (
                    <option key={w.id} value={w.id}>{w.title}</option>
                  ))}
                </select>
              )}
            </div>

            {activeWs ? (
              <div className="space-y-4">
                {activeWs.questions.map((q, idx) => (
                  <div key={q.id} className="space-y-2 rounded-xl border border-border bg-canvas p-3.5 text-sm">
                    <p className="font-bold text-ink">Câu {idx + 1} ({q.points}đ): {q.prompt}</p>
                    {q.options && q.options.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setWsAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                              wsAnswers[q.id] === opt ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-ink'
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
                <Button onClick={() => submitWorksheet(activeWs.id)}>Nộp bài & Chấm tự động</Button>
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
