import React from 'react';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ExamStudioClient } from '@/modules/eduai/ExamStudioClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Studio Đề 7991, Giáo án 4 Thông tư, Slide PowerPoint & Hồ sơ Chuyên môn',
  description:
    'Tạo Đề kiểm tra 5 phần chuẩn CV 7991 kèm Kiểm định 12 tiêu chí, Giáo án tích hợp NLS (TT 02/2025) • ATM (CV 6206) • AI (QĐ 2422) • GDQP&AN (TT 08/2024), xuất PowerPoint .pptx, Nhận xét hàng loạt Excel & Phân tích phổ điểm.',
};

export default async function ExamStudioPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <ExamStudioClient
          isLoggedIn={Boolean(user)}
          initialCredits={user?.creditBalance ?? 0}
          defaultTeacherName={user?.fullName || ''}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
