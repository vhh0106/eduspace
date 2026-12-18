'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { BrandLogo, BrandMarkSvg } from '@/components/brand/BrandLogo';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { CheckCircle2, Copy, Download, Palette, Sparkles, Type, XCircle } from 'lucide-react';

const BRAND_COLORS = [
  {
    name: 'Indigo Tri Thức',
    role: 'Primary — Màu thương hiệu chính',
    hex: '#4F46E5',
    cssVar: '--color-primary',
    contrast: 'AA 6.3:1 trên trắng',
    usage: 'Nút hành động chính, biểu tượng trọng tâm, điểm nhấn điều hướng.',
    swatch: 'bg-[#4F46E5]',
  },
  {
    name: 'Cyan Công Nghệ',
    role: 'Secondary — Chuyển đổi số & AI',
    hex: '#0891B2',
    cssVar: '--color-secondary',
    contrast: 'AA 4.6:1 trên trắng',
    usage: 'Gradient logo, thẻ thông số kỹ thuật, badge tích hợp số & AI.',
    swatch: 'bg-[#0891B2]',
  },
  {
    name: 'Amber Khai Phóng',
    role: 'Accent — Tia sáng & Gamification',
    hex: '#F59E0B',
    cssVar: '--color-accent',
    contrast: 'AA 8.9:1 trên tối',
    usage: 'Ngôi sao 4 cánh trên logo, huy hiệu khen thưởng, điểm nhấn tích cực.',
    swatch: 'bg-[#F59E0B]',
  },
  {
    name: 'Emerald Tiến Bộ',
    role: 'Success — Đạt chuẩn & Hoàn thành',
    hex: '#10B981',
    cssVar: '--color-success',
    contrast: 'Đạt chuẩn trạng thái',
    usage: 'Kiểm định đề 12 tiêu chí đạt, chấm điểm tự động, xác nhận thanh toán.',
    swatch: 'bg-[#10B981]',
  },
  {
    name: 'Slate Mực Học Thuật',
    role: 'Ink — Văn bản chính (Light)',
    hex: '#0F172A',
    cssVar: '--color-text',
    contrast: 'AAA 17.8:1 trên trắng',
    usage: 'Tiêu đề, đề thi, giáo án và nội dung đọc dài không mỏi mắt.',
    swatch: 'bg-[#0F172A]',
  },
  {
    name: 'Canvas Sáng Dịu',
    role: 'Background — Nền trang chuẩn',
    hex: '#F8FAFC',
    cssVar: '--color-bg',
    contrast: 'Nền biên tập sạch',
    usage: 'Nền tổng thể tạo khoảng trắng thoáng cho giáo viên làm việc lâu.',
    swatch: 'bg-[#F8FAFC] border border-slate-200',
  },
];

const DOWNLOAD_ASSETS = [
  {
    title: 'Logo Ngang — Nền Sáng (SVG)',
    desc: 'Dùng trên website, tài liệu Word, phiếu học tập, tiêu đề đề thi & email.',
    file: '/brand/logo-horizontal.svg',
    fileName: 'EduSpace-Logo-Horizontal-Light.svg',
    previewBg: 'bg-white border border-slate-200',
    imgClass: 'h-12 w-auto',
  },
  {
    title: 'Logo Ngang — Nền Tối (SVG)',
    desc: 'Dùng trên Dark Mode, slide thuyết trình nền tối, banner sự kiện.',
    file: '/brand/logo-horizontal-dark.svg',
    fileName: 'EduSpace-Logo-Horizontal-Dark.svg',
    previewBg: 'bg-[#0A0F1E] border border-slate-800',
    imgClass: 'h-12 w-auto',
  },
  {
    title: 'Biểu tượng App / Favicon (SVG)',
    desc: 'Dùng làm ảnh đại diện mạng xã hội, biểu tượng PWA, chữ ký số & watermark.',
    file: '/brand/logo-mark.svg',
    fileName: 'EduSpace-Logo-Mark.svg',
    previewBg: 'bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100',
    imgClass: 'h-16 w-16',
  },
];

