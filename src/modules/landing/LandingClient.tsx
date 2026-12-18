'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, SearchBar } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Gamepad2,
  Palette,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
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

const FEATURED_TOOLS = [
  {
    title: 'AI Studio Giáo viên',
    desc: 'Soạn giáo án CV 5512, đề kiểm tra CV 7991, nhận xét TT22 & Flashcard bằng Gemini AI, xuất Word chỉ 1 click.',
    icon: Sparkles,
    href: '/ai',
    tag: 'AI Flagship',
  },
  {
    title: 'Trộn Đề & PDF Pro',
    desc: 'Nhận đề trực tiếp từ AI để trộn nhiều mã đề chuẩn A4, xuất Word + đáp án Excel, gộp/tách & đóng dấu PDF.',
    icon: FileSpreadsheet,
    href: '/documents',
    tag: 'Khảo thí',
  },
  {
    title: 'Classroom Screen Pro',
    desc: '8 công cụ trình chiếu sắc nét: vòng quay không lặp, chia nhóm, đồng hồ Pomodoro, bảng trắng & đo độ ồn.',
    icon: Wrench,
    href: '/classroom-screen',
    tag: 'Lớp học',
  },
  {
    title: 'Education Design Studio',
    desc: 'Kéo thả tạo Flashcard, Phiếu bài tập, Poster & Chứng nhận khổ A3/A4/16:9 xuất PNG/PDF sắc nét.',
    icon: Palette,
    href: '/design',
    tag: 'Thiết kế',
  },
];

const AI_HIGHLIGHTS = [
  'Giáo án chuẩn Công văn 5512 — chọn bộ sách, số tiết & xuất Word đẹp',
  'Đề kiểm tra Công văn 7991 — chuyển thẳng sang Trộn nhiều mã đề chỉ 1 click',
  'Phiếu học tập phân hóa — tự động chia 3 mức Nhận biết / Thông hiểu / Vận dụng',
  'Nhận xét học sinh Thông tư 22 — cá nhân hóa từng nhóm năng lực',
  'Slide bài giảng & Rubric chấm điểm — cấu trúc trình chiếu chuẩn sư phạm',
  'Flashcard & Bài tập tương tác — lưu CSDL, học sinh làm bài chấm tự động',
];

const ROLE_BENEFITS = [
  {
    role: 'Giáo viên',
    color: 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/50 dark:bg-indigo-950/20',
    badge: 'Tối ưu năng suất',
    points: ['Tiết kiệm 70% thời gian soạn giáo án, đề thi và trộn mã đề', 'Tạo trò chơi thi đấu PIN 6 số và phiếu bài tập chỉ trong 2 phút', 'Quản lý lớp học, điểm danh và bảng điểm Excel tập trung'],
  },
  {
    role: 'Học sinh',
    color: 'border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20',
    badge: 'Sinh động & Gamification',
    points: ['Học qua 4 chế độ game tương tác & dự án STEAM 8 bước EDP', 'Nhận XP, sao thưởng và huy hiệu theo tiến bộ cá nhân', 'Xây dựng Portfolio học tập và sản phẩm sáng tạo'],
  },
  {
    role: 'Phụ huynh',
    color: 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20',
    badge: 'Đơn giản & Minh bạch',
    points: ['Theo dõi điểm danh, bài tập và nhận xét của đúng con mình', 'Dữ liệu học sinh bảo mật tuyệt đối theo liên kết xác nhận', 'Nhận thông báo lịch học và tiến bộ theo từng kỳ'],
  },
  {
    role: 'Trường học & Quản trị',
    color: 'border-cyan-200 bg-cyan-50/50 dark:border-cyan-900/50 dark:bg-cyan-950/20',
    badge: 'Vận hành & Thương mại',
    points: ['Quản trị đa lớp, phân quyền 10 vai trò và hạn mức AI tổ chức', 'Tùy biến White-label thương hiệu, logo và Landing CMS', 'Báo cáo doanh thu, đối soát Creator và Audit Log đầy đủ'],
  },
];

