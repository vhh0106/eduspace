import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpen,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Layers,
  Monitor,
  Palette,
  Sparkles,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Card } from '@/components/ui/primitives';
import { ExtensionsSuiteClient } from '@/modules/extensions/ExtensionsSuiteClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Trung tâm 100+ Công cụ Giáo dục & Phòng Thí nghiệm Ảo',
  description:
    'Tập hợp toàn bộ công cụ EduSpace: 25 AI Tools, 19 Công cụ Tài liệu, 30 Tiện ích Lớp học, Design Studio, 40 Trò chơi, Virtual Lab, AI Chat With PDF, Chứng nhận & QR.',
};

const CORE_MODULES = [
  { href: '/ai', title: '25 Công cụ AI Giáo viên', desc: 'Soạn giáo án, đề thi, rubric, flashcard, worksheet bằng Gemini AI.', icon: Sparkles, badge: 'AI Live' },
  { href: '/documents', title: '19 Công cụ Xử lý Tài liệu', desc: 'Trộn đề nhiều mã đề, gộp/tách PDF, bảng điểm Excel TT22, Mail Merge.', icon: FileSpreadsheet, badge: '19 Tools' },
  { href: '/classroom-screen', title: '30 Tiện ích Lớp học', desc: 'Vòng quay, chọn HS, chia nhóm, đo độ ồn, bảng trắng toàn màn hình.', icon: Monitor, badge: '30 Tools' },
  { href: '/design', title: 'Education Design Studio', desc: 'Thiết kế phiếu học tập, flashcard, poster, giấy khen xuất PNG/JPG/PDF.', icon: Palette, badge: '18 Mẫu' },
  { href: '/games', title: '40 Trò chơi & Thi đấu PIN', desc: '1 bộ câu hỏi chơi 40 mẫu trò chơi & mở phòng PIN 6 số cho cả lớp.', icon: Gamepad2, badge: '40 Games' },
  { href: '/resources', title: 'Kho Học liệu Số', desc: 'Giáo án, đề thi, slide GDPT 2018 lọc đa tiêu chí & lưu yêu thích.', icon: BookOpen, badge: 'Library' },
  { href: '/steam', title: 'STEAM Hub (8 bước EDP)', desc: 'Dự án S-T-E-A-M từ Mầm non đến THPT & Triển lãm kiểm duyệt.', icon: Layers, badge: 'STEAM' },
  { href: '/courses', title: 'Khóa học LMS & Chứng nhận', desc: 'Lộ trình video/quiz, lưu tiến độ & cấp mã chứng nhận tự động.', icon: GraduationCap, badge: 'LMS' },
  { href: '/creator', title: 'Creator Marketplace', desc: 'Đăng bán học liệu số, nhận 80% hoa hồng & đối soát rút tiền.', icon: Store, badge: '80% Net' },
  { href: '/community', title: 'Cộng đồng Giáo viên', desc: 'Diễn đàn trao đổi phương pháp dạy học, AI & kinh nghiệm sư phạm.', icon: Users, badge: 'Forum' },
  { href: '/help', title: 'Trung tâm Trợ giúp & Hỗ trợ', desc: 'Tra cứu hướng dẫn FAQ và gửi yêu cầu hỗ trợ kỹ thuật trực tuyến.', icon: HelpCircle, badge: '24/7' },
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
            Trung tâm 100+ Công cụ Giáo dục Số EduSpace
          </div>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Mọi công cụ giảng dạy & học tập trong một nơi</h1>
          <p className="mt-2 max-w-2xl text-sm text-indigo-100">
            Khám phá Phòng Thí nghiệm Ảo (Virtual Lab), AI Chat With PDF, Trình tạo Chứng nhận có mã xác thực, Trình quản lý mã QR và toàn bộ hệ sinh thái EduSpace.
          </p>
        </div>

        {/* Interactive Phase 11 Extension Suite */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-ink">Công cụ Mở rộng Tương tác Trực tiếp</h2>
          <ExtensionsSuiteClient isLoggedIn={Boolean(user)} />
        </section>

        {/* Full Ecosystem Directory */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-ink">Toàn bộ Phân hệ EduSpace đang hoạt động</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <Link key={m.href} href={m.href}>
                  <Card className="h-full transition hover:border-primary hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <Badge variant="primary">{m.badge}</Badge>
                    </div>
                    <h3 className="mt-3 font-bold text-ink">{m.title}</h3>
                    <p className="mt-1 text-xs text-muted">{m.desc}</p>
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
