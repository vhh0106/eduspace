'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { SpinningWheel } from '@/components/ui/SpinningWheel';
import { formatNumber, formatVnd } from '@/lib/utils';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Gamepad2,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';

export interface LandingData {
  sections: Array<{
    id: string;
    key: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string | null;
    subtitleEn: string | null;
    isVisible: boolean;
    sortOrder: number;
  }>;
  resources: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    subject: string;
    gradeLevel: string;
    fileFormat: string;
    isFree: boolean;
    priceVnd: number;
    downloadCount: number;
  }>;
  games: Array<{
    id: string;
    slug: string;
    nameVi: string;
    description: string;
    category: string;
    playCount: number;
  }>;
  steam: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    gradeBand: string;
    difficulty: string;
    durationMin: number;
    pillars: string[];
  }>;
  products: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    priceVnd: number;
    salePriceVnd: number | null;
    soldCount: number;
  }>;
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    instructor: string;
    lessonsCount: number;
    priceVnd: number;
    enrolledCount: number;
  }>;
  testimonials: Array<{
    id: string;
    authorName: string;
    authorRole: string;
    schoolOrOrg: string;
    quoteVi: string;
    quoteEn: string;
    rating: number;
  }>;
  plans: Array<{
    id: string;
    tier: string;
    nameVi: string;
    nameEn: string;
    descriptionVi: string;
    priceMonthly: number;
    aiCreditsMonth: number;
    maxClassrooms: number;
    maxGames: number;
    storageLimitMb: number;
    isCustom: boolean;
    isHighlighted: boolean;
  }>;
  stats: {
    usersCount: number;
    resourcesCount: number;
    gamesCount: number;
    coursesCount: number;
    classroomsCount: number;
    steamCount: number;
  };
}

const FEATURED_STUDIOS = [
  {
    title: 'Studio Đề 7991 & AI Giáo viên',
    desc: 'Tạo đề 5 phần + 12 tiêu chí CV 7991, Giáo án 4 Thông tư (NLS, ATM, AI, GDQP), xuất PowerPoint (.pptx) & Excel nhận xét.',
    icon: Sparkles,
    href: '/exam-studio',
    metric: '5 Studio chuyên sâu',
  },
  {
    title: 'Trộn Đề & PDF Pro',
    desc: 'Nhận đề trực tiếp từ AI để trộn nhiều mã đề chuẩn A4, xuất Word + đáp án Excel, gộp/tách & đóng dấu PDF.',
    icon: FileSpreadsheet,
    href: '/documents',
    metric: 'Chuẩn in A4',
  },
  {
    title: 'Classroom Screen Pro',
    desc: '8 tiện ích trình chiếu lớp học sắc nét: vòng quay tên học sinh SVG, chia nhóm, đồng hồ Pomodoro, bảng trắng & đo độ ồn.',
    icon: Wrench,
    href: '/classroom-screen',
    metric: 'Tối ưu máy chiếu',
  },
  {
    title: 'Education Design Studio',
    desc: 'Kéo thả tạo Flashcard, Phiếu bài tập, Poster & Chứng nhận khổ A3/A4/16:9 xuất PNG/PDF sắc nét.',
    icon: Palette,
    href: '/design',
    metric: 'Kéo thả trực quan',
  },
];

const AI_WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Chọn chuẩn BGD&ĐT & 4 Thông tư mới nhất',
    desc: 'Hỗ trợ trọn vẹn CV 7991, CV 5512/2345, TT 02/2025 (NLS), CV 6206 (An toàn mạng), QĐ 2422 (Giáo dục AI) và TT 08/2024 (GDQP&AN).',
  },
  {
    step: '02',
    title: 'Gemini AI soạn chuyên sâu kèm kiểm định 12 tiêu chí',
    desc: 'Tự động tách 5 phần (Đề, Đáp án, HDC, Ma trận, Đặc tả), hiển thị công thức Toán KaTeX và nhận xét học bạ TT27/TT22 không trùng mẫu.',
  },
  {
    step: '03',
    title: 'Xuất Word · PowerPoint (.pptx) · Excel hoặc Trộn mã đề',
    desc: '1 click tải Word Cambria Math, file PowerPoint 16:9 thật, Excel nạp VNEDU/SMAS hoặc đẩy thẳng sang Trộn Đề Pro.',
  },
];

