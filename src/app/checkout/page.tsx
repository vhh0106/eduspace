import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getEffectiveUnitPrice } from '@/modules/ecommerce/billing';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CheckoutClient } from '@/modules/ecommerce/CheckoutClient';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const cart = await db.cart.findUnique({
    where: { userId: user.id },
    include: {
      items: {
        orderBy: { addedAt: 'desc' },
        include: { product: true },
      },
    },
  });

  const initialItems = (cart?.items ?? []).map((it) => {
    const unit = getEffectiveUnitPrice(it.product, it.quantity);
    return {
      id: it.id,
      productId: it.productId,
      title: it.product.title,
      productType: it.product.productType,
      unitPriceVnd: unit,
      quantity: it.quantity,
      lineTotalVnd: unit * it.quantity,
    };
  });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={{ fullName: user.fullName, email: user.email, roles: user.roles }} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <CheckoutClient initialItems={initialItems} />
      </main>
      <SiteFooter />
    </div>
  );
}
