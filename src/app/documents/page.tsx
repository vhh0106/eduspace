import React from 'react';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DocumentsHubClient } from '@/modules/documents/DocumentsHubClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '19 Công cụ Xử lý Tài liệu & Trộn đề Kiểm tra',
  description: 'Trộn nhiều mã đề kiểm tra, gộp/tách PDF, bảng điểm Excel chuẩn Thông tư 22, giấy khen hàng loạt và Mail Merge.',
};

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <DocumentsHubClient />
      </main>
      <SiteFooter />
    </div>
  );
}
