'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import { KeyRound, Plus, Trash2 } from 'lucide-react';

interface StockRow {
  id: string;
  credential: string;
  status: string;
  orderCode: string | null;
  buyerEmail: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export function MmoStockModal({
  product,
  onClose,
  onStockChanged,
}: {
  product: { id: string; title: string } | null;
  onClose: () => void;
  onStockChanged?: () => void;
}) {
  const { toast } = useApp();
  const [rows, setRows] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [bulkLines, setBulkLines] = useState('');

  const loadStock = useCallback(async () => {
    if (!product) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/stock?productId=${encodeURIComponent(product.id)}`);
      const json = await res.json();
      if (json.success) setRows(json.data);
    } finally {
      setLoading(false);
    }
  }, [product]);

  useEffect(() => {
    if (product) {
      setBulkLines('');
      void loadStock();
    }
  }, [product, loadStock]);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !bulkLines.trim()) return;
    setImporting(true);
    try {
      const res = await fetch('/api/v1/admin/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, lines: bulkLines }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi nhập kho', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({
        title: `Đã nhập ${json.data.importedCount} tài khoản vào kho!`,
        description: `Tổng tồn kho sẵn sàng tự động giao: ${json.data.availableCount}.`,
        variant: 'success',
      });
      setBulkLines('');
      await loadStock();
      onStockChanged?.();
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/admin/stock?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) {
      toast({ title: 'Không thể xóa', description: json.error?.message, variant: 'error' });
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
    onStockChanged?.();
  };

  const availableCount = rows.filter((r) => r.status === 'AVAILABLE').length;
  const soldCount = rows.filter((r) => r.status === 'SOLD').length;

  return (
    <Modal open={Boolean(product)} onClose={onClose} title={`Kho Account MMO — ${product?.title || ''}`}>
      <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="success">Sẵn sàng giao: {availableCount}</Badge>
          <Badge variant="neutral">Đã giao khách: {soldCount}</Badge>
        </div>

        <form onSubmit={handleImport} className="space-y-2.5 rounded-xl border border-border bg-canvas p-3.5">
          <label className="block text-xs font-bold text-ink">
            Nhập kho hàng loạt (mỗi dòng 1 tài khoản/key — VD: <code>email@gmail.com | MatKhau123 | 2FA/GhiChu</code>)
          </label>
          <textarea
            rows={5}
            value={bulkLines}
            onChange={(e) => setBulkLines(e.target.value)}
            placeholder={'acc1@domain.com | Pass123456 | BH Full 30 ngày\nacc2@domain.com | Pass654321 | BH Full 30 ngày'}
            className="w-full rounded-xl border border-border bg-surface p-2.5 font-mono text-xs text-ink focus:border-primary focus:outline-none"
          />
          <Button type="submit" size="sm" loading={importing}>
            <Plus className="h-3.5 w-3.5" /> Nhập kho tự động giao 24/7
          </Button>
        </form>

        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <KeyRound className="h-3.5 w-3.5 text-primary" /> Danh sách tài khoản trong kho ({rows.length})
          </p>
          {loading ? (
            <p className="py-6 text-center text-xs text-muted">Đang tải dữ liệu kho...</p>
          ) : rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted">
              Chưa có tài khoản trong kho. Dán danh sách ở ô trên để kích hoạt giao hàng tự động ngay sau khi khách quét VietQR.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border bg-surface">
              {rows.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <code className="block truncate font-mono text-[11px] text-ink">{r.credential}</code>
                    <p className="text-[10px] text-muted">
                      {r.status === 'SOLD'
                        ? `Đã giao đơn ${r.orderCode || '—'} (${r.buyerEmail || ''}) lúc ${r.deliveredAt || ''}`
                        : `Nhập lúc ${r.createdAt}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant={r.status === 'AVAILABLE' ? 'success' : 'neutral'}>
                      {r.status === 'AVAILABLE' ? 'Còn' : 'Đã giao'}
                    </Badge>
                    {r.status === 'AVAILABLE' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="rounded p-1 text-muted hover:text-danger"
                        title="Xóa dòng chưa bán"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
