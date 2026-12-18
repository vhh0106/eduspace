import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check, LifeBuoy, Mail, Phone, ShieldCheck } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const STATIC_PAGES: Record<
  string,
  { title: string; subtitle: string; badge: string }
> = {
  pricing: {
    title: 'Bảng giá Gói thành viên EduSpace',
    subtitle: 'Minh bạch, linh hoạt theo nhu cầu giáo viên và nhà trường — nâng cấp tức thì qua VietQR.',
    badge: 'Bảng giá chính thức',
  },
  about: {
    title: 'Về EduSpace (vhhedu.tech)',
    subtitle: 'Hệ sinh thái giáo dục số hiện đại giúp giáo viên tiết kiệm 70% thời gian chuẩn bị bài giảng và tạo lớp học sinh động.',
    badge: 'Sứ mệnh Giáo dục',
  },
  contact: {
    title: 'Liên hệ & Triển khai Trường học',
    subtitle: 'Kết nối trực tiếp với đội ngũ EduSpace để tư vấn gói School, hợp tác Creator hoặc hỗ trợ kỹ thuật.',
    badge: 'Hỗ trợ trực tiếp',
  },
};

export default async function StaticModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const pageMeta = STATIC_PAGES[slug];
  if (!pageMeta) notFound();

  const [user, plans] = await Promise.all([
    getCurrentUser(),
    slug === 'pricing'
      ? db.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })
      : Promise.resolve([]),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-3 text-center">
          <Badge variant="primary">{pageMeta.badge}</Badge>
          <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">{pageMeta.title}</h1>
          <p className="mx-auto max-w-2xl text-sm text-muted sm:text-base">{pageMeta.subtitle}</p>
        </div>

        {slug === 'pricing' && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <Card
                key={p.id}
                className={`flex flex-col justify-between gap-6 ${
                  p.isHighlighted ? 'border-2 border-primary shadow-elevated ring-2 ring-primary/15' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-extrabold text-ink">{p.nameVi}</h2>
                    {p.isHighlighted && <Badge variant="primary">Phổ biến nhất</Badge>}
                  </div>
                  <p className="font-display text-3xl font-extrabold text-primary">
                    {p.isCustom ? 'Liên hệ' : formatVnd(p.priceMonthly)}
                    {!p.isCustom && <span className="text-xs font-medium text-muted">/tháng</span>}
                  </p>
                  <p className="text-xs text-muted">{p.descriptionVi}</p>
                  <ul className="space-y-2 border-t border-border pt-3 text-xs text-ink">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-success" />
                      <strong>{p.isCustom ? 'Tùy chỉnh' : formatNumber(p.aiCreditsMonth)}</strong> AI Credit / tháng
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-success" />
                      Tối đa <strong>{p.isCustom ? 'Không giới hạn' : p.maxClassrooms}</strong> lớp học
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-success" />
                      Lưu trữ <strong>{p.isCustom ? 'Tùy chỉnh' : `${p.storageLimitMb >= 1024 ? `${Math.round(p.storageLimitMb / 1024)} GB` : `${p.storageLimitMb} MB`}`}</strong>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-success" />
                      Đầy đủ AI Studio, Trộn đề, Lớp học & Trò chơi PIN
                    </li>
                  </ul>
                </div>

                <Link href={p.isCustom ? '/help' : p.priceMonthly === 0 ? '/register' : '/shop'}>
                  <Button className="w-full" variant={p.isHighlighted ? 'primary' : 'outline'}>
                    {p.isCustom ? 'Liên hệ tư vấn' : p.priceMonthly === 0 ? 'Bắt đầu miễn phí' : 'Nâng cấp ngay'}
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        )}

        {slug === 'about' && (
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="space-y-2">
              <Badge variant="primary">Tập trung vào Giáo viên</Badge>
              <h2 className="font-display text-lg font-bold text-ink">Đơn giản nhưng mạnh mẽ</h2>
              <p className="text-sm text-muted">
                Mọi công cụ từ soạn giáo án CV 5512, tạo & trộn đề CV 7991 đến màn hình lớp học đều thiết kế tối ưu cho giáo viên Việt Nam, thao tác chỉ 2–3 bước là có thành phẩm in ấn được ngay.
              </p>
            </Card>
            <Card className="space-y-2">
              <Badge variant="success">An toàn Trẻ em</Badge>
              <h2 className="font-display text-lg font-bold text-ink">Học tập tích cực & Riêng tư</h2>
              <p className="text-sm text-muted">
                Không công khai điểm thấp hay bảng xếp hạng gây áp lực; triển lãm STEAM lọc dữ liệu cá nhân và kiểm duyệt trước khi hiển thị; phụ huynh chỉ xem đúng học sinh đã xác minh.
              </p>
            </Card>
            <Card className="space-y-2">
              <Badge variant="secondary">Vận hành Thực tế</Badge>
              <h2 className="font-display text-lg font-bold text-ink">Hạ tầng chuẩn Production</h2>
              <p className="text-sm text-muted">
                Vận hành trên Next.js 15, Neon PostgreSQL, Google Gemini AI, Cloudflare R2 và thanh toán xác minh phía máy chủ với phân quyền 10 vai trò chặt chẽ.
              </p>
            </Card>
          </div>
        )}

        {slug === 'contact' && (
          <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
            <Card className="space-y-4">
              <h2 className="font-display text-lg font-bold text-ink">Thông tin liên hệ chính thức</h2>
              <div className="space-y-3 text-sm text-muted">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-primary" />
                  <span>Email hỗ trợ: <strong className="text-ink">no-reply@vhhedu.tech</strong></span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-primary" />
                  <span>Hotline tư vấn: <strong className="text-ink">1900 6868</strong></span>
                </p>
                <p className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  <span>Website chính thức: <strong className="text-ink">https://www.vhhedu.tech</strong></span>
                </p>
              </div>
            </Card>
            <Card className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink">Gửi yêu cầu hỗ trợ & Tư vấn gói School</h2>
                <p className="text-sm text-muted">
                  Tạo phiếu yêu cầu trực tuyến tại Trung tâm Trợ giúp để đội ngũ kỹ thuật và tư vấn phản hồi theo mã theo dõi minh bạch.
                </p>
              </div>
              <Link href="/help">
                <Button className="w-full">
                  <LifeBuoy className="h-4 w-4" />
                  Mở Trung tâm Trợ giúp & Gửi yêu cầu
                </Button>
              </Link>
            </Card>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
