import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { CreatorStudioClient } from '@/modules/creator/CreatorStudioClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Creator Studio — Bán Học liệu & Đối soát Doanh thu',
  description: 'Đăng ký Content Creator, đăng bán học liệu số, theo dõi hoa hồng 80% và gửi yêu cầu rút tiền minh bạch.',
};

export default async function CreatorPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <WorkspaceShell
      user={user}
      title="Creator Studio"
      subtitle="Quản lý cửa hàng học liệu cá nhân, kiểm duyệt sản phẩm, hoa hồng & đối soát rút tiền"
      groups={[
        {
          label: 'Creator Marketplace',
          items: [
            { href: '/creator', label: 'Bảng điều khiển Creator' },
            { href: '/shop', label: 'Cửa hàng EduSpace' },
            { href: '/community', label: 'Cộng đồng Giáo viên' },
          ],
        },
        {
          label: 'Không gian làm việc',
          items: [
            { href: '/teacher', label: 'Dashboard Giáo viên' },
            { href: '/resources', label: 'Kho học liệu số' },
            { href: '/design', label: 'Design Studio' },
          ],
        },
      ]}
    >
      <CreatorStudioClient />
    </WorkspaceShell>
  );
}