const ROLE_TABS = [
  {
    key: 'teacher',
    label: 'Giáo viên',
    headline: 'Giảm 70% thời gian giấy tờ — tập trung trọn vẹn vào giờ dạy',
    ctaLabel: 'Mở Studio Đề 7991 & Giáo án',
    ctaHref: '/exam-studio',
    points: [
      'Tạo đề 5 phần CV 7991 + 12 tiêu chí, giáo án 4 Thông tư & xuất Slide PowerPoint (.pptx) thật.',
      'Trình chiếu Classroom Screen toàn màn hình không quảng cáo, vòng quay hiện tên trực tiếp.',
      'Nhận xét học bạ TT27/TT22 xuất Excel VNEDU/SMAS và phân tích phổ điểm kèm kế hoạch phụ đạo.',
    ],
  },
  {
    key: 'student',
    label: 'Học sinh',
    headline: 'Học vui qua trò chơi tương tác và dự án STEAM thực hành',
    ctaLabel: 'Vào Game Arena ngay',
    ctaHref: '/games',
    points: [
      'Tham gia Speed Quiz, Ghép cặp, Giải mã từ khóa bằng mã PIN 6 số không cần cài app.',
      'Tích lũy XP, sao thưởng, chuỗi ngày học và huy hiệu khích lệ tiến bộ cá nhân.',
      'Thực hiện dự án STEAM 8 bước Engineering Design Process & lưu Portfolio sản phẩm.',
    ],
  },
  {
    key: 'parent',
    label: 'Phụ huynh',
    headline: 'Theo sát tiến độ học tập của con — đơn giản và bảo mật tuyệt đối',
    ctaLabel: 'Xem Cổng Phụ huynh',
    ctaHref: '/parent',
    points: [
      'Xem tỷ lệ chuyên cần, điểm trung bình có hệ số và nhận xét mới nhất của giáo viên.',
      'Cơ chế xác minh liên kết phía máy chủ đảm bảo chỉ xem được dữ liệu của đúng con em mình.',
      'Nhận thông báo lịch học và tiến bộ rõ ràng, dễ hiểu ngay trên điện thoại.',
    ],
  },
  {
    key: 'school',
    label: 'Trường học & Creator',
    headline: 'Vận hành chuyên nghiệp & chia sẻ học liệu bản quyền',
    ctaLabel: 'Khám phá Creator Hub',
    ctaHref: '/creator',
    points: [
      'Phân quyền 10 vai trò RBAC, tùy biến tên thương hiệu & màu sắc White-label.',
      'Giáo viên mở gian hàng Creator, kiểm duyệt bản quyền và nhận 80% doanh thu minh bạch.',
      'Hệ thống thanh toán VietQR tự động và bảo vệ dữ liệu chuẩn kiểm toán Audit Log.',
    ],
  },
];

const MINI_WHEEL_NAMES = ['Minh Anh', 'Gia Bảo', 'Thu Hà', 'Quang Huy', 'Ngọc Linh', 'Tuấn Kiệt'];

const MINI_QUIZ_ITEMS = [
  {
    q: 'Công văn nào quy định khung kế hoạch bài dạy (giáo án) 4 hoạt động ở cấp THCS/THPT?',
    options: ['Công văn 5512', 'Thông tư 22', 'Công văn 2345', 'Nghị định 81'],
    answer: 'Công văn 5512',
  },
  {
    q: 'Trong mô hình STEAM, chữ "E" đại diện cho lĩnh vực nào?',
    options: ['Engineering (Kỹ thuật)', 'Economics (Kinh tế)', 'English (Tiếng Anh)', 'Ecology (Sinh thái)'],
    answer: 'Engineering (Kỹ thuật)',
  },
  {
    q: 'Định luật Ohm biểu diễn mối quan hệ nào trong mạch điện?',
    options: ['I = U / R', 'P = U × R', 'R = U × I', 'I = U × R'],
    answer: 'I = U / R',
  },
];

