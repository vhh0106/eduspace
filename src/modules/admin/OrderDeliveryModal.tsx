'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Input, Modal } from '@/components/ui/primitives';
import {
  buildDeliveryMessageTemplate,
  buildZaloChatUrl,
  extractZaloPhoneFromNote,
} from '@/modules/ecommerce/zalo-helper';
import { Copy, ExternalLink, KeyRound, Mail, MessageCircle, Send } from 'lucide-react';

export interface DeliverableOrderInfo {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  itemsSummary: string;
  note: string | null;
  zaloPhone: string | null;
  deliveredCredentials: string[];
}

export function OrderDeliveryModal({
  order,
  onClose,
  onDelivered,
}: {
  order: DeliverableOrderInfo | null;
  onClose: () => void;
  onDelivered?: () => void;
}) {
  const { toast } = useApp();
  const [recipientEmail, setRecipientEmail] = useState('');
  const [accountInfo, setAccountInfo] = useState('');
  const [saveToOrders, setSaveToOrders] = useState(true);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [recordingZalo, setRecordingZalo] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    if (!order) return;
    setRecipientEmail(order.customerEmail);
    setAccountInfo(
      order.deliveredCredentials.length > 0 ? order.deliveredCredentials.join('\n') : ''
    );
    setSaveToOrders(true);
  }, [order]);

  if (!order) return null;

  const zaloPhone = order.zaloPhone || extractZaloPhoneFromNote(order.note);

  const handleSendToPurchasedAccount = async () => {
    const info = accountInfo.trim();
    if (!info) {
      toast({
        title: 'Nhập thông tin tài khoản trước khi bàn giao',
        description: 'Điền email/mật khẩu hoặc hướng dẫn kích hoạt vào ô bên trên.',
        variant: 'warning',
      });
      return;
    }

    setSavingAccount(true);
    try {
      const res = await fetch('/api/v1/admin/orders/deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          channel: 'ACCOUNT',
          accountInfo: info,
          saveToCustomerOrders: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể gửi vào Tài khoản đã mua', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({
        title: `Đã gửi trực tiếp vào mục "Tài khoản đã mua" đơn ${order.orderCode}!`,
        description: 'Khách hàng sẽ thấy ngay thông tin tài khoản và nhận thông báo tại trang /orders.',
        variant: 'success',
      });
      onDelivered?.();
      onClose();
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSendViaZalo = async () => {
    const info = accountInfo.trim();
    if (!info) {
      toast({
        title: 'Nhập thông tin tài khoản trước khi gửi',
        description: 'Điền email/mật khẩu hoặc xác nhận nâng cấp vào ô bên trên.',
        variant: 'warning',
      });
      return;
    }

    const fullMsg = buildDeliveryMessageTemplate({
      orderCode: order.orderCode,
      customerName: order.customerName,
      itemsSummary: order.itemsSummary,
      accountInfo: info,
    });

    try {
      await navigator.clipboard?.writeText(fullMsg);
    } catch {
      // Clipboard may be blocked in some contexts
    }

    if (zaloPhone) {
      window.open(buildZaloChatUrl(zaloPhone), '_blank', 'noopener,noreferrer');
    }

    setRecordingZalo(true);
    try {
      const res = await fetch('/api/v1/admin/orders/deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          channel: 'ZALO',
          accountInfo: info,
          saveToCustomerOrders: saveToOrders,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi lưu lịch sử bàn giao', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({
        title: zaloPhone ? `Đã mở Zalo ${zaloPhone} & chép sẵn nội dung!` : 'Đã chép nội dung bàn giao!',
        description: 'Bạn chỉ cần nhấn Ctrl+V (Dán) gửi khách trên Zalo. Thông tin cũng đã lưu vào mục Tài khoản đã mua.',
        variant: 'success',
      });
      onDelivered?.();
    } finally {
      setRecordingZalo(false);
    }
  };

  const handleSendViaGmail = async () => {
    const info = accountInfo.trim();
    if (!info) {
      toast({
        title: 'Nhập thông tin tài khoản trước khi gửi Gmail',
        variant: 'warning',
      });
      return;
    }

    setSendingEmail(true);
    try {
      const res = await fetch('/api/v1/admin/orders/deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          channel: 'EMAIL',
          recipientEmail: recipientEmail.trim() || order.customerEmail,
          accountInfo: info,
          saveToCustomerOrders: saveToOrders,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Gửi Gmail thất bại', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({
        title: `Đã gửi tài khoản qua Gmail tới ${json.data.recipientEmail}!`,
        description: `Trạng thái Resend: ${json.data.emailMode || 'LIVE'}. Đã lưu vào mục Tài khoản đã mua của khách.`,
        variant: 'success',
      });
      onDelivered?.();
      onClose();
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <Modal open={Boolean(order)} onClose={onClose} title={`Bàn giao tài khoản — Đơn ${order.orderCode}`}>
      <div className="space-y-4">
        <div className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-ink">{order.customerName}</span>
            {zaloPhone ? (
              <div className="flex items-center gap-1.5">
                <Badge variant="primary">Zalo: {zaloPhone}</Badge>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(zaloPhone);
                    toast({ title: `Đã sao chép số Zalo ${zaloPhone}`, variant: 'success' });
                  }}
                  className="rounded border border-border p-1 text-muted hover:text-ink"
                  title="Chép số Zalo"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <Badge variant="neutral">Chưa có số Zalo</Badge>
            )}
          </div>
          <p className="text-muted">
            <strong>Sản phẩm:</strong> {order.itemsSummary}
          </p>
          {order.note && (
            <p className="text-muted">
              <strong>Ghi chú khách hàng:</strong> <span className="text-ink">{order.note}</span>
            </p>
          )}
        </div>

        <Input
          label="Email nhận tài khoản (nếu gửi qua Gmail)"
          type="email"
          value={recipientEmail}
          onChange={(e) => setRecipientEmail(e.target.value)}
        />

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink">
            Thông tin tài khoản / Mã kích hoạt / Xác nhận nâng cấp *
          </label>
          <textarea
            rows={5}
            value={accountInfo}
            onChange={(e) => setAccountInfo(e.target.value)}
            placeholder={'VD:\nEmail: acc_chatgpt@domain.com\nMật khẩu: MatKhau@2026\nHạn dùng: 30 ngày (Bảo hành Full)'}
            className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink focus:border-primary focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
          <input
            type="checkbox"
            checked={saveToOrders}
            onChange={(e) => setSaveToOrders(e.target.checked)}
            className="h-4 w-4 rounded accent-primary"
          />
          Khi gửi Zalo / Gmail, đồng thời lưu vào mục <strong>Tài khoản đã mua</strong> (<code>/orders</code>)
        </label>

        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            loading={savingAccount}
            onClick={() => void handleSendToPurchasedAccount()}
            className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <KeyRound className="h-4 w-4" /> Gửi thẳng vào &ldquo;Tài khoản đã mua&rdquo; (/orders)
          </Button>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              loading={recordingZalo}
              onClick={() => void handleSendViaZalo()}
              className="w-full bg-[#0068FF] text-white hover:bg-[#0057D9]"
            >
              <MessageCircle className="h-4 w-4" />
              {zaloPhone ? 'Mở Zalo & Chép tin' : 'Chép tin gửi Zalo'}
              {zaloPhone && <ExternalLink className="h-3.5 w-3.5" />}
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={sendingEmail}
              onClick={() => void handleSendViaGmail()}
              className="w-full"
            >
              <Mail className="h-4 w-4" /> Gửi qua Gmail <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
