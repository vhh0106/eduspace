import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { TeacherDashboardClient, type WidgetConfig } from '@/modules/dashboard/TeacherDashboardClient';

export const dynamic = 'force-dynamic';

export default async function TeacherPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [classrooms, recentResources, layout] = await Promise.all([
    db.classroom.findMany({
      where: { teacherId: user.id, isArchived: false },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    db.resource.findMany({
      where: { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    db.dashboardLayout.findUnique({
      where: { userId_roleScope: { userId: user.id, roleScope: 'TEACHER' } },
    }),
  ]);

  const groups = [
    {
      label: 'Không gian Giáo viên',
      items: [
        { href: '/teacher', label: 'Tổng quan Dashboard' },
        { href: '/teacher/classes', label: 'Quản lý Lớp học' },
        { href: '/exam-studio', label: 'Studio Đề 7991 & AI', badge: `${user.creditBalance} AI` },
        { href: '/documents', label: 'Trộn Đề & PDF Pro' },
        { href: '/ai', label: 'Flashcard & Phiếu Tự Chấm' },
        { href: '/design', label: 'Design Studio' },
        { href: '/classroom-screen', label: 'Classroom Screen Pro' },
      ],
    },
    {
      label: 'Học thuật & Nội dung',
      items: [
        { href: '/resources', label: 'Kho học liệu số' },
        { href: '/games', label: 'Game Arena & PIN' },
        { href: '/steam', label: 'STEAM Hub' },
        { href: '/courses', label: 'Khóa học LMS' },
        { href: '/creator', label: 'Creator Studio' },
        { href: '/community', label: 'Cộng đồng Giáo viên' },
      ],
    },
    {
      label: 'Tài khoản',
      items: [
        { href: '/dashboard/profile', label: 'Hồ sơ cá nhân' },
        ...(user.permissions.includes('admin:access')
          ? [{ href: '/admin', label: 'Trang Quản trị Admin', badge: 'Admin' }]
          : []),
      ],
    },
  ];

  return (
    <WorkspaceShell
      user={user}
      title="Dashboard Giáo viên"
      subtitle="Công cụ giảng dạy, AI, lớp học và học liệu số"
      groups={groups}
    >
      <TeacherDashboardClient
        fullName={user.fullName}
        planNameVi={user.planNameVi}
        creditBalance={user.creditBalance}
        storageUsedMb={user.storageUsedMb}
        storageLimitMb={user.storageLimitMb}
        classrooms={classrooms}
        recentResources={recentResources}
        initialWidgets={(layout?.widgets as WidgetConfig[] | null) ?? null}
      />
    </WorkspaceShell>
  );
}
