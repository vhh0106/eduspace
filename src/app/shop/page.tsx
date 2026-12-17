import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ShopClient } from '@/modules/ecommerce/ShopClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cửa hàng Học liệu Số & Gói Thành viên',
  description: 'Mua học liệu số, combo template, nâng cấp gói Basic/Pro và nạp AI Credit trên EduSpace.',
};

export default async function ShopPage() {
  const [user, products] = await Promise.all([
    getCurrentUser(),
    db.product.findMany({ orderBy: [{ isFeatured: 'desc' }, { soldCount: 'desc' }] }),
  ]);

  const cartCount = user
    ? await db.cartItem.count({ where: { cart: { userId: user.id } } })
    : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <ShopClient products={products} isLoggedIn={Boolean(user)} cartCount={cartCount} />
      </main>
      <SiteFooter />
    </div>
  );
}
