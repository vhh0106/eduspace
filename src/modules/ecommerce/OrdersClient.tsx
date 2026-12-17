'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, DataTable } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';
import { Download, KeyRound, Sparkles } from 'lucide-react';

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
  itemsSummary: string;
  createdAt: string;
}

interface CreditTxView {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export function OrdersClient({
  planNameVi,
  creditBalance,
  initialEntitlements,
  orders,
  creditTxs,
}: {
  planNameVi: string;
  creditBalance: number;
  initialEntitlements: EntitlementView[];
  orders: OrderView[];
  creditTxs: CreditTxView[];
}) {
  const { toast } = useApp();
  const [entitlements, setEntitlements] = useState(initialEntitlements);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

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
        description: `Watermark: ${json.data.watermark} · Còn ${json.data.downloadsRemaining} lượt tải.`,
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
      {/* Subscription & Credit Wallet Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold text-muted">Gói thành viên đang hoạt động</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">{planNameVi}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-muted">Số dư Ví AI Credit</p>
          <p className="mt-1 inline-flex items-center gap-2 font-display text-2xl font-extrabold text-primary tabular-nums">
            <Sparkles className="h-5 w-5" /> {formatNumber(creditBalance)} Credit
          </p>
        </Card>
      </div>

      {/* Digital Library Entitlements */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Thư viện Sản phẩm Số & Giấy phép đã mua</h2>
        <DataTable
          data={entitlements}
          emptyTitle="Bạn chưa sở hữu sản phẩm số nào"
          columns={[
            {
              key: 'product',
              header: 'Sản phẩm số',
              render: (e) => (
                <div>
                  <p className="font-semibold text-ink">{e.productTitle}</p>
                  <p className="text-xs text-muted">Phiên bản v{e.fileVersion} · Cấp ngày {e.grantedAt}</p>
                </div>
              ),
            },
            {
              key: 'license',
              header: 'Mã giấy phép (License)',
              render: (e) => (
                <Badge variant="primary">
                  <KeyRound className="h-3 w-3" /> {e.licenseKey}
                </Badge>
              ),
            },
            {
              key: 'downloads',
              header: 'Lượt tải',
              render: (e) => (
                <span className="text-xs font-semibold text-ink">
                  {e.downloadCount} / {e.maxDownloads}
                </span>
              ),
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
                  <Download className="h-3.5 w-3.5" /> Tải bản quyền
                </Button>
              ),
            },
          ]}
        />
      </section>

      {/* Order History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Lịch sử Đơn hàng & Hóa đơn</h2>
        <DataTable
          data={orders}
          emptyTitle="Chưa có đơn hàng nào"
          columns={[
            { key: 'code', header: 'Mã đơn', render: (o) => <code className="font-bold text-primary">{o.orderCode}</code> },
            { key: 'items', header: 'Sản phẩm', render: (o) => <span className="text-sm text-ink">{o.itemsSummary}</span> },
            { key: 'total', header: 'Tổng tiền', render: (o) => <span className="font-bold text-ink">{formatVnd(o.totalVnd)}</span> },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (o) => (
                <Badge variant={o.status === 'PAID' ? 'success' : o.status === 'PENDING' ? 'accent' : 'danger'}>
                  {o.status}
                </Badge>
              ),
            },
            { key: 'date', header: 'Ngày tạo', render: (o) => <span className="text-xs text-muted">{o.createdAt}</span> },
          ]}
        />
      </section>

      {/* AI Credit Ledger */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Sổ cái Giao dịch AI Credit</h2>
        <DataTable
          data={creditTxs}
          emptyTitle="Chưa có giao dịch AI Credit"
          columns={[
            { key: 'type', header: 'Loại', render: (t) => <Badge variant="secondary">{t.type}</Badge> },
            {
              key: 'amount',
              header: 'Biến động',
              render: (t) => (
                <span className={t.amount >= 0 ? 'font-bold text-success' : 'font-bold text-danger'}>
                  {t.amount >= 0 ? `+${formatNumber(t.amount)}` : formatNumber(t.amount)}
                </span>
              ),
            },
            { key: 'bal', header: 'Số dư sau GD', render: (t) => <span className="font-semibold text-ink">{formatNumber(t.balanceAfter)}</span> },
            { key: 'reason', header: 'Nội dung', render: (t) => <span className="text-xs text-muted">{t.reason}</span> },
            { key: 'time', header: 'Thời gian', render: (t) => <span className="text-xs text-muted">{t.createdAt}</span> },
          ]}
        />
      </section>
    </div>
  );
}
