import React from 'react';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HelpCenterClient } from '@/modules/extensions/HelpCenterClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Trung tâm Trợ giúp & Hỗ trợ Khách hàng',
  description: 'Câu hỏi thường gặp, hướng dẫn sử dụng EduSpace và gửi yêu cầu hỗ trợ kỹ thuật trực tuyến.',
};

export default async function HelpPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <HelpCenterClient user={user ? { fullName: user.fullName, email: user.email } : null} />
      </main>
      <SiteFooter />
    </div>
  );
}
