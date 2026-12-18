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

  const [orders, deliveredAccounts, entitlements] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: { items: true },
    }),
    db.accountStock.findMany({
      where: { buyerId: user.id, status: 'SOLD' },
      orderBy: { deliveredAt: 'desc' },
      take: 100,
      include: {
        product: { select: { title: true, durationLabel: true, warrantyLabel: true } },
        order: { select: { orderCode: true } },
      },
    }),
    db.entitlement.findMany({
      where: { userId: user.id, revokedAt: null },
      orderBy: { grantedAt: 'desc' },
      include: { product: { select: { title: true } } },
    }),
  ]);

  return (
    <WorkspaceShell
      user={user}
      title="Tài khoản AI đã mua & Lịch sử Đơn hàng"
      subtitle="Nhận thông tin tài khoản bàn giao tự động 24/7, tra cứu bảo hành và theo dõi đơn nâng cấp chính chủ"
      groups={[
        {
          label: 'Cửa hàng AI & MMO',
          items: [
            { href: '/orders', label: 'Tài khoản đã mua & Đơn hàng' },
            { href: '/shop', label: 'Bảng giá Tài khoản AI' },
            { href: '/checkout', label: 'Giỏ hàng & Thanh toán' },
            { href: '/exam-studio', label: 'Studio Đề 7991 (Miễn phí)' },
          ],
        },
      ]}
    >
      <OrdersClient
        deliveredAccounts={deliveredAccounts.map((a) => ({
          id: a.id,
          orderCode: a.order?.orderCode || '—',
          productTitle: a.product.title,
          durationLabel: a.product.durationLabel || 'Theo gói',
          warrantyLabel: a.product.warrantyLabel || 'Bảo hành Full',
          credential: a.credential,
          deliveredAt: (a.deliveredAt || a.createdAt).toLocaleString('vi-VN'),
        }))}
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
          note: o.note,
          itemsSummary: o.items.map((i) => `${i.productTitle} (x${i.quantity})`).join(', '),
          createdAt: o.createdAt.toLocaleString('vi-VN'),
        }))}
      />
    </WorkspaceShell>
  );
}
