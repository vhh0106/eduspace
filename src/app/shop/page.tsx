import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ShopClient } from '@/modules/ecommerce/ShopClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cửa hàng Tài khoản AI & Phần mềm MMO — Giao Tự Động 24/7',
  description:
    'Chuyên cung cấp tài khoản ChatGPT Plus/Pro, Gemini Ultra X20, Veo3 Ultra, Perplexity Pro, Kling AI, CapCut Pro, Adobe Full App, Coursera, Quizlet, VPN giá sỉ MMO — quét VietQR nhận ngay 24/7.',
};

export default async function ShopPage() {
  const [user, products, stockGroups] = await Promise.all([
    getCurrentUser(),
    db.product.findMany({
      where: { productType: { notIn: ['CREDIT_PACK', 'PLAN'] } },
      orderBy: [{ isFeatured: 'desc' }, { isFlashSale: 'desc' }, { soldCount: 'desc' }, { priceVnd: 'asc' }],
    }),
    db.accountStock.groupBy({
      by: ['productId'],
      where: { status: 'AVAILABLE' },
      _count: { _all: true },
    }),
  ]);

  const stockMap = new Map(stockGroups.map((g) => [g.productId, g._count._all]));
  const cartCount = user
    ? await db.cartItem.count({ where: { cart: { userId: user.id } } })
    : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null} />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <ShopClient
          products={products.map((p) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            summary: p.summary,
            productType: p.productType,
            categoryName: p.categoryName,
            deliveryMode: p.deliveryMode,
            durationLabel: p.durationLabel,
            warrantyLabel: p.warrantyLabel,
            bulkMinQty: p.bulkMinQty,
            bulkPriceVnd: p.bulkPriceVnd,
            priceVnd: p.priceVnd,
            salePriceVnd: p.salePriceVnd,
            availableStock: stockMap.get(p.id) ?? 0,
            soldCount: p.soldCount,
            ratingAvg: p.ratingAvg,
            isFlashSale: p.isFlashSale,
            isFeatured: p.isFeatured,
          }))}
          isLoggedIn={Boolean(user)}
          userEmail={user?.email ?? ''}
          cartCount={cartCount}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
