import React from 'react';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { BrandKitClient } from '@/modules/brand/BrandKitClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Bộ Nhận Diện Thương Hiệu & Brand Guidelines',
  description:
    'Hệ thống nhận diện thương hiệu chính thức của EduSpace (vhhedu.tech): Logo vector SVG, Bảng màu chuẩn WCAG 2.2 AA, Bộ 3 Font tiếng Việt và Tài nguyên chia sẻ.',
};

export default async function BrandPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <BrandKitClient />
      </main>
      <SiteFooter />
    </div>
  );
}