const FAQS = [
  {
    q: 'Giáo viên không rành công nghệ có sử dụng được EduSpace không?',
    a: 'Hoàn toàn được. Mọi công cụ cốt lõi đều có sẵn mẫu gợi ý 1 chạm bằng tiếng Việt rõ ràng và xuất thẳng file Word/PDF quen thuộc.',
  },
  {
    q: 'Tôi có thể trải nghiệm miễn phí trước khi nâng cấp không?',
    a: 'Có. Tài khoản Miễn phí tặng sẵn 20 AI Credit/tháng, Classroom Screen Pro không giới hạn, Game Arena và các công cụ trộn đề — không cần thẻ tín dụng.',
  },
  {
    q: 'Giáo viên có thể đăng bán học liệu tự biên soạn trên EduSpace không?',
    a: 'Có. Bạn có thể đăng ký làm Content Creator, tải học liệu số qua quy trình kiểm duyệt bản quyền và nhận 80% doanh thu minh bạch.',
  },
  {
    q: 'Dữ liệu lớp học và học sinh được bảo mật như thế nào?',
    a: 'Mọi API đều kiểm tra phân quyền 10 vai trò ở máy chủ. Phụ huynh chỉ xem được dữ liệu của học sinh đã xác minh liên kết.',
  },
];

