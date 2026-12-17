import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { getBranding } from '@/lib/branding';
import { getExternalIntegrationsStatus } from '@/lib/adapters';
import { WorkspaceShell, type NavGroup } from '@/components/layout/WorkspaceShell';
import { AdminDashboardClient } from '@/modules/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

const ADMIN_40_GROUPS: NavGroup[] = [
  {
    label: 'Tổng quan & Người dùng (01–06)',
    items: [
      { href: '/admin', label: '01. Tổng quan & 14 KPI' },
      { href: '/admin#users', label: '02–03. Người dùng & Phân quyền' },
      { href: '/admin#orgs', label: '04–06. Tổ chức, Lớp & Học sinh', badge: 'GĐ 8' },
    ],
  },
  {
    label: 'Nội dung & Học thuật (07–13)',
    items: [
      { href: '/admin/blog', label: '07–08. Quản lý Blog & Bình luận' },
      { href: '/resources', label: '09. Quản lý Học liệu' },
      { href: '/games', label: '10–11. Trò chơi & Bài tập', badge: 'GĐ 5–7' },
      { href: '/steam', label: '12–13. STEAM & Khóa học LMS', badge: 'GĐ 9' },
    ],
  },
  {
    label: 'Công cụ & AI (14–17)',
    items: [
      { href: '/tools', label: '14. Quản lý Công cụ' },
      { href: '/ai', label: '15–17. AI, Prompt & AI Credit', badge: 'GĐ 5' },
    ],
  },
  {
    label: 'Thương mại & Creator (18–26)',
    items: [
      { href: '/shop', label: '18–22. Sản phẩm, Đơn hàng & Gói', badge: 'GĐ 3' },
      { href: '/admin#marketplace', label: '23–26. Creator, Hoa hồng & Rút tiền', badge: 'GĐ 10' },
    ],
  },
  {
    label: 'CMS, Kiểm duyệt & Hệ thống (27–40)',
    items: [
      { href: '/admin#landing', label: '31–33. Landing CMS, Banner & SEO' },
      { href: '/admin#audit', label: '36–37. Báo cáo & Nhật ký Audit' },
      { href: '/admin#branding', label: '38–40. Branding, API & Sao lưu' },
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
    auditLogs,
    totalUsers,
    activePlans,
    totalResources,
    totalGames,
    totalClassrooms,
    totalPosts,
    totalNewsletter,
    totalAuditLogs,
  ] = await Promise.all([
    getBranding(),
    db.landingSection.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        userRoles: { include: { role: true } },
        creditWallet: true,
        subscriptions: { where: { status: 'ACTIVE' }, take: 1, include: { plan: true } },
      },
    }),
    db.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { email: true } } },
    }),
    db.user.count({ where: { deletedAt: null } }),
    db.subscription.count({ where: { status: 'ACTIVE' } }),
    db.resource.count({ where: { visibility: 'PUBLIC' } }),
    db.gameTemplate.count(),
    db.classroom.count({ where: { isArchived: false } }),
    db.post.count(),
    db.newsletterSubscriber.count(),
    db.auditLog.count(),
  ]);

  return (
    <WorkspaceShell
      user={user}
      title="Admin Dashboard — Quản trị Hệ sinh thái"
      subtitle="40 phân hệ vận hành · White-label Branding · Landing CMS · RBAC"
      groups={ADMIN_40_GROUPS}
    >
      <AdminDashboardClient
        kpis={{
          totalUsers,
          activePlans,
          totalResources,
          totalGames,
          totalClassrooms,
          totalPosts,
          totalNewsletter,
          totalAuditLogs,
        }}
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
        auditLogs={auditLogs.map((a) => ({
          id: a.id,
          action: a.action,
          targetType: a.targetType,
          actorEmail: a.actor?.email || 'Hệ thống',
          createdAt: a.createdAt.toISOString().replace('T', ' ').slice(0, 19),
        }))}
        integrations={getExternalIntegrationsStatus()}
      />
    </WorkspaceShell>
  );
}
