import React from 'react';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ClassroomScreenClient } from '@/modules/classroom/ClassroomScreenClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '30 Tiện ích Lớp học & Classroom Screen',
  description: 'Vòng quay may mắn, chọn học sinh ngẫu nhiên, chia nhóm, đồng hồ đếm ngược, bảng trắng tương tác, đo độ ồn và điểm danh QR.',
};

export default async function ClassroomScreenPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ClassroomScreenClient />
      </main>
      <SiteFooter />
    </div>
  );
}