const FAQS = [
  {
    q: 'Giáo viên không rành công nghệ có sử dụng được EduSpace không?',
    a: 'Hoàn toàn được. Giao diện EduSpace được thiết kế bằng tiếng Việt rõ ràng, tập trung vào các công cụ cốt lõi có sẵn mẫu gợi ý 1 chạm và xuất thẳng file Word/PDF.',
  },
  {
    q: 'AI Credit được tính và bảo vệ như thế nào?',
    a: 'Mỗi gói thành viên có hạn mức AI Credit hằng tháng (Free 20, Basic 200, Pro 1.000). Mọi giao dịch trừ/nạp credit đều chạy trong transaction cơ sở dữ liệu với khóa chống trùng lặp.',
  },
  {
    q: 'Tôi có thể đăng bán học liệu do mình tự biên soạn không?',
    a: 'Có. Giáo viên có thể đăng ký vai trò Content Creator để mở cửa hàng cá nhân, tải học liệu số qua quy trình kiểm duyệt bản quyền và nhận 80% doanh thu đối soát định kỳ.',
  },
  {
    q: 'Phụ huynh xem dữ liệu học sinh có đảm bảo riêng tư không?',
    a: 'Mọi API truy vấn dữ liệu học sinh đều xác minh liên kết đã được chấp thuận trong bảng parent_student_links ở phía máy chủ. Phụ huynh chỉ xem được đúng con em mình.',
  },
];

