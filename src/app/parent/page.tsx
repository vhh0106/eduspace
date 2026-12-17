import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { ParentPortalClient } from '@/modules/classrooms/ParentPortalClient';

export const dynamic = 'force-dynamic';

export default async function ParentPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <WorkspaceShell
      user={user}
      title="Cổng Phụ huynh"
      subtitle="Theo dõi chuyên cần, bảng điểm, bài tập và khen thưởng thực tế của con"
      groups={[
        {
          label: 'Phụ huynh',
          items: [
            { href: '/parent', label: 'Báo cáo học tập của con' },
            { href: '/dashboard/profile', label: 'Hồ sơ cá nhân' },
          ],
        },
      ]}
    >
      <ParentPortalClient />
    </WorkspaceShell>
  );
}
