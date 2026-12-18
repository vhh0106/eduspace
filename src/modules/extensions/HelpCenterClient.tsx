'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, LifeBuoy, Search, Send } from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { HELP_CENTER_FAQS } from './helpers';

interface TicketItem {
  id: string;
  fullName: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string | null;
  createdAt: string;
}

export function HelpCenterClient({
  user,
}: {
  user: { fullName: string; email: string } | null;
}) {
  const [search, setSearch] = useState('');
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('Hỗ trợ kỹ thuật');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  async function loadTickets() {
    if (!user) return;
    const res = await fetch('/api/v1/support/tickets', { cache: 'no-store' });
    const json = await res.json();
    if (res.ok && json.data) {
      setTickets(json.data.tickets || []);
      setIsAdmin(Boolean(json.data.isAdmin));
    }
  }

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return HELP_CENTER_FAQS;
    return HELP_CENTER_FAQS.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [search]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, category, subject, message }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể gửi yêu cầu hỗ trợ.');
        return;
      }
      setNotice('Đã tiếp nhận yêu cầu hỗ trợ! Đội ngũ EduSpace sẽ phản hồi sớm nhất.');
      setSubject('');
      setMessage('');
      loadTickets();
    } finally {
      setSending(false);
    }
  }

  async function handleAdminResolve(ticketId: string) {
    const reply = (replyDrafts[ticketId] || '').trim();
    if (reply.length < 3) return;
    const res = await fetch('/api/v1/support/tickets', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId, status: 'RESOLVED', adminReply: reply }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      loadTickets();
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-primary to-teal-600 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          <LifeBuoy className="h-4 w-4" />
          Trung tâm Trợ giúp & Hỗ trợ Khách hàng EduSpace
        </div>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Chúng tôi có thể hỗ trợ gì cho bạn?</h1>
        <div className="relative mt-4 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm câu hỏi về AI Credit, Lớp học, Thanh toán, Creator..."
            className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow focus:outline-none"
          />
        </div>
      </div>

      {/* FAQs */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
          <HelpCircle className="h-5 w-5 text-primary" />
          Câu hỏi thường gặp ({filteredFaqs.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {filteredFaqs.map((faq) => (
            <Card key={faq.q} className="space-y-2">
              <Badge variant="primary">{faq.category}</Badge>
              <h3 className="font-bold text-ink">{faq.q}</h3>
              <p className="text-xs leading-relaxed text-muted">{faq.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Support Ticket Form & History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-ink">Gửi yêu cầu hỗ trợ trực tuyến</h2>
          {notice && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {notice}
            </div>
          )}
          {error && <p className="text-xs font-semibold text-danger">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Họ và tên" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Email liên hệ" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Select
              label="Phân loại yêu cầu"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'Hỗ trợ kỹ thuật', label: 'Hỗ trợ kỹ thuật' },
                { value: 'Thanh toán & Gói thành viên', label: 'Thanh toán & Gói thành viên' },
                { value: 'Bản quyền & Kiểm duyệt', label: 'Bản quyền & Kiểm duyệt' },
                { value: 'Triển khai cho Trường học / Tổ chức', label: 'Triển khai cho Trường học / Tổ chức' },
              ]}
            />
            <Input label="Tiêu đề" required placeholder="Tóm tắt vấn đề cần hỗ trợ..." value={subject} onChange={(e) => setSubject(e.target.value)} />
            <div className="space-y-1">
              <label className="block text-sm font-medium text-ink">Nội dung chi tiết</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
              />
            </div>
            <Button type="submit" loading={sending}>
              <Send className="h-4 w-4" />
              Gửi yêu cầu hỗ trợ
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-ink">
            {isAdmin ? `Hàng chờ hỗ trợ toàn hệ thống (${tickets.length})` : `Yêu cầu hỗ trợ của bạn (${tickets.length})`}
          </h2>
          {!user ? (
            <p className="text-xs text-muted">Đăng nhập để theo dõi lịch sử xử lý và phản hồi từ đội ngũ hỗ trợ.</p>
          ) : tickets.length === 0 ? (
            <p className="text-xs text-muted">Chưa có yêu cầu hỗ trợ nào.</p>
          ) : (
            <div className="max-h-[420px] space-y-3 overflow-y-auto">
              {tickets.map((t) => (
                <div key={t.id} className="space-y-2 rounded-xl border border-border bg-canvas p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={t.status === 'RESOLVED' ? 'success' : 'accent'}>{t.status}</Badge>
                    <span className="text-muted">{t.category}</span>
                  </div>
                  <p className="font-bold text-ink">{t.subject}</p>
                  <p className="text-muted">{t.message}</p>
                  {t.adminReply && (
                    <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                      <p className="flex items-center gap-1 font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Phản hồi từ EduSpace:
                      </p>
                      <p className="mt-0.5">{t.adminReply}</p>
                    </div>
                  )}
                  {isAdmin && t.status !== 'RESOLVED' && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyDrafts[t.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder="Nhập phản hồi giải quyết..."
                        className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
                      />
                      <Button size="sm" onClick={() => handleAdminResolve(t.id)}>
                        Giải quyết
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Legal Policies matching Footer anchor links */}
      <section className="grid gap-4 border-t border-border pt-8 md:grid-cols-2">
        <Card id="privacy" className="scroll-mt-20 space-y-1.5">
          <h3 className="text-sm font-bold text-ink">Chính sách Bảo mật & Dữ liệu Học sinh</h3>
          <p className="text-xs leading-relaxed text-muted">
            Mật khẩu người dùng được băm bằng thuật toán scrypt kèm salt riêng; phiên đăng nhập lưu bằng cookie HTTP-only bảo mật. Dữ liệu học sinh được cô lập theo phân quyền máy chủ và chỉ hiển thị cho phụ huynh đã xác minh liên kết.
          </p>
        </Card>
        <Card id="terms" className="scroll-mt-20 space-y-1.5">
          <h3 className="text-sm font-bold text-ink">Điều khoản Sử dụng</h3>
          <p className="text-xs leading-relaxed text-muted">
            Người dùng và Content Creator cam kết tải lên nội dung giáo dục lành mạnh, có quyền sở hữu hợp pháp và không vi phạm bản quyền. Nội dung vi phạm sẽ được kiểm duyệt và gỡ bỏ theo quy trình minh bạch.
          </p>
        </Card>
        <Card id="payment" className="scroll-mt-20 space-y-1.5">
          <h3 className="text-sm font-bold text-ink">Chính sách Thanh toán</h3>
          <p className="text-xs leading-relaxed text-muted">
            Mọi giao dịch VietQR, nâng cấp gói thành viên và nạp AI Credit đều được xác minh phía máy chủ trong giao dịch ACID chống ghi nhận trùng lặp, tự động cấp quyền và gửi hóa đơn qua email.
          </p>
        </Card>
        <Card id="refund" className="scroll-mt-20 space-y-1.5">
          <h3 className="text-sm font-bold text-ink">Chính sách Hoàn tiền & Hỗ trợ</h3>
          <p className="text-xs leading-relaxed text-muted">
            Hỗ trợ hoàn tiền 100% trong vòng 7 ngày nếu xảy ra lỗi thanh toán trùng lặp hoặc sản phẩm số lỗi không thể tải xuống. Vui lòng gửi phiếu yêu cầu kèm mã đơn hàng ngay phía trên.
          </p>
        </Card>
      </section>
    </div>
  );
}