/* ================= INTERACTIVE HOMEPAGE MINI-PLAYGROUND ================= */
function InteractiveMiniPlayground() {
  const [mode, setMode] = useState<'wheel' | 'quiz'>('wheel');

  // Mini Wheel state
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState('');

  // Mini Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const spinMiniWheel = () => {
    if (spinning) return;
    setSpinning(true);
    const chosen = Math.floor(Math.random() * MINI_WHEEL_NAMES.length);
    const slice = 360 / MINI_WHEEL_NAMES.length;
    const center = chosen * slice + slice / 2;
    const targetMod = (360 - center) % 360;
    const curMod = angle % 360;
    const nextAngle = angle + 1080 + ((targetMod - curMod + 360) % 360);
    setAngle(nextAngle);
    setTimeout(() => {
      setWinner(MINI_WHEEL_NAMES[chosen]);
      setSpinning(false);
    }, 2000);
  };

  const currentQ = MINI_QUIZ_ITEMS[qIdx];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="surface-elevated overflow-hidden rounded-3xl border border-border/80">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 bg-canvas/70 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Trải nghiệm trực tiếp • Không cần đăng nhập
            </p>
            <h2 className="mt-0.5 font-display text-lg font-extrabold text-ink sm:text-xl">
              Chạm thử ngay công cụ lớp học đang hoạt động
            </h2>
          </div>
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setMode('wheel')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                mode === 'wheel' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Vòng quay gọi tên
            </button>
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                mode === 'quiz' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Speed Quiz nhanh
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {mode === 'wheel' ? (
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="flex flex-col items-center md:col-span-5">
                <SpinningWheel
                  items={MINI_WHEEL_NAMES}
                  angle={angle}
                  spinning={spinning}
                  durationMs={2000}
                  sizePx={256}
                  centerLabel={spinning ? '...' : 'QUAY'}
                  onCenterClick={spinMiniWheel}
                />
              </div>
              <div className="space-y-4 md:col-span-7">
                <div className="rounded-2xl border border-border bg-canvas p-5">
                  <p className="text-xs font-semibold text-muted">Kết quả vòng quay</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-ink">
                    {winner ? `🎉 ${winner}` : 'Nhấn "Quay thử ngay" để gọi tên ngẫu nhiên'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={spinMiniWheel} loading={spinning}>
                    <Sparkles className="h-4 w-4" /> Quay thử ngay
                  </Button>
                  <Link href="/classroom-screen">
                    <Button variant="outline">
                      Mở toàn bộ 8 tiện ích Lớp học <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs font-semibold text-muted">
                <span>
                  Câu hỏi {qIdx + 1} / {MINI_QUIZ_ITEMS.length}
                </span>
                <span className="font-bold text-primary">Điểm: {score}</span>
              </div>
              <p className="font-display text-lg font-bold text-ink sm:text-xl">{currentQ.q}</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt) => {
                  const isRight = opt === currentQ.answer;
                  const isPicked = picked === opt;
                  let style = 'border-border bg-canvas hover:border-primary/60 hover:bg-surface';
                  if (picked) {
                    if (isRight) style = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                    else if (isPicked) style = 'border-danger bg-danger/10 text-danger';
                    else style = 'border-border bg-canvas opacity-50';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(picked)}
                      onClick={() => {
                        setPicked(opt);
                        if (isRight) setScore((s) => s + 100);
                      }}
                      className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${style}`}
                    >
                      <span>{opt}</span>
                      {picked && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                      {picked && isPicked && !isRight && <XCircle className="h-4 w-4 shrink-0 text-danger" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex gap-2">
                  {picked && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setPicked(null);
                        setQIdx((i) => (i + 1) % MINI_QUIZ_ITEMS.length);
                      }}
                    >
                      Câu tiếp theo →
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setQIdx(0);
                      setPicked(null);
                      setScore(0);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Chơi lại
                  </Button>
                </div>
                <Link href="/games" className="text-xs font-bold text-primary hover:underline">
                  Mở Game Arena &amp; Phòng PIN 6 số →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function LandingClient({ data }: { data: LandingData }) {
  const { locale, t, toast } = useApp();
  const [activeRole, setActiveRole] = useState(ROLE_TABS[0].key);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const visibleSections = data.sections.filter((s) => s.isVisible);
  const secTitle = (s: LandingData['sections'][number]) => (locale === 'en' ? s.titleEn : s.titleVi);
  const secSub = (s: LandingData['sections'][number]) => (locale === 'en' ? s.subtitleEn : s.subtitleVi);

  const selectedRoleTab = ROLE_TABS.find((r) => r.key === activeRole) || ROLE_TABS[0];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await fetch('/api/v1/public/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail, locale }),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: 'Đăng ký thành công!', description: json.data.message, variant: 'success' });
        setNewsletterEmail('');
      } else {
        toast({ title: 'Không thể đăng ký', description: json.error?.message, variant: 'error' });
      }
    } catch {
      toast({ title: 'Lỗi kết nối', description: 'Vui lòng thử lại sau.', variant: 'error' });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <main id="main-content">
      {visibleSections.map((sec) => {
        switch (sec.key) {
          case 'hero':
            return (
              <section key={sec.id} className="hero-sunlit relative overflow-hidden border-b border-border/70 py-14 sm:py-20">
                <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
                  <div className="animate-fade-up space-y-6 lg:col-span-6">
                    <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                      <span className="h-px w-8 bg-primary/60" />
                      <span>Hệ sinh thái giáo dục số • vhhedu.tech</span>
                    </div>
                    <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-[-0.03em] text-ink sm:text-5xl">
                      {secTitle(sec)}
                    </h1>
                    <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                      {secSub(sec)}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link href="/shop">
                        <Button size="lg">
                          Cửa hàng Tài khoản AI &amp; MMO <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href="/exam-studio">
                        <Button variant="outline" size="lg">
                          Dùng miễn phí Studio Đề 7991
                        </Button>
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-emerald-600" /> Toàn bộ công cụ giáo dục Miễn phí 100%
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-emerald-600" /> Tài khoản AI giao tự động 24/7 VietQR
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-emerald-600" /> Giá sỉ MMO · Bảo hành rõ ràng
                      </span>
                    </div>
                  </div>

                  {/* Bespoke Editorial Artwork */}
                  <div className="animate-fade-up lg:col-span-6">
                    <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-[#F6F1E7] shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]">
                      <Image
                        src="/images/hero-eduspace.webp"
                        alt="Không gian giảng dạy số EduSpace với giáo án, flashcard, vòng quay lớp học và mô hình STEAM"
                        width={1152}
                        height={864}
                        priority
                        className="h-auto w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </section>
            );

          case 'smart_search':
            return <InteractiveMiniPlayground key={sec.id} />;

          case 'featured_tools':
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">4 Studio cốt lõi</p>
                    <h2 className="mt-1.5 font-display text-2xl font-extrabold text-ink sm:text-3xl">
                      {secTitle(sec)}
                    </h2>
                    {secSub(sec) && <p className="mt-2 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <Link
                    href="/tools"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    Khám phá Virtual Lab &amp; QR <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {FEATURED_STUDIOS.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <Link key={tool.title} href={tool.href} className="group block">
                        <Card className="flex h-full flex-col justify-between p-6 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-elevated">
                          <div>
                            <div className="mb-5 flex items-center justify-between">
                              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                                <Icon className="h-5 w-5" />
                              </span>
                              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                            </div>
                            <h3 className="font-display text-base font-bold text-ink">{tool.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-muted">{tool.desc}</p>
                          </div>
                          <p className="mt-5 border-t border-border/70 pt-3 text-xs font-semibold text-primary">
                            {tool.metric}
                          </p>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case 'ai_showcase':
            return (
              <section key={sec.id} className="border-y border-border/80 bg-surface py-16">
                <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                  <div className="space-y-4 lg:col-span-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
                      Quy trình 3 bước • Gemini AI
                    </p>
                    <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                      {secTitle(sec)}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted sm:text-base">{secSub(sec)}</p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <Link href="/exam-studio">
                        <Button>
                          Mở Studio Đề 7991 &amp; PowerPoint <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href="/documents">
                        <Button variant="outline">Mở Trộn Đề Pro</Button>
                      </Link>
                    </div>
                  </div>
                  <div className="space-y-3 lg:col-span-7">
                    {AI_WORKFLOW_STEPS.map((st) => (
                      <div
                        key={st.step}
                        className="flex items-start gap-4 rounded-2xl border border-border/80 bg-canvas p-5 transition hover:border-primary/40"
                      >
                        <span className="font-mono text-sm font-extrabold text-primary">{st.step}</span>
                        <div>
                          <h3 className="font-display text-base font-bold text-ink">{st.title}</h3>
                          <p className="mt-1 text-sm leading-relaxed text-muted">{st.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'latest_resources':
            if (data.resources.length === 0) return null;
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <Link href="/resources" className="text-sm font-semibold text-primary hover:underline">
                    {t.common.viewAll} →
                  </Link>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  {data.resources.map((r) => (
                    <Link key={r.id} href="/resources" className="group block">
                      <Card className="flex h-full flex-col justify-between transition group-hover:-translate-y-0.5 group-hover:border-primary/40">
                        <div>
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            <Badge variant="primary">{r.subject}</Badge>
                            <Badge variant="neutral">{r.gradeLevel}</Badge>
                            <Badge variant={r.isFree ? 'success' : 'accent'}>
                              {r.isFree ? 'Miễn phí' : formatVnd(r.priceVnd)}
                            </Badge>
                          </div>
                          <h3 className="font-display text-base font-bold text-ink">{r.title}</h3>
                          <p className="mt-1.5 text-sm text-muted">{r.description}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted">
                          <span>{r.fileFormat}</span>
                          <span>{formatNumber(r.downloadCount)} lượt tải</span>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );

          case 'featured_games':
            if (data.games.length === 0) return null;
            return (
              <section key={sec.id} className="border-y border-border/80 bg-surface py-14">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-8 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                      {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                    </div>
                    <Link href="/games" className="text-sm font-semibold text-primary hover:underline">
                      Vào Game Arena →
                    </Link>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {data.games.map((g) => (
                      <Link key={g.id} href="/games" className="group block">
                        <Card className="h-full font-student transition group-hover:-translate-y-0.5 group-hover:border-primary/40">
                          <div className="mb-3 flex items-center justify-between">
                            <Gamepad2 className="h-5 w-5 text-accent" />
                            <Badge variant="neutral">{g.category}</Badge>
                          </div>
                          <h3 className="text-base font-extrabold text-ink">{g.nameVi}</h3>
                          <p className="mt-1.5 text-sm text-muted">{g.description}</p>
                          <p className="mt-3 text-xs font-semibold text-primary">
                            {formatNumber(g.playCount)} lượt chơi
                          </p>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'featured_steam':
            if (data.steam.length === 0) return null;
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <Link href="/steam" className="text-sm font-semibold text-primary hover:underline">
                    Mở STEAM Hub →
                  </Link>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  {data.steam.map((st) => (
                    <Link key={st.id} href={`/steam/${st.slug}`} className="group block">
                      <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-primary/40">
                        <div className="mb-3 flex items-center justify-between">
                          <Badge variant="success">{st.gradeBand}</Badge>
                          <span className="text-xs font-semibold text-muted">
                            {st.durationMin} phút · {st.difficulty}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-ink">{st.title}</h3>
                        <p className="mt-1.5 text-sm text-muted">{st.summary}</p>
                        <div className="mt-3 flex gap-1.5">
                          {st.pillars.map((p) => (
                            <span
                              key={p}
                              className="flex h-6 w-6 items-center justify-center rounded-md bg-canvas text-xs font-extrabold text-primary"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );

          case 'bestsellers':
            if (data.products.length === 0) return null;
            return (
              <section key={sec.id} className="border-y border-border/80 bg-surface py-14">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-8 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                      {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                    </div>
                    <Link href="/shop" className="text-sm font-semibold text-primary hover:underline">
                      Vào Cửa hàng →
                    </Link>
                  </div>
                  <div className="grid gap-5 md:grid-cols-2">
                    {data.products.map((p) => (
                      <Card key={p.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                          <Badge variant="accent">Bán chạy · {formatNumber(p.soldCount)} lượt mua</Badge>
                          <h3 className="mt-2 font-display text-lg font-bold text-ink">{p.title}</h3>
                          <p className="mt-1 text-sm text-muted">{p.summary}</p>
                        </div>
                        <div className="shrink-0 text-left sm:text-right">
                          {p.salePriceVnd ? (
                            <>
                              <p className="text-xs text-muted line-through">{formatVnd(p.priceVnd)}</p>
                              <p className="font-display text-xl font-extrabold text-primary">
                                {formatVnd(p.salePriceVnd)}
                              </p>
                            </>
                          ) : (
                            <p className="font-display text-xl font-extrabold text-primary">
                              {formatVnd(p.priceVnd)}
                            </p>
                          )}
                          <Link href="/shop" className="mt-2 inline-block">
                            <Button size="sm">Xem chi tiết</Button>
                          </Link>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'recommended_courses':
            if (data.courses.length === 0) return null;
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <Link href="/courses" className="text-sm font-semibold text-primary hover:underline">
                    Xem tất cả khóa học →
                  </Link>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {data.courses.map((c) => (
                    <Link key={c.id} href={`/courses/${c.slug}`} className="group block">
                      <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-primary/40">
                        <div className="mb-2 flex items-center justify-between">
                          <Badge variant="primary">{c.lessonsCount} bài học</Badge>
                          <span className="font-display text-sm font-bold text-primary">
                            {c.priceVnd === 0 ? 'Miễn phí' : formatVnd(c.priceVnd)}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-ink">{c.title}</h3>
                        <p className="mt-1.5 text-sm text-muted">{c.summary}</p>
                        <p className="mt-3 text-xs text-muted">
                          Giảng viên: <strong className="text-ink">{c.instructor}</strong> ·{' '}
                          {formatNumber(c.enrolledCount)} học viên
                        </p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );

          case 'role_benefits':
            return (
              <section key={sec.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                  <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{secTitle(sec)}</h2>
                  {secSub(sec) && <p className="mt-2 text-sm text-muted">{secSub(sec)}</p>}
                </div>

                {/* Clean 4-Role Interactive Switcher */}
                <div className="mb-6 flex flex-wrap justify-center gap-2">
                  {ROLE_TABS.map((rt) => (
                    <button
                      key={rt.key}
                      type="button"
                      onClick={() => setActiveRole(rt.key)}
                      className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                        activeRole === rt.key
                          ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                          : 'border border-border bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {rt.label}
                    </button>
                  ))}
                </div>

                <Card className="p-6 sm:p-10">
                  <div className="grid items-center gap-8 md:grid-cols-12">
                    <div className="space-y-4 md:col-span-5">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                        Dành cho {selectedRoleTab.label}
                      </p>
                      <h3 className="font-display text-xl font-extrabold leading-snug text-ink sm:text-2xl">
                        {selectedRoleTab.headline}
                      </h3>
                      <Link href={selectedRoleTab.ctaHref} className="inline-block pt-1">
                        <Button>
                          {selectedRoleTab.ctaLabel} <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                    <ul className="space-y-3.5 md:col-span-7">
                      {selectedRoleTab.points.map((pt) => (
                        <li
                          key={pt}
                          className="flex items-start gap-3 rounded-2xl border border-border/70 bg-canvas p-4 text-sm text-ink"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </section>
            );

          case 'live_stats':
            return (
              <section key={sec.id} className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="rounded-3xl bg-slate-900 px-6 py-10 text-white shadow-elevated dark:border dark:border-border sm:px-10">
                  <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-6">
                    {[
                      { label: 'Người dùng', val: data.stats.usersCount },
                      { label: 'Lớp học', val: data.stats.classroomsCount },
                      { label: 'Học liệu số', val: data.stats.resourcesCount },
                      { label: 'Mẫu trò chơi', val: data.stats.gamesCount },
                      { label: 'Dự án STEAM', val: data.stats.steamCount },
                      { label: 'Khóa học LMS', val: data.stats.coursesCount },
                    ].map((st) => (
                      <div key={st.label}>
                        <p className="font-display text-3xl font-extrabold tabular-nums">
                          {formatNumber(st.val)}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-400">{st.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'testimonials':
            if (data.testimonials.length === 0) return null;
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                  <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                  {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  {data.testimonials.map((tm) => (
                    <Card key={tm.id} className="flex flex-col justify-between">
                      <div>
                        <div className="mb-3 flex items-center justify-between">
                          <div className="flex gap-0.5 text-accent">
                            {Array.from({ length: tm.rating }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                          <Badge variant="success">
                            <ShieldCheck className="h-3 w-3" /> Đã xác minh
                          </Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-ink">
                          &ldquo;{locale === 'en' ? tm.quoteEn : tm.quoteVi}&rdquo;
                        </p>
                      </div>
                      <div className="mt-4 border-t border-border/70 pt-3">
                        <p className="text-sm font-bold text-ink">{tm.authorName}</p>
                        <p className="text-xs text-muted">
                          {tm.authorRole} · {tm.schoolOrOrg}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            );

          case 'pricing':
            return (
              <section key={sec.id} id="pricing" className="border-y border-border/80 bg-surface py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid gap-6 lg:grid-cols-12">
                    <Card className="flex flex-col justify-between border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/50 p-7 dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 lg:col-span-5">
                      <div className="space-y-3">
                        <Badge variant="success">Miễn phí 100% · Không trừ Credit</Badge>
                        <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                          Toàn bộ Công cụ Giáo dục &amp; AI trên EduSpace đều Miễn phí
                        </h2>
                        <p className="text-sm leading-relaxed text-muted">
                          Không cần mua gói thành viên, không giới hạn AI Credit — giáo viên và học sinh được sử dụng
                          miễn phí mọi tính năng soạn đề, giáo án, slide và trò chơi lớp học.
                        </p>
                        <ul className="space-y-2 pt-2 text-sm text-ink">
                          <li className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-emerald-600" /> Studio Đề CV 7991 (5 phần + 12 tiêu chí) &amp; Giáo án 4 Thông tư
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-emerald-600" /> Xuất Slide PowerPoint (.pptx), Excel nhận xét &amp; Trộn mã đề
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-emerald-600" /> Classroom Screen Pro, Vòng quay SVG, Game Arena &amp; Virtual Lab
                          </li>
                        </ul>
                      </div>
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <Link href="/exam-studio">
                          <Button>Mở Studio Đề 7991 miễn phí</Button>
                        </Link>
                        <Link href="/register">
                          <Button variant="outline">Tạo tài khoản ngay</Button>
                        </Link>
                      </div>
                    </Card>

                    <Card className="flex flex-col justify-between border-indigo-200/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-7 text-white lg:col-span-7">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="accent">Cửa hàng Tài khoản AI &amp; MMO · Giao tự động 24/7</Badge>
                          <span className="text-xs font-semibold text-cyan-200">VietQR MB Bank · Bảo hành Full</span>
                        </div>
                        <h3 className="font-display text-2xl font-extrabold">
                          Bảng giá Tài khoản AI &amp; Phần mềm Bản quyền Giá Sỉ
                        </h3>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {[
                            { name: 'ChatGPT Plus (KBH / BH Full / Chính chủ)', price: 'Từ 90.000đ' },
                            { name: 'Gemini Pro 24 tháng / Veo3 Ultra X20', price: 'Từ 30.000đ' },
                            { name: 'Perplexity Pro / Kling AI / ElevenLabs', price: 'Từ 130.000đ' },
                            { name: 'CapCut Pro 30D – 6T / Adobe Full App', price: 'Từ 37.000đ' },
                            { name: 'Quizlet Plus – Unlimited / Coursera Business', price: 'Từ 10.000đ' },
                            { name: 'NordVPN / ExpressVPN / Spotify / Netflix', price: 'Từ 30.000đ' },
                          ].map((row) => (
                            <div
                              key={row.name}
                              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-semibold text-slate-100">{row.name}</span>
                              <span className="shrink-0 font-display font-extrabold text-amber-300">{row.price}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                        <p className="text-xs text-indigo-200">
                          Mua từ 3 tài khoản tự động áp giá sỉ MMO · Nhập mã <strong>MMO10</strong> giảm thêm 10%.
                        </p>
                        <Link href="/shop">
                          <Button className="bg-amber-500 text-slate-950 hover:bg-amber-400">
                            Xem toàn bộ Bảng giá &amp; Mua ngay <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  </div>
                </div>
              </section>
            );

          case 'faq':
            return (
              <section key={sec.id} className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                  <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                  {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                </div>
                <div className="space-y-3">
                  {FAQS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <Card key={item.q} className="p-0 overflow-hidden">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-ink hover:bg-canvas/50"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180 text-primary' : ''}`}
                          />
                        </button>
                        {isOpen && (
                          <div className="border-t border-border/70 px-5 py-3.5 text-sm leading-relaxed text-muted">
                            {item.a}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </section>
            );

          case 'newsletter':
            return (
              <section key={sec.id} className="mx-auto max-w-4xl px-4 pb-16 pt-2 sm:px-6 lg:px-8">
                <Card className="p-8 text-center sm:p-10">
                  <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">{secTitle(sec)}</h2>
                  {secSub(sec) && <p className="mt-1.5 text-sm text-muted">{secSub(sec)}</p>}
                  <form onSubmit={handleNewsletter} className="mx-auto mt-5 flex max-w-md flex-col gap-2.5 sm:flex-row">
                    <Input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Nhập email của bạn (ví dụ: giaovien@truong.edu.vn)"
                    />
                    <Button type="submit" loading={submittingNews} className="shrink-0">
                      Đăng ký
                    </Button>
                  </form>
                </Card>
              </section>
            );

          default:
            return null;
        }
      })}
    </main>
  );
}
