'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, EmptyState, Input, Select } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';
import { isValidZaloPhone } from '@/modules/ecommerce/zalo-helper';
import { CheckCircle2, ShieldCheck, Trash2 } from 'lucide-react';

interface CartItemView {
  id: string;
  productId: string;
  title: string;
  productType: string;
  unitPriceVnd: number;
  quantity: number;
  lineTotalVnd: number;
}

interface CreatedOrderState {
  order: { id: string; orderCode: string; totalVnd: number; status: string };
  paymentInfo: {
    mode: string;
    bankId: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
    amountVnd: number;
    qrUrl: string | null;
  };
  sandboxWebhookDemo: { payload: string; signature: string } | null;
  provider: string;
}

export function CheckoutClient({ initialItems }: { initialItems: CartItemView[] }) {
  const router = useRouter();
  const { toast } = useApp();
  const [items, setItems] = useState(initialItems);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountVnd: number } | null>(null);
  const [provider, setProvider] = useState('VIETQR');
  const [zaloPhone, setZaloPhone] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderState | null>(null);
  const [verifyingSandbox, setVerifyingSandbox] = useState(false);

  const subtotalVnd = items.reduce((s, i) => s + i.lineTotalVnd, 0);
  const discountVnd = appliedCoupon?.discountVnd ?? 0;
  const finalTotalVnd = Math.max(0, subtotalVnd - discountVnd);

  const removeItem = async (productId: string) => {
    const res = await fetch(`/api/v1/cart?productId=${encodeURIComponent(productId)}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      setAppliedCoupon(null);
      toast({ title: 'Đã xóa khỏi giỏ hàng', variant: 'info' });
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    const res = await fetch('/api/v1/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponCode, subtotalVnd }),
    });
    const json = await res.json();
    if (!json.success) {
      setAppliedCoupon(null);
      toast({ title: 'Mã giảm giá không hợp lệ', description: json.error?.message, variant: 'error' });
      return;
    }
    setAppliedCoupon({ code: json.data.code, discountVnd: json.data.discountVnd });
    toast({
      title: `Áp dụng mã ${json.data.code} thành công!`,
      description: `Giảm ${formatVnd(json.data.discountVnd)}`,
      variant: 'success',
    });
  };

  const placeOrder = async () => {
    if (!isValidZaloPhone(zaloPhone)) {
      toast({
        title: 'Bắt buộc nhập số Zalo hợp lệ',
        description: 'Vui lòng nhập số Zalo (10–11 chữ số, VD: 0912345678) để Admin gửi thông tin tài khoản.',
        variant: 'error',
      });
      return;
    }
    setCreatingOrder(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          couponCode: appliedCoupon?.code ?? null,
          zaloPhone: zaloPhone.trim(),
          note: orderNote.trim() || null,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tạo đơn hàng', description: json.error?.message, variant: 'error' });
        return;
      }
      setItems([]);
      setCreatedOrder({ ...json.data, provider });
      toast({ title: `Đã tạo đơn hàng ${json.data.order.orderCode}`, variant: 'success' });
    } finally {
      setCreatingOrder(false);
    }
  };

  const simulateVerifiedWebhook = async () => {
    if (!createdOrder?.sandboxWebhookDemo) return;
    setVerifyingSandbox(true);
    try {
      const res = await fetch(`/api/v1/payments/webhook/${createdOrder.provider.toLowerCase()}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-eduspace-signature': createdOrder.sandboxWebhookDemo.signature,
        },
        body: createdOrder.sandboxWebhookDemo.payload,
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Xác minh webhook thất bại', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({
        title: 'Webhook HMAC xác minh thành công!',
        description: 'Tài khoản AI / sản phẩm số đã được bàn giao tự động vào mục Đơn hàng.',
        variant: 'success',
      });
      router.push('/orders');
      router.refresh();
    } finally {
      setVerifyingSandbox(false);
    }
  };

  if (createdOrder) {
    return (
      <Card className="mx-auto max-w-2xl space-y-5 p-7">
        <div className="flex items-center justify-between">
          <div>
            <Badge variant="accent">Chờ xác minh thanh toán VietQR tự động</Badge>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">
              Đơn hàng {createdOrder.order.orderCode}
            </h1>
          </div>
          <p className="font-display text-2xl font-extrabold text-primary">
            {formatVnd(createdOrder.order.totalVnd)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-canvas p-4 text-sm space-y-1.5">
          <p><strong>Cổng thanh toán:</strong> {createdOrder.provider} ({createdOrder.paymentInfo.mode})</p>
          <p><strong>Ngân hàng:</strong> {createdOrder.paymentInfo.bankId} · STK: <code>{createdOrder.paymentInfo.accountNo}</code></p>
          <p><strong>Chủ tài khoản:</strong> {createdOrder.paymentInfo.accountName}</p>
          <p><strong>Nội dung chuyển khoản:</strong> <code className="font-bold text-primary">{createdOrder.paymentInfo.transferContent}</code></p>
        </div>

        {createdOrder.paymentInfo.qrUrl && (
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={createdOrder.paymentInfo.qrUrl} alt="VietQR thanh toán" className="h-64 w-64 rounded-xl border border-border" />
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <p>
            <strong>Giao hàng tự động 24/7:</strong> Ngay khi SePay xác nhận chuyển khoản VietQR, tài khoản AI &amp; key kích hoạt sẽ tự động bàn giao vào mục Đơn hàng và gửi email cho bạn.
          </p>
        </div>

        {createdOrder.sandboxWebhookDemo && (
          <div className="rounded-xl border border-dashed border-primary/50 bg-indigo-50/40 p-4 dark:bg-indigo-950/20">
            <p className="text-xs font-bold text-primary">Chế độ kiểm thử Dev Sandbox (chỉ hiển thị ngoài Production)</p>
            <p className="mt-1 text-xs text-muted">
              Nhấn nút dưới để gửi payload Webhook có chữ ký <code>HMAC-SHA256</code> thật lên <code>/api/v1/payments/webhook/{createdOrder.provider.toLowerCase()}</code>.
            </p>
            <Button className="mt-3" size="sm" loading={verifyingSandbox} onClick={simulateVerifiedWebhook}>
              <CheckCircle2 className="h-4 w-4" /> Gửi Webhook HMAC xác minh thanh toán (Dev)
            </Button>
          </div>
        )}

        <div className="flex gap-2">
          <Link href="/orders"><Button variant="outline" size="sm">Xem Tài khoản đã mua</Button></Link>
          <Link href="/shop"><Button variant="ghost" size="sm">← Tiếp tục mua sắm</Button></Link>
        </div>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Giỏ hàng của bạn đang trống"
        description="Khám phá bảng giá tài khoản ChatGPT Plus, Gemini Ultra/Veo3, CapCut Pro, Adobe Full App, Coursera & VPN tại Cửa hàng MMO."
        action={
          <Link href="/shop">
            <Button>Đi tới Cửa hàng Tài khoản AI</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="space-y-4 lg:col-span-7">
        <h1 className="font-display text-xl font-bold text-ink">Giỏ hàng ({items.length} sản phẩm)</h1>
        <div className="divide-y divide-border">
          {items.map((it) => (
            <div key={it.id} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="font-semibold text-ink">{it.title}</p>
                <p className="text-xs text-muted">
                  Số lượng: {it.quantity} · Đơn giá: {formatVnd(it.unitPriceVnd)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display font-bold text-primary">{formatVnd(it.lineTotalVnd)}</span>
                <button
                  type="button"
                  aria-label="Xóa sản phẩm"
                  onClick={() => removeItem(it.productId)}
                  className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4 lg:col-span-5">
        <h2 className="font-display text-lg font-bold text-ink">Thanh toán VietQR &amp; Mã giảm giá</h2>

        <Input
          label="Số Zalo nhận tài khoản *"
          type="tel"
          required
          placeholder="VD: 0912345678 (Bắt buộc để Admin gửi TK qua Zalo)"
          value={zaloPhone}
          onChange={(e) => setZaloPhone(e.target.value)}
        />

        <Input
          label="Email cần nâng cấp / Ghi chú thêm (tùy chọn)"
          placeholder="VD: emailcuaban@gmail.com (nếu mua gói nâng cấp chính chủ)"
          value={orderNote}
          onChange={(e) => setOrderNote(e.target.value)}
        />

        <div className="flex gap-2">
          <Input
            placeholder="Nhập mã (VD: MMO10)"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
          />
          <Button variant="outline" onClick={applyCoupon} className="shrink-0">
            Áp dụng
          </Button>
        </div>

        <Select
          label="Phương thức thanh toán"
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          options={[
            { value: 'VIETQR', label: 'VietQR (Chuyển khoản QR tự động)' },
            { value: 'VNPAY', label: 'VNPay (Thẻ ATM / QR / Visa)' },
            { value: 'MOMO', label: 'Ví MoMo' },
            { value: 'ZALOPAY', label: 'Ví ZaloPay' },
            { value: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng' },
            { value: 'STRIPE', label: 'Thẻ quốc tế (Stripe)' },
          ]}
        />

        <div className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between text-muted">
            <span>Tạm tính</span>
            <span>{formatVnd(subtotalVnd)}</span>
          </div>
          {discountVnd > 0 && (
            <div className="flex justify-between text-success">
              <span>Giảm giá ({appliedCoupon?.code})</span>
              <span>-{formatVnd(discountVnd)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-extrabold text-ink">
            <span>Tổng thanh toán</span>
            <span className="text-primary">{formatVnd(finalTotalVnd)}</span>
          </div>
        </div>

        <Button className="w-full" size="lg" loading={creatingOrder} onClick={placeOrder}>
          Đặt hàng & Tạo thanh toán
        </Button>
      </Card>
    </div>
  );
}
