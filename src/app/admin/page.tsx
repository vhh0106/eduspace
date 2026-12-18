import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { getBranding } from '@/lib/branding';
import { getExternalIntegrationsStatus } from '@/lib/adapters';
import { WorkspaceShell, type NavGroup } from '@/components/layout/WorkspaceShell';
import { AdminDashboardClient } from '@/modules/admin/AdminDashboardClient';
import { extractZaloPhoneFromNote } from '@/modules/ecommerce/zalo-helper';

export const dynamic = 'force-dynamic';

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Vận hành & Doanh thu',
    items: [
      { href: '/admin?tab=overview', label: 'Tổng quan & Kiểm tra API' },
      { href: '/admin?tab=products', label: 'Quản lý Sản phẩm & Cửa hàng' },
      { href: '/admin?tab=orders', label: 'Đơn hàng & Thanh toán' },
      { href: '/admin?tab=coupons', label: 'Mã giảm giá & Flash Sale' },
      { href: '/admin?tab=email', label: 'Email & Bản tin (Resend)' },
      { href: '/admin?tab=cost-guard', label: 'Bảo vệ 0đ & Quản lý Data' },
    ],
  },
  {
    label: 'Người dùng & Phân quyền',
    items: [
      { href: '/admin?tab=users', label: 'Người dùng, RBAC & AI Credit' },
      { href: '/creator', label: 'Duyệt Creator & Rút tiền' },
      { href: '/help', label: 'Phiếu Hỗ trợ Khách hàng' },
    ],
  },
  {
    label: 'Nội dung & Cấu hình',
    items: [
      { href: '/admin/blog', label: 'Quản lý Blog & Bình luận' },
      { href: '/admin?tab=landing', label: 'Landing Page CMS' },
      { href: '/admin?tab=branding', label: 'White-label Branding' },
      { href: '/admin?tab=audit', label: 'Nhật ký Audit Log' },
    ],
  },
];

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!hasPermission(user.permissions, 'admin:access')) {
    redirect('/dashboard');
  }

  const [
    branding,
    sections,
    users,
    products,
    orders,
    coupons,
    subscribers,
    auditLogs,
    totalUsers,
    activePlans,
    totalResources,
    totalClassrooms,
    totalPosts,
    paidRevenueAgg,
    pendingOrdersCount,
  ] = await Promise.all([
    getBranding(),
    db.landingSection.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: {
        userRoles: { include: { role: true } },
        creditWallet: true,
        subscriptions: { where: { status: 'ACTIVE' }, take: 1, include: { plan: true } },
      },
    }),
    db.product.findMany({
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    }),
    db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { email: true, fullName: true } },
        items: true,
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
        coupon: { select: { code: true } },
        accountStocks: { select: { credential: true }, orderBy: { deliveredAt: 'asc' } },
      },
    }),
    db.coupon.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.newsletterSubscriber.findMany({
      orderBy: { subscribedAt: 'desc' },
      take: 100,
    }),
    db.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: { actor: { select: { email: true } } },
    }),
    db.user.count({ where: { deletedAt: null } }),
    db.subscription.count({ where: { status: 'ACTIVE' } }),
    db.resource.count({ where: { visibility: 'PUBLIC' } }),
    db.classroom.count({ where: { isArchived: false } }),
    db.post.count(),
    db.order.aggregate({
      where: { status: 'PAID' },
      _sum: { totalVnd: true },
    }),
    db.order.count({ where: { status: 'PENDING' } }),
  ]);

  const paymentSummary = {
    bankId: process.env.VIETQR_BANK_ID || '',
    accountNo: process.env.VIETQR_ACCOUNT_NO || '',
    accountName: process.env.VIETQR_ACCOUNT_NAME || '',
    sepayConfigured: Boolean(process.env.SEPAY_API_KEY),
    emailFrom: process.env.EMAIL_FROM || 'EduSpace <no-reply@vhhedu.tech>',
    r2PublicUrl: process.env.R2_PUBLIC_URL || '',
    appUrl: (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://www.vhhedu.tech').replace(/\/$/, ''),
  };

  return (
    <WorkspaceShell
      user={user}
      title="Admin Center — Quản trị Thương mại & Hệ thống"
      subtitle="Sản phẩm · Đơn hàng · Thanh toán VietQR · Email Resend · Người dùng · Landing CMS"
      groups={ADMIN_NAV_GROUPS}
    >
      <Suspense
        fallback={
          <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
            Đang tải bảng điều khiển quản trị...
          </div>
        }
      >
        <AdminDashboardClient
          adminEmail={user.email}
          kpis={{
            totalUsers,
            activePlans,
            totalResources,
            totalClassrooms,
            totalPosts,
            totalProducts: products.length,
            totalRevenueVnd: paidRevenueAgg._sum.totalVnd ?? 0,
            pendingOrdersCount,
            totalSubscribers: subscribers.length,
          }}
          paymentSummary={paymentSummary}
          initialBranding={branding}
          initialSections={sections}
          initialUsers={users.map((u) => ({
            id: u.id,
            email: u.email,
            fullName: u.fullName,
            status: u.status,
            isSampleData: u.isSampleData,
            roles: u.userRoles.map((ur) => ur.role.code),
            creditBalance: u.creditWallet?.balance ?? 0,
            planTier: u.subscriptions[0]?.plan.tier ?? 'FREE',
          }))}
          initialProducts={products.map((p) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            summary: p.summary,
            description: p.description || '',
            productType: p.productType as 'DIGITAL' | 'BUNDLE' | 'CREDIT_PACK' | 'PLAN',
            categoryName: p.categoryName,
            priceVnd: p.priceVnd,
            salePriceVnd: p.salePriceVnd,
            creditGrant: p.creditGrant,
            planTierGrant: p.planTierGrant,
            fileKey: p.fileKey || '',
            fileVersion: p.fileVersion,
            maxDownloads: p.maxDownloads,
            soldCount: p.soldCount,
            isFlashSale: p.isFlashSale,
            isFeatured: p.isFeatured,
          }))}
          initialOrders={orders.map((o) => ({
            id: o.id,
            orderCode: o.orderCode,
            customerName: o.user.fullName,
            customerEmail: o.user.email,
            itemsSummary: o.items.map((it) => `${it.productTitle} (×${it.quantity})`).join(', '),
            couponCode: o.coupon?.code || null,
            note: o.note || null,
            zaloPhone: extractZaloPhoneFromNote(o.note),
            deliveredCredentials: o.accountStocks.map((a) => a.credential),
            totalVnd: o.totalVnd,
            status: o.status,
            paymentProvider: o.payments[0]?.provider || 'VIETQR',
            providerTxId: o.payments[0]?.providerTxId || null,
            createdAt: o.createdAt.toISOString().replace('T', ' ').slice(0, 16),
          }))}
          initialCoupons={coupons.map((c) => ({
            id: c.id,
            code: c.code,
            description: c.description || '',
            discountType: c.discountType,
            value: c.value,
            minOrderVnd: c.minOrderVnd,
            maxDiscount: c.maxDiscount,
            usageLimit: c.usageLimit,
            usedCount: c.usedCount,
            isActive: c.isActive,
            expiresAt: c.expiresAt ? c.expiresAt.toISOString().slice(0, 10) : null,
          }))}
          initialSubscribers={subscribers.map((s) => ({
            id: s.id,
            email: s.email,
            locale: s.locale,
            subscribedAt: s.subscribedAt.toISOString().replace('T', ' ').slice(0, 16),
          }))}
          auditLogs={auditLogs.map((a) => ({
            id: a.id,
            action: a.action,
            targetType: a.targetType,
            actorEmail: a.actor?.email || 'Hệ thống',
            createdAt: a.createdAt.toISOString().replace('T', ' ').slice(0, 19),
          }))}
          integrations={getExternalIntegrationsStatus()}
        />
      </Suspense>
    </WorkspaceShell>
  );
}
