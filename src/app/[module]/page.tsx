import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const MODULE_META: Record<
  string,
  {
    title: string;
    phase: string;
    status: 'READY' | 'IN_PROGRESS' | 'PLANNED';
    description: string;
    highlights: string[];
  }
> = {
  pricing: {
    title: 'Bảng giá Gói thành viên EduSpace',
    phase: 'Giai đoạn 1 & 3',
    status: 'READY',
    description: '4 gói thành viên minh bạch (Free, Basic, Pro, School) lưu động trong PostgreSQL.',
    highlights: ['Free: 0đ · 20 AI Credit/tháng · 1 lớp học · 500 MB', 'Basic: 49.000đ/tháng · 200 AI Credit · 5 lớp · 5 GB', 'Pro: 99.000đ/tháng · 1.000 AI Credit · 30 lớp · 30 GB', 'School: Hạn mức & quản trị tổ chức tùy chỉnh'],
  },
  blog: {
    title: 'Blog & Kiến thức Giáo dục',
    phase: 'Giai đoạn 2',
    status: 'IN_PROGRESS',
    description: 'Hệ thống Blog chuẩn SEO, 14 danh mục, hỗ trợ công thức toán KaTeX, nhúng trò chơi & bài tập.',
    highlights: ['Lưu bản nháp & lên lịch xuất bản', 'Mục lục tự động, lịch sử phiên bản & kiểm duyệt bình luận', 'Open Graph, Sitemap XML & JSON-LD Article'],
  },
  tools: {
    title: 'Trung tâm 90+ Công cụ Giáo dục',
    phase: 'Giai đoạn 4–6',
    status: 'PLANNED',
    description: 'Tập hợp 25 công cụ AI, 19 công cụ xử lý tài liệu, 30 tiện ích lớp học và Education Design Studio.',
    highlights: ['AI Lesson Plan, AI Exam Generator, AI Worksheet, AI Rubric', 'Gộp/tách PDF-Word, trộn nhiều mã đề, giấy khen hàng loạt', 'Vòng quay may mắn, đo độ ồn, điểm danh QR toàn màn hình'],
  },
  ai: {
    title: '25 Công cụ AI Giáo viên (Gemini API)',
    phase: 'Giai đoạn 5',
    status: 'PLANNED',
    description: 'AI Provider Abstraction (ưu tiên Gemini API), streaming theo thời gian thực và quản lý AI Credit trong transaction.',
    highlights: ['AI Lesson Plan, AI Exam Generator, AI Quiz, AI Worksheet', 'AI Flashcard, AI Presentation, AI Mind Map, AI Feedback', 'Tích hợp Gemini API với bảo mật key 100% ở máy chủ'],
  },
  documents: {
    title: '19 Công cụ Xử lý Tài liệu & Hành chính',
    phase: 'Giai đoạn 4',
    status: 'PLANNED',
    description: 'Xử lý Word, PDF, PowerPoint, Excel, trộn đề kiểm tra nhiều mã đề và tạo giấy khen hàng loạt.',
    highlights: ['Gộp/tách Word & PDF, chuẩn hóa font, đánh số trang & mục lục', 'Trộn đề kiểm tra & tạo đáp án tự động từ ngân hàng câu hỏi', 'Nhập danh sách học sinh Excel, xuất bảng điểm & Mail Merge'],
  },
  design: {
    title: 'Education Design Studio',
    phase: 'Giai đoạn 6',
    status: 'PLANNED',
    description: 'Trình thiết kế kéo-thả cho 18 loại ấn phẩm giáo dục (Flashcard, Worksheet, Giấy khen, Poster...) khổ A3/A4/16:9.',
    highlights: ['Canvas kéo thả, layer, căn chỉnh, Undo/Redo, tự động lưu', 'Chèn công thức toán, mã QR và hình minh họa AI', 'Xuất PDF chất lượng in, PNG và JPG'],
  },
  'classroom-screen': {
    title: '30 Tiện ích Giảng dạy & Màn hình Lớp học',
    phase: 'Giai đoạn 4',
    status: 'PLANNED',
    description: 'Bộ tiện ích trình chiếu toàn màn hình kết nối trực tiếp danh sách học sinh của lớp.',
    highlights: ['Vòng quay may mắn, chọn học sinh & chia nhóm ngẫu nhiên', 'Đồng hồ đếm ngược, Pomodoro, đèn giao thông, đo độ ồn', 'Bình chọn trực tiếp, đám mây từ khóa & điểm danh QR'],
  },
  resources: {
    title: 'Digital Resource Library — Kho Học liệu Số',
    phase: 'Giai đoạn 6',
    status: 'IN_PROGRESS',
    description: 'Phân loại theo 15 tiêu chí (Cấp học, Khối lớp, Môn, Bộ sách, Giấy phép) với 15 loại học liệu.',
    highlights: ['Xem trước tài liệu, bộ sưu tập cá nhân & thêm vào lớp học', 'Quản lý phiên bản & nhân bản chỉnh sửa theo giấy phép', 'Bảo vệ bản quyền & báo cáo vi phạm'],
  },
  games: {
    title: 'Hệ thống 40 Trò chơi Học tập Tương tác',
    phase: 'Giai đoạn 7',
    status: 'IN_PROGRESS',
    description: 'Template-driven Game Engine — nhập 1 bộ câu hỏi, chơi ngay trên 40 trò chơi và thi đấu trực tuyến qua mã PIN.',
    highlights: ['Matching Pairs, Speed Quiz, Spin the Wheel, Escape Room...', 'Chơi đơn, giao bài về nhà và thi đấu đội realtime (/join)', 'Gắn kết gamification tích cực cho học sinh'],
  },
  steam: {
    title: 'STEAM Education Hub (8 bước EDP)',
    phase: 'Giai đoạn 9',
    status: 'IN_PROGRESS',
    description: 'Dự án Science, Technology, Engineering, Arts & Mathematics cho Mầm non đến THPT theo quy trình 8 bước EDP.',
    highlights: ['Hồ sơ dự án 18 mục gồm vật liệu, chi phí & hướng dẫn an toàn', 'Học sinh làm nhóm, ghi nhật ký, nộp ảnh/video & xây Portfolio', 'Giáo viên tạo dự án bằng AI, chấm Rubric & mở Triển lãm'],
  },
  courses: {
    title: 'Learning Management System (LMS)',
    phase: 'Giai đoạn 9',
    status: 'IN_PROGRESS',
    description: 'Quản lý khóa học miễn phí/trả phí, bài học video ghi nhớ vị trí, bài tập và cấp chứng nhận.',
    highlights: ['Tạo chương, bài học, nhúng/tải video & tài liệu đính kèm', 'Theo dõi tiến độ học viên, thảo luận & điều kiện hoàn thành', 'Kiến trúc mở tích hợp nền tảng họp trực tuyến'],
  },
  shop: {
    title: 'Cửa hàng Học liệu & Sản phẩm Số',
    phase: 'Giai đoạn 3',
    status: 'IN_PROGRESS',
    description: 'E-commerce đầy đủ với giỏ hàng, coupon, Flash Sale, xác minh thanh toán 100% ở máy chủ và cấp quyền tức thì.',
    highlights: ['Hỗ trợ VietQR, VNPay, MoMo, ZaloPay, Chuyển khoản & Stripe', 'Signed URL tải xuống có thời hạn & watermark cá nhân hóa', 'Tự động cấp/thu hồi quyền theo thời hạn dịch vụ'],
  },
  creator: {
    title: 'Content Creator Marketplace',
    phase: 'Giai đoạn 10',
    status: 'PLANNED',
    description: 'Cho phép giáo viên mở cửa hàng cá nhân, đăng bán học liệu qua kiểm duyệt 10 bước và đối soát hoa hồng.',
    highlights: ['Trang cửa hàng cá nhân, hồ sơ tác giả & thống kê doanh thu', 'Xác nhận bản quyền, kiểm duyệt Admin & đối soát rút tiền'],
  },
  about: {
    title: 'Giới thiệu về EduSpace (vhhedu.tech)',
    phase: 'Giai đoạn 1',
    status: 'READY',
    description: 'Nền tảng Modern Education SaaS toàn diện dành cho giáo viên, học sinh, phụ huynh và nhà trường Việt Nam.',
    highlights: ['Kiến trúc Modular Monolith mở rộng linh hoạt', 'Tiếng Việt mặc định, hỗ trợ Tiếng Anh và chuẩn WCAG 2.2 AA', 'Mọi tính năng đều xây dựng trên CSDL & phân quyền thực tế'],
  },
  contact: {
    title: 'Liên hệ & Tư vấn Gói Trường học',
    phase: 'Giai đoạn 1',
    status: 'READY',
    description: 'Kết nối với đội ngũ EduSpace để tư vấn triển khai cho trường học, trung tâm hoặc hợp tác Content Creator.',
    highlights: ['Email hỗ trợ: support@vhhedu.tech', 'Hotline: 1900 6868', 'Domain chính thức: https://vhhedu.tech'],
  },
  help: {
    title: 'Trung tâm Trợ giúp & Chính sách Pháp lý',
    phase: 'Giai đoạn 1',
    status: 'READY',
    description: 'Hướng dẫn sử dụng, chính sách bảo mật dữ liệu học sinh, điều khoản sử dụng, thanh toán và hoàn tiền.',
    highlights: ['Chính sách bảo mật: mã hóa HTTPS, băm mật khẩu scrypt, cô lập dữ liệu học sinh', 'Chính sách thanh toán: 100% xác minh webhook phía máy chủ', 'Chính sách hoàn tiền & hỗ trợ bản quyền minh bạch'],
  },
};

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const meta = MODULE_META[slug];
  if (!meta) notFound();

  const user = await getCurrentUser();
  const [plans, posts, resources] = await Promise.all([
    slug === 'pricing' ? db.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }) : [],
    slug === 'blog' ? db.post.findMany({ where: { status: 'PUBLISHED' }, orderBy: { publishedAt: 'desc' }, take: 10 }) : [],
    slug === 'resources' ? db.resource.findMany({ where: { visibility: 'PUBLIC' }, orderBy: { createdAt: 'desc' }, take: 9 }) : [],
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={meta.status === 'READY' ? 'success' : meta.status === 'IN_PROGRESS' ? 'primary' : 'accent'}>
              {meta.status === 'READY'
                ? 'Đã hoạt động'
                : meta.status === 'IN_PROGRESS'
                ? `Đang triển khai (${meta.phase})`
                : `Theo lộ trình ${meta.phase}`}
            </Badge>
            <Badge variant="neutral">vhhedu.tech</Badge>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-ink">{meta.title}</h1>
          <p className="max-w-3xl text-base text-muted">{meta.description}</p>
        </div>

        <Card className="mb-8">
          <h2 className="font-display text-base font-bold text-ink">Phạm vi chức năng & Tiêu chuẩn kỹ thuật</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {meta.highlights.map((h) => (
              <li key={h}>• {h}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/dashboard">
              <Button size="sm">Vào Dashboard làm việc</Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm">← Quay về Trang chủ</Button>
            </Link>
          </div>
        </Card>

        {slug === 'pricing' && plans.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <Card key={p.id} className={p.isHighlighted ? 'border-2 border-primary' : ''}>
                <h3 className="font-display text-lg font-bold text-ink">{p.nameVi}</h3>
                <p className="mt-2 font-display text-2xl font-extrabold text-primary">
                  {p.isCustom ? 'Liên hệ' : formatVnd(p.priceMonthly)}
                </p>
                <p className="mt-2 text-xs text-muted">{p.descriptionVi}</p>
                <p className="mt-3 text-xs text-ink">
                  AI Credit: <strong>{p.isCustom ? 'Tùy chỉnh' : formatNumber(p.aiCreditsMonth)}</strong> / tháng
                </p>
              </Card>
            ))}
          </div>
        )}

        {slug === 'blog' && posts.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {posts.map((post) => (
              <Card key={post.id}>
                <Badge variant="primary">Bài viết đã xuất bản</Badge>
                <h3 className="mt-2 font-display text-lg font-bold text-ink">{post.titleVi}</h3>
                <p className="mt-1.5 text-sm text-muted">{post.excerptVi}</p>
                <p className="mt-3 text-xs text-muted">{formatNumber(post.viewCount)} lượt xem</p>
              </Card>
            ))}
          </div>
        )}

        {slug === 'resources' && resources.length > 0 && (
          <div className="grid gap-5 md:grid-cols-3">
            {resources.map((r) => (
              <Card key={r.id}>
                <div className="mb-2 flex gap-1.5">
                  <Badge variant="primary">{r.subject}</Badge>
                  <Badge variant="neutral">{r.gradeLevel}</Badge>
                </div>
                <h3 className="font-display text-base font-bold text-ink">{r.title}</h3>
                <p className="mt-1 text-xs text-muted">{r.description}</p>
                <p className="mt-3 text-xs font-semibold text-primary">
                  {r.isFree ? 'Miễn phí' : formatVnd(r.priceVnd)} · {r.fileFormat}
                </p>
              </Card>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