export function BrandKitClient() {
  const { branding, toast } = useApp();

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value);
    toast({ title: `Đã sao chép ${label}: ${value}`, variant: 'success' });
  };

  return (
    <div className="space-y-12">
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50 via-white to-cyan-50/70 p-8 shadow-sm dark:border-indigo-900/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40 sm:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Brand Guidelines v1.0</Badge>
              <Badge variant="secondary">WCAG 2.2 AA</Badge>
              <Badge variant="accent">Đồng bộ toàn hệ thống</Badge>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Bộ Nhận Diện Thương Hiệu {branding.brandName}
            </h1>
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              Lấy cảm hứng từ <strong>&ldquo;Không gian Tri thức Tỏa sáng&rdquo;</strong> — biểu tượng kết hợp đôi cánh
              sách mở hiện đại (nền tảng sư phạm vững chắc) ôm trọn ngôi sao 4 cánh ánh vàng (trí tuệ nhân tạo &amp; sự
              khai phóng sáng tạo), tạo bản sắc nhất quán trên Website, Ứng dụng PWA, Email, Slide PowerPoint và tài
              liệu in ấn.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <a href="/brand/logo-horizontal.svg" download="EduSpace-Logo-Horizontal.svg">
                <Button>
                  <Download className="h-4 w-4" /> Tải Logo Vector (.SVG)
                </Button>
              </a>
              <a href="/brand/og-cover.jpg" download="EduSpace-Social-Cover-1200x630.jpg">
                <Button variant="outline">
                  <Download className="h-4 w-4" /> Tải Ảnh Bìa Social (1200×630)
                </Button>
              </a>
              <Link href="/admin?tab=branding">
                <Button variant="ghost">Tùy biến trong Admin →</Button>
              </Link>
            </div>
          </div>

          {/* Live Brand Lockup Showcase */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-border/80 bg-white/95 p-8 text-center shadow-elevated dark:bg-slate-950/80">
              <div className="flex justify-center">
                <BrandMarkSvg
                  size={88}
                  primaryColor={branding.primaryColor}
                  secondaryColor={branding.secondaryColor}
                  accentColor={branding.accentColor}
                  className="rounded-3xl shadow-lg shadow-indigo-500/25"
                />
              </div>
              <div className="mt-5 flex justify-center">
                <BrandLogo size="lg" showDomain />
              </div>
              <p className="mt-3 text-xs text-muted">{branding.taglineVi}</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: LOGO SYSTEM & DOWNLOADS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">01 · Hệ thống Logo</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Các phiên bản Logo &amp; Tải xuống</h2>
          </div>
          <span className="text-xs text-muted">Định dạng vector SVG sắc nét ở mọi độ phân giải in ấn &amp; màn hình Retina</span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DOWNLOAD_ASSETS.map((asset) => (
            <Card key={asset.title} className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className={`flex h-36 items-center justify-center rounded-2xl p-6 ${asset.previewBg}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.file} alt={asset.title} className={asset.imgClass} />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-ink">{asset.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{asset.desc}</p>
                </div>
              </div>
              <a href={asset.file} download={asset.fileName} className="block">
                <Button variant="outline" size="sm" className="w-full">
                  <Download className="h-3.5 w-3.5" /> Tải file SVG
                </Button>
              </a>
            </Card>
          ))}
        </div>

        {/* Monochrome & Usage Rules */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-4">
            <h3 className="font-display text-base font-bold text-ink">Phiên bản Đơn sắc (In đen trắng / Watermark)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-6">
                <BrandMarkSvg size={56} monochrome="dark" />
                <span className="text-xs font-semibold text-slate-700">Đơn sắc tối (In ấn)</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-slate-900 p-6">
                <BrandMarkSvg size={56} monochrome="white" />
                <span className="text-xs font-semibold text-slate-200">Đơn sắc trắng (Nền đậm)</span>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="font-display text-base font-bold text-ink">Quy chuẩn sử dụng (Do&apos;s &amp; Don&apos;ts)</h3>
            <ul className="space-y-2 text-xs text-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Giữ vùng an toàn xung quanh biểu tượng tối thiểu bằng <strong>25% chiều cao</strong> logo.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Kích thước hiển thị tối thiểu: <strong>28px</strong> cho biểu tượng độc lập và <strong>120px</strong> cho bản ngang.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>Không kéo dãn tỉ lệ, xoay nghiêng góc, hoặc đặt logo bản sáng lên nền tối thiếu tương phản.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>Không thay đổi màu ngôi sao vàng sang màu tối làm mất điểm nhấn khai phóng.</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* SECTION 2: COLOR SYSTEM */}
      <section className="space-y-5">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <Palette className="h-3.5 w-3.5" /> 02 · Hệ thống Màu sắc
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Bảng màu chuẩn EduSpace (Nhấn để chép mã HEX)</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BRAND_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => copyText(c.hex, c.name)}
              className="group rounded-2xl border border-border bg-surface p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className={`h-20 w-full rounded-xl ${c.swatch} flex items-end justify-between p-3`}>
                <span className="rounded-lg bg-black/25 px-2 py-0.5 font-mono text-xs font-bold text-white backdrop-blur-xs">
                  {c.hex}
                </span>
                <Copy className="h-4 w-4 text-white/80 opacity-0 transition group-hover:opacity-100" />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">{c.name}</h3>
                <Badge variant="neutral">{c.contrast}</Badge>
              </div>
              <p className="mt-0.5 text-xs font-medium text-primary">{c.role}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.usage}</p>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 3: TYPOGRAPHY */}
      <section className="space-y-5">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <Type className="h-3.5 w-3.5" /> 03 · Hệ thống Kiểu chữ (Tiếng Việt chuẩn dấu)
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Bộ 3 Font tối ưu dấu tiếng Việt</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card className="space-y-3">
            <Badge variant="primary">Display · Tiêu đề</Badge>
            <p className="font-display text-2xl font-extrabold tracking-tight text-ink">Be Vietnam Pro</p>
            <p className="font-display text-base font-bold text-ink">
              Hệ sinh thái Giáo dục Số Toàn diện — Đề kiểm tra CV 7991
            </p>
            <p className="text-xs text-muted">
              Thiết kế riêng cho bộ dấu tiếng Việt hiện đại, độ nét cao ở cỡ chữ tiêu đề (H1–H3) và wordmark.
            </p>
          </Card>

          <Card className="space-y-3">
            <Badge variant="secondary">Body · Giao diện &amp; Bảng biểu</Badge>
            <p className="font-sans text-2xl font-bold text-ink">Inter</p>
            <p className="font-sans text-sm leading-relaxed text-ink">
              0123456789 · Điểm TB: 8,75 · Giáo án CV 5512 rõ ràng, dễ đọc khi soạn bài và chấm điểm liên tục nhiều giờ.
            </p>
            <p className="text-xs text-muted">
              Hỗ trợ số dạng bảng (tabular figures) giúp bảng điểm, ma trận đề và đơn giá căn cột thẳng tắp.
            </p>
          </Card>

          <Card className="space-y-3">
            <Badge variant="accent">Student · Trò chơi &amp; Thiếu nhi</Badge>
            <p className="font-student text-2xl font-extrabold text-ink">Nunito</p>
            <p className="font-student text-base font-bold text-ink">
              Chào mừng bạn nhỏ đến với Đấu trường Trò chơi &amp; Nhiệm vụ STEAM!
            </p>
            <p className="text-xs text-muted">
              Nét bo tròn thân thiện, ấm áp — dành riêng cho Không gian Học sinh, Game Arena và huy hiệu gamification.
            </p>
          </Card>
        </div>
      </section>

      {/* SECTION 4: SOCIAL OG & EMAIL PREVIEW */}
      <section className="space-y-5">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" /> 04 · Ứng dụng thực tế đã đồng bộ
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">
            Thẻ chia sẻ Zalo / Facebook (Open Graph) &amp; Email tự động
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-ink">Xem trước khi chia sẻ https://{branding.domain}</h3>
              <Badge variant="success">Đã kích hoạt OG Metadata</Badge>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-canvas">
              <Image
                src="/brand/og-cover.webp"
                alt="Ảnh bìa chia sẻ mạng xã hội EduSpace"
                width={1200}
                height={630}
                className="h-auto w-full object-cover"
              />
              <div className="border-t border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{branding.domain}</p>
                <p className="mt-0.5 font-display text-base font-bold text-ink">
                  {branding.brandName} — Hệ sinh thái Giáo dục Số Toàn diện
                </p>
                <p className="mt-0.5 text-xs text-muted">{branding.taglineVi}</p>
              </div>
            </div>
          </Card>

          <Card className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-ink">Mẫu Email hệ thống (Resend)</h3>
              <Badge variant="primary">Tự động bọc Brand Header</Badge>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-xs dark:bg-slate-950">
              <div
                className="p-5 text-white"
                style={{
                  background: `linear-gradient(120deg, #3730A3 0%, ${branding.primaryColor} 55%, ${branding.secondaryColor} 100%)`,
                }}
              >
                <div className="font-display text-lg font-extrabold">
                  {branding.brandName} <span className="text-amber-200">✦</span>
                </div>
                <div className="mt-0.5 text-[11px] text-indigo-100">
                  Hệ sinh thái Giáo dục Số Toàn diện • {branding.domain}
                </div>
              </div>
              <div className="space-y-2 p-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p className="font-bold text-ink">Xin chào thầy/cô,</p>
                <p>
                  Đơn hàng và gói thành viên trên <strong>{branding.brandName}</strong> đã được kích hoạt tự động. Toàn bộ
                  tài liệu số và AI Credit đã sẵn sàng trong tài khoản của thầy/cô.
                </p>
              </div>
              <div className="border-t border-border bg-slate-50 px-5 py-3 text-[11px] text-muted dark:bg-slate-900">
                {branding.companyName} · {branding.supportEmail}
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
