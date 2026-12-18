import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Gamepad2,
  Layers,
  Monitor,
  Palette,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Card } from '@/components/ui/primitives';
import { ExtensionsSuiteClient } from '@/modules/extensions/ExtensionsSuiteClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Phòng Thí nghiệm Ảo, AI Chat PDF, Chứng nhận & Bộ Công cụ EduSpace',
  description:
    'Trải nghiệm trực tiếp Virtual Lab, AI Chat With PDF, cấp Chứng nhận có mã xác thực, tạo mã QR lớp học và truy cập 6 studio giáo dục trọng tâm của EduSpace.',
};

const CORE_STUDIOS = [
  {
    href: '/exam-studio',
    title: 'Studio Đề 7991 & PowerPoint',
    desc: 'Tạo đề 5 phần + 12 tiêu chí CV 7991, Giáo án 4 Thông tư (NLS, ATM, AI, GDQP), xuất PowerPoint (.pptx), Excel nhận xét & nâng cấp Word.',
    icon: Sparkles,
    badge: 'Gemini Live',
  },
  {
    href: '/documents',
    title: 'Trộn Đề & PDF Pro',
    desc: 'Trộn nhiều mã đề chuẩn A4 xuất Word/Excel, gộp/tách, sắp xếp trang & đóng dấu bản quyền PDF.',
    icon: FileSpreadsheet,
    badge: 'Khảo thí',
  },
  {
    href: '/classroom-screen',
    title: 'Classroom Screen Pro',
    desc: '8 tiện ích trình chiếu: vòng quay không lặp, chia nhóm, đồng hồ Pomodoro, bảng điểm, bảng trắng & đo độ ồn.',
    icon: Monitor,
    badge: 'Trình chiếu',
  },
  {
    href: '/design',
    title: 'Education Design Studio',
    desc: 'Thiết kế kéo-thả Flashcard, Phiếu học tập, Poster, Chứng nhận khổ A3/A4/16:9 xuất PNG/PDF.',
    icon: Palette,
    badge: 'Thiết kế',
  },
  {
    href: '/games',
    title: 'Game Arena & Thi đấu PIN',
    desc: '4 chế độ chơi chủ lực (Speed Quiz, Ghép cặp, Giải mã từ, Hộp bí mật) kèm hiệu ứng âm thanh & phòng PIN 6 số.',
    icon: Gamepad2,
    badge: 'Tương tác',
  },
  {
    href: '/steam',
    title: 'STEAM Education Hub',
    desc: 'Dự án liên môn S-T-E-A-M theo 8 bước Engineering Design Process & Triển lãm sản phẩm kiểm duyệt.',
    icon: Layers,
    badge: 'STEAM',
  },
];

export default async function ToolsHubPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-primary via-indigo-600 to-cyan-600 p-6 text-white shadow-lg sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Wrench className="h-4 w-4" />
            Bộ Công cụ Tương tác Chuyên sâu EduSpace
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-4xl">
            Ít rườm rà hơn — Hiệu quả giảng dạy vượt trội hơn
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-indigo-100">
            Sử dụng ngay 4 công cụ đặc thù bên dưới (Phòng Thí nghiệm Ảo, AI Chat PDF, Chứng nhận xác thực, Mã QR rút gọn) hoặc mở nhanh 6 Studio cốt lõi.
          </p>
        </div>

        {/* 4 Exclusive Interactive Tools */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-ink">
            4 Công cụ Chuyên biệt Tương tác Trực tiếp
          </h2>
          <ExtensionsSuiteClient isLoggedIn={Boolean(user)} />
        </section>

        {/* 6 Core Flagship Studios */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-ink">6 Studio Trọng tâm của EduSpace</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_STUDIOS.map((m) => {
              const Icon = m.icon;
              return (
                <Link key={m.href} href={m.href}>
                  <Card className="h-full transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <Badge variant="primary">{m.badge}</Badge>
                    </div>
                    <h3 className="mt-3 font-display font-bold text-ink">{m.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{m.desc}</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
