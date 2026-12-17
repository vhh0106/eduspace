import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { OrdersClient } from '@/modules/ecommerce/OrdersClient';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [orders, entitlements, wallet] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { items: true },
    }),
    db.entitlement.findMany({
      where: { userId: user.id, revokedAt: null },
      orderBy: { grantedAt: 'desc' },
      include: { product: { select: { title: true } } },
    }),
    db.creditWallet.findUnique({
      where: { userId: user.id },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 30 } },
    }),
  ]);

  return (
    <WorkspaceShell
      user={user}
      title="Đơn hàng, Thư viện Số & Gói Thành viên"
      subtitle="Quản lý hóa đơn, giấy phép tải học liệu và sổ cái AI Credit"
      groups={[
        {
          label: 'Thương mại & Gói cước',
          items: [
            { href: '/orders', label: 'Đơn hàng & Thư viện đã mua' },
            { href: '/shop', label: 'Cửa hàng EduSpace' },
            { href: '/checkout', label: 'Giỏ hàng & Thanh toán' },
            { href: '/dashboard', label: 'Quay lại Dashboard' },
          ],
        },
      ]}
    >
      <OrdersClient
        planNameVi={user.planNameVi}
        creditBalance={user.creditBalance}
        initialEntitlements={entitlements.map((e) => ({
          id: e.id,
          productTitle: e.product.title,
          licenseKey: e.licenseKey,
          fileVersion: e.fileVersion,
          downloadCount: e.downloadCount,
          maxDownloads: e.maxDownloads,
          grantedAt: e.grantedAt.toLocaleDateString('vi-VN'),
        }))}
        orders={orders.map((o) => ({
          id: o.id,
          orderCode: o.orderCode,
          totalVnd: o.totalVnd,
          status: o.status,
          itemsSummary: o.items.map((i) => `${i.productTitle} (x${i.quantity})`).join(', '),
          createdAt: o.createdAt.toLocaleString('vi-VN'),
        }))}
        creditTxs={(wallet?.transactions ?? []).map((t) => ({
          id: t.id,
          type: t.type,
          amount: t.amount,
          balanceAfter: t.balanceAfter,
          reason: t.reason,
          createdAt: t.createdAt.toLocaleString('vi-VN'),
        }))}
      />
    </WorkspaceShell>
  );
}