export function LandingClient({ data }: { data: LandingData }) {
  const { locale, t, setCommandOpen, toast } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const visibleSections = data.sections.filter((s) => s.isVisible);
  const secTitle = (s: LandingData['sections'][number]) => (locale === 'en' ? s.titleEn : s.titleVi);
  const secSub = (s: LandingData['sections'][number]) => (locale === 'en' ? s.subtitleEn : s.subtitleVi);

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
              <section
                key={sec.id}
                className="relative overflow-hidden border-b border-border bg-gradient-to-b from-indigo-50/70 via-surface to-canvas py-16 dark:from-indigo-950/30 dark:via-surface dark:to-canvas sm:py-24"
              >
                <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                  <div className="space-y-6 lg:col-span-7">
                    <Badge variant="primary" className="px-3 py-1 text-xs">
                      <Sparkles className="h-3.5 w-3.5" /> {t.hero.badge}
                    </Badge>
                    <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl sm:leading-[1.15]">
                      {secTitle(sec)}
                    </h1>
                    <p className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
                      {secSub(sec)}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link href="/register">
                        <Button size="lg">
                          {t.hero.ctaStart} <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href="/ai">
                        <Button variant="outline" size="lg">
                          Mở AI Studio Giáo viên
                        </Button>
                      </Link>
                      <Link href="/classroom-screen" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-primary hover:underline">
                        <Play className="h-4 w-4 fill-current" /> Trải nghiệm Classroom Screen
                      </Link>
                    </div>
                  </div>

                  {/* Interactive Product Preview Card */}
                  <div className="lg:col-span-5">
                    <Card className="relative overflow-hidden border-indigo-200/70 p-6 shadow-elevated dark:border-indigo-900/50">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-full bg-red-400" />
                          <span className="h-3 w-3 rounded-full bg-amber-400" />
                          <span className="h-3 w-3 rounded-full bg-emerald-400" />
                        </div>
                        <Badge variant="secondary">Quy trình 1 chạm</Badge>
                      </div>
                      <div className="space-y-3">
                        <div className="rounded-xl bg-canvas p-3.5">
                          <p className="text-xs font-semibold text-primary">AI Studio → Trộn mã đề Pro</p>
                          <p className="mt-1 text-sm font-bold text-ink">
                            Soạn đề Toán 7 (CV 7991) → Xuất 4 mã đề Word + Bảng đáp án Excel
                          </p>
                          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div className="h-full w-4/5 rounded-full bg-primary" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-border p-3">
                            <p className="text-xs text-muted">Công cụ trọng tâm</p>
                            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">AI · Đề thi · Game</p>
                          </div>
                          <div className="rounded-xl border border-border p-3">
                            <p className="text-xs text-muted">Chuẩn sư phạm</p>
                            <p className="mt-0.5 font-display text-lg font-extrabold text-emerald-600">CV 5512 · TT 22</p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              </section>
            );

          case 'smart_search':
            return (
              <section key={sec.id} className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <Card className="p-6 sm:p-8">
                  <div className="mb-4 text-center">
                    <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <SearchBar
                      value={searchInput}
                      onChange={setSearchInput}
                      onSubmit={() => setCommandOpen(true)}
                      placeholder={t.nav.searchPlaceholder}
                      className="flex-1"
                    />
                    <Button onClick={() => setCommandOpen(true)}>Tìm kiếm ngay</Button>
                  </div>
                </Card>
              </section>
            );

          case 'featured_tools':
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1.5 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <Link href="/tools" className="text-sm font-semibold text-primary hover:underline">
                    {t.common.viewAll} →
                  </Link>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {FEATURED_TOOLS.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <Link key={tool.title} href={tool.href}>
                        <Card className="h-full transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-elevated">
                          <div className="mb-4 flex items-center justify-between">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-primary dark:bg-indigo-950/60">
                              <Icon className="h-5 w-5" />
                            </span>
                            <Badge variant="neutral">{tool.tag}</Badge>
                          </div>
                          <h3 className="font-display text-base font-bold text-ink">{tool.title}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-muted">{tool.desc}</p>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case 'ai_showcase':
            return (
              <section key={sec.id} className="border-y border-border bg-surface py-16">
                <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                  <div className="space-y-4 lg:col-span-6">
                    <Badge variant="secondary">AI Education • Gemini API</Badge>
                    <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{secTitle(sec)}</h2>
                    <p className="text-sm leading-relaxed text-muted sm:text-base">{secSub(sec)}</p>
                    <Link href="/ai" className="inline-block pt-2">
                      <Button>Mở AI Studio Giáo viên →</Button>
                    </Link>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
                    {AI_HIGHLIGHTS.map((item) => (
                      <div key={item} className="flex items-start gap-2.5 rounded-xl border border-border bg-canvas p-3.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        <span className="text-sm font-medium text-ink">{item}</span>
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
                    <Link key={r.id} href="/resources">
                      <Card className="flex h-full flex-col justify-between transition hover:border-primary/50 hover:shadow-md">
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
                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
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
              <section key={sec.id} className="border-y border-border bg-surface py-14">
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
                      <Link key={g.id} href="/games">
                        <Card className="h-full font-student transition hover:border-primary/50 hover:shadow-md">
                          <div className="mb-3 flex items-center justify-between">
                            <Gamepad2 className="h-6 w-6 text-accent" />
                            <Badge variant="accent">{g.category}</Badge>
                          </div>
                          <h3 className="text-base font-extrabold text-ink">{g.nameVi}</h3>
                          <p className="mt-1.5 text-sm text-muted">{g.description}</p>
                          <p className="mt-3 text-xs font-semibold text-primary">{formatNumber(g.playCount)} lượt chơi</p>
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
                    <Link key={st.id} href={`/steam/${st.slug}`}>
                      <Card className="h-full transition hover:border-primary/50 hover:shadow-md">
                        <div className="mb-3 flex items-center justify-between">
                          <Badge variant="success">{st.gradeBand}</Badge>
                          <span className="text-xs font-semibold text-muted">{st.durationMin} phút · {st.difficulty}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-ink">{st.title}</h3>
                        <p className="mt-1.5 text-sm text-muted">{st.summary}</p>
                        <div className="mt-3 flex gap-1.5">
                          {st.pillars.map((p) => (
                            <span key={p} className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-xs font-extrabold text-primary dark:bg-indigo-950/60">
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
              <section key={sec.id} className="border-y border-border bg-surface py-14">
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
                              <p className="font-display text-xl font-extrabold text-primary">{formatVnd(p.salePriceVnd)}</p>
                            </>
                          ) : (
                            <p className="font-display text-xl font-extrabold text-primary">{formatVnd(p.priceVnd)}</p>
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
                    <Link key={c.id} href={`/courses/${c.slug}`}>
                      <Card className="h-full transition hover:border-primary/50 hover:shadow-md">
                        <div className="mb-2 flex items-center justify-between">
                          <Badge variant="primary">{c.lessonsCount} bài học</Badge>
                          <span className="font-display text-sm font-bold text-primary">
                            {c.priceVnd === 0 ? 'Miễn phí' : formatVnd(c.priceVnd)}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-ink">{c.title}</h3>
                        <p className="mt-1.5 text-sm text-muted">{c.summary}</p>
                        <p className="mt-3 text-xs text-muted">
                          Giảng viên: <strong className="text-ink">{c.instructor}</strong> · {formatNumber(c.enrolledCount)} học viên
                        </p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );

          case 'role_benefits':
            return (
              <section key={sec.id} className="border-y border-border bg-surface py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-10 text-center">
                    <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-2 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {ROLE_BENEFITS.map((rb) => (
                      <div key={rb.role} className={`rounded-2xl border p-5 ${rb.color}`}>
                        <Badge variant="neutral">{rb.badge}</Badge>
                        <h3 className="mt-3 font-display text-lg font-bold text-ink">{rb.role}</h3>
                        <ul className="mt-3 space-y-2 text-sm text-muted">
                          {rb.points.map((pt) => (
                            <li key={pt} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'live_stats':
            return (
              <section key={sec.id} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="rounded-3xl bg-primary px-6 py-12 text-white shadow-elevated sm:px-10">
                  <div className="mb-8 text-center">
                    <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1.5 text-sm text-indigo-100">{secSub(sec)}</p>}
                  </div>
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
                        <p className="font-display text-3xl font-extrabold tabular-nums">{formatNumber(st.val)}</p>
                        <p className="mt-1 text-xs font-medium text-indigo-100">{st.label}</p>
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
                      <div className="mt-4 border-t border-border pt-3">
                        <p className="text-sm font-bold text-ink">{tm.authorName}</p>
                        <p className="text-xs text-muted">{tm.authorRole} · {tm.schoolOrOrg}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            );

          case 'pricing':
            return (
              <section key={sec.id} id="pricing" className="border-y border-border bg-surface py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-10 text-center">
                    <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{secTitle(sec)}</h2>
                    {secSub(sec) && <p className="mt-1.5 text-sm text-muted">{secSub(sec)}</p>}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {data.plans.map((plan) => (
                      <Card
                        key={plan.id}
                        className={plan.isHighlighted ? 'border-2 border-primary shadow-elevated' : ''}
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="font-display text-lg font-bold text-ink">
                            {locale === 'en' ? plan.nameEn : plan.nameVi}
                          </h3>
                          {plan.isHighlighted && <Badge variant="primary">Phổ biến</Badge>}
                        </div>
                        <p className="font-display text-2xl font-extrabold text-ink">
                          {plan.isCustom ? 'Liên hệ' : plan.priceMonthly === 0 ? '0đ' : `${formatNumber(plan.priceMonthly)}đ`}
                          {!plan.isCustom && <span className="text-xs font-normal text-muted"> / tháng</span>}
                        </p>
                        <p className="mt-2 text-xs text-muted">{plan.descriptionVi}</p>
                        <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-ink">
                          <li>• AI Credit: <strong>{plan.isCustom ? 'Tùy chỉnh' : `${formatNumber(plan.aiCreditsMonth)} / tháng`}</strong></li>
                          <li>• Lớp học: <strong>{plan.isCustom ? 'Tùy chỉnh' : plan.maxClassrooms}</strong></li>
                          <li>• Trò chơi: <strong>{plan.isCustom ? 'Tùy chỉnh' : plan.maxGames}</strong></li>
                          <li>• Dung lượng: <strong>{plan.isCustom ? 'Tùy chỉnh' : plan.storageLimitMb >= 1024 ? `${Math.round(plan.storageLimitMb / 1024)} GB` : `${plan.storageLimitMb} MB`}</strong></li>
                        </ul>
                        <Link href={plan.isCustom ? '/contact' : '/register'} className="mt-5 block">
                          <Button variant={plan.isHighlighted ? 'primary' : 'outline'} className="w-full" size="sm">
                            {plan.isCustom ? 'Liên hệ tư vấn' : 'Bắt đầu ngay'}
                          </Button>
                        </Link>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'faq':
            return (
              <section key={sec.id} className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                  <h2 className="font-display text-2xl font-extrabold text-ink">{secTitle(sec)}</h2>
                  {secSub(sec) && <p className="mt-1 text-sm text-muted">{secSub(sec)}</p>}
                </div>
                <div className="space-y-3">
                  {FAQS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <Card key={item.q} className="p-0">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-ink"
                        >
                          <span>{item.q}</span>
                          <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isOpen && <div className="border-t border-border px-5 py-3.5 text-sm text-muted">{item.a}</div>}
                      </Card>
                    );
                  })}
                </div>
              </section>
            );

          case 'newsletter':
            return (
              <section key={sec.id} className="mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
                <Card className="bg-gradient-to-r from-indigo-50 via-surface to-cyan-50 p-8 text-center dark:from-indigo-950/30 dark:via-surface dark:to-cyan-950/30">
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
