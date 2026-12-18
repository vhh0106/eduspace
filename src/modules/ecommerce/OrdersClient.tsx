'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, DataTable } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';
import { Copy, Download, Eye, EyeOff, KeyRound, ShoppingBag } from 'lucide-react';

interface DeliveredAccountView {
  id: string;
  orderCode: string;
  productTitle: string;
  durationLabel: string;
  warrantyLabel: string;
  credential: string;
  deliveredAt: string;
}

interface EntitlementView {
  id: string;
  productTitle: string;
  licenseKey: string;
  fileVersion: string;
  downloadCount: number;
  maxDownloads: number;
  grantedAt: string;
}

interface OrderView {
  id: string;
  orderCode: string;
  totalVnd: number;
  status: string;
  note: string | null;
  itemsSummary: string;
  createdAt: string;
}

export function OrdersClient({
  deliveredAccounts,
  initialEntitlements,
  orders,
}: {
  deliveredAccounts: DeliveredAccountView[];
  initialEntitlements: EntitlementView[];
  orders: OrderView[];
}) {
  const { toast } = useApp();
  const [entitlements, setEntitlements] = useState(initialEntitlements);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const copyCredential = (text: string) => {
    navigator.clipboard?.writeText(text);
    toast({ title: 'Đã sao chép thông tin tài khoản!', variant: 'success' });
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownload = async (ent: EntitlementView) => {
    setDownloadingId(ent.id);
    try {
      const res = await fetch(`/api/v1/downloads/${ent.id}`);
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tải xuống', description: json.error?.message, variant: 'error' });
        return;
      }
      setEntitlements((prev) =>
        prev.map((e) => (e.id === ent.id ? { ...e, downloadCount: e.downloadCount + 1 } : e))
      );
      toast({
        title: `Đã cấp quyền tải (${json.data.storageMode})`,
        description: `Còn ${json.data.downloadsRemaining} lượt tải.`,
        variant: 'success',
      });
      if (json.data.downloadUrl) {
        window.open(json.data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Quick Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold text-muted">Tài khoản AI &amp; Key đã nhận</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-primary tabular-nums">
            {deliveredAccounts.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-muted">Tổng đơn hàng đã đặt</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">{orders.length}</p>
        </Card>
        <Card className="flex flex-col justify-between border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Công cụ Giáo dục &amp; AI</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
              Miễn phí 100%
            </p>
          </div>
          <Link href="/shop" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <ShoppingBag className="h-3.5 w-3.5" /> Mua thêm tài khoản AI giá sỉ →
          </Link>
        </Card>
      </div>

      {/* Auto-Delivered MMO Accounts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <KeyRound className="h-5 w-5 text-primary" /> Tài khoản AI &amp; Mã kích hoạt đã bàn giao
          </h2>
          <Link href="/shop">
            <Button size="sm" variant="outline">Mua thêm gói mới</Button>
          </Link>
        </div>

        <DataTable
          data={deliveredAccounts}
          emptyTitle="Chưa có tài khoản nào được bàn giao. Khám phá bảng giá ChatGPT, Gemini Ultra, CapCut, Adobe tại /shop!"
          columns={[
            {
              key: 'product',
              header: 'Gói tài khoản',
              render: (a) => (
                <div>
                  <p className="font-bold text-ink">{a.productTitle}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="neutral">{a.durationLabel}</Badge>
                    <Badge variant="success">{a.warrantyLabel}</Badge>
                    <code className="text-[11px] font-semibold text-primary">{a.orderCode}</code>
                  </div>
                </div>
              ),
            },
            {
              key: 'credential',
              header: 'Thông tin đăng nhập / Key',
              render: (a) => {
                const shown = Boolean(revealedIds[a.id]);
                return (
                  <div className="flex max-w-md items-center gap-1.5">
                    <code className="block flex-1 truncate rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink">
                      {shown ? a.credential : '••••••••••••••••••••••••••••'}
                    </code>
                    <button
                      type="button"
                      onClick={() => toggleReveal(a.id)}
                      className="rounded-lg border border-border p-1.5 text-muted hover:text-ink"
                      title={shown ? 'Ẩn' : 'Hiện tài khoản'}
                    >
                      {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <Button size="sm" onClick={() => copyCredential(a.credential)}>
                      <Copy className="h-3.5 w-3.5" /> Chép
                    </Button>
                  </div>
                );
              },
            },
            {
              key: 'time',
              header: 'Thời gian giao',
              render: (a) => <span className="text-xs text-muted">{a.deliveredAt}</span>,
            },
          ]}
        />
      </section>

      {/* Order History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Lịch sử Đơn hàng &amp; Trạng thái</h2>
        <DataTable
          data={orders}
          emptyTitle="Chưa có đơn hàng nào"
          columns={[
            { key: 'code', header: 'Mã đơn', render: (o) => <code className="font-bold text-primary">{o.orderCode}</code> },
            {
              key: 'items',
              header: 'Sản phẩm & Ghi chú nâng cấp',
              render: (o) => (
                <div>
                  <p className="text-sm font-medium text-ink">{o.itemsSummary}</p>
                  {o.note && <p className="mt-0.5 text-xs text-muted">Ghi chú: {o.note}</p>}
                </div>
              ),
            },
            { key: 'total', header: 'Tổng tiền', render: (o) => <span className="font-bold text-ink">{formatVnd(o.totalVnd)}</span> },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (o) => (
                <Badge variant={o.status === 'PAID' ? 'success' : o.status === 'PENDING' ? 'accent' : 'danger'}>
                  {o.status === 'PAID' ? 'Đã thanh toán' : o.status === 'PENDING' ? 'Chờ thanh toán' : o.status}
                </Badge>
              ),
            },
            { key: 'date', header: 'Ngày tạo', render: (o) => <span className="text-xs text-muted">{o.createdAt}</span> },
          ]}
        />
      </section>

      {/* Digital File Entitlements (only render when user has digital file downloads) */}
      {entitlements.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">Học liệu Số &amp; Tệp tải xuống</h2>
          <DataTable
            data={entitlements}
            emptyTitle="Chưa có tệp tải xuống"
            columns={[
              {
                key: 'product',
                header: 'Sản phẩm số',
                render: (e) => (
                  <div>
                    <p className="font-semibold text-ink">{e.productTitle}</p>
                    <p className="text-xs text-muted">v{e.fileVersion} · Cấp ngày {e.grantedAt}</p>
                  </div>
                ),
              },
              {
                key: 'license',
                header: 'Mã giấy phép',
                render: (e) => <Badge variant="primary">{e.licenseKey}</Badge>,
              },
              {
                key: 'action',
                header: 'Tải xuống',
                render: (e) => (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={downloadingId === e.id}
                    disabled={e.downloadCount >= e.maxDownloads}
                    onClick={() => handleDownload(e)}
                  >
                    <Download className="h-3.5 w-3.5" /> Tải ({e.downloadCount}/{e.maxDownloads})
                  </Button>
                ),
              },
            ]}
          />
        </section>
      )}
    </div>
  );
}
