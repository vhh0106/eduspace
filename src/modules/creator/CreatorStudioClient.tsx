'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Package,
  Plus,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';
import { CREATOR_LISTING_STEPS, MIN_PAYOUT_VND } from './marketplace';

interface CreatorPayload {
  profile: {
    id: string;
    slug: string;
    displayName: string;
    bio: string | null;
    bannerUrl: string | null;
    bankName: string | null;
    bankAccountNo: string | null;
    bankAccountName: string | null;
    platformFeePercent: number;
    isVerified: boolean;
    followersCount: number;
    listings: Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      categoryName: string;
      priceVnd: number;
      status: string;
      moderatorNote: string | null;
      product: { id: string; slug: string; soldCount: number } | null;
    }>;
    commissions: Array<{
      id: string;
      grossVnd: number;
      platformFeePercent: number;
      platformFeeVnd: number;
      creatorNetVnd: number;
      status: string;
      createdAt: string;
      listing: { title: string } | null;
    }>;
    payouts: Array<{
      id: string;
      amountVnd: number;
      status: string;
      adminNote: string | null;
      requestedAt: string;
    }>;
  } | null;
  balance: {
    totalEarnedVnd: number;
    paidOutVnd: number;
    pendingPayoutVnd: number;
    availableBalanceVnd: number;
  };
  isAdminOrMod: boolean;
  pendingListings: Array<{
    id: string;
    title: string;
    summary: string;
    categoryName: string;
    priceVnd: number;
    creator: { displayName: string; slug: string };
  }>;
  pendingPayouts: Array<{
    id: string;
    amountVnd: number;
    status: string;
    bankSnapshotJson: { bankName?: string; bankAccountNo?: string; bankAccountName?: string };
    creator: { displayName: string; slug: string };
  }>;
}

const LISTING_STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'accent' | 'danger' | 'neutral' }> = {
  APPROVED: { label: 'Đã xuất bản trên Shop', variant: 'success' },
  PENDING_REVIEW: { label: 'Đang chờ kiểm duyệt', variant: 'accent' },
  REJECTED: { label: 'Bị từ chối', variant: 'danger' },
  DRAFT: { label: 'Bản nháp', variant: 'neutral' },
};

export function CreatorStudioClient() {
  const [data, setData] = useState<CreatorPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Onboarding / Profile form
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Listing modal
  const [listingModal, setListingModal] = useState(false);
  const [lTitle, setLTitle] = useState('');
  const [lSummary, setLSummary] = useState('');
  const [lDesc, setLDesc] = useState('');
  const [lCat, setLCat] = useState('Giáo án & Bài giảng');
  const [lPrice, setLPrice] = useState('59000');
  const [lFileUrl, setLFileUrl] = useState('');
  const [lOwnership, setLOwnership] = useState(false);
  const [submittingListing, setSubmittingListing] = useState(false);

  // Payout form
  const [payoutAmount, setPayoutAmount] = useState(String(MIN_PAYOUT_VND));
  const [requestingPayout, setRequestingPayout] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/creator/me', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.data) {
        setData(json.data);
        if (json.data.profile) {
          setDisplayName(json.data.profile.displayName || '');
          setBio(json.data.profile.bio || '');
          setBankName(json.data.profile.bankName || '');
          setBankAccountNo(json.data.profile.bankAccountNo || '');
          setBankAccountName(json.data.profile.bankAccountName || '');
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/creator/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName, bio, bankName, bankAccountNo, bankAccountName }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể lưu hồ sơ Creator.');
        return;
      }
      setNotice('Đã lưu hồ sơ Content Creator & thông tin nhận thanh toán!');
      await loadData();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSubmitListing(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingListing(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/creator/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: lTitle,
          summary: lSummary,
          description: lDesc,
          categoryName: lCat,
          fileUrl: lFileUrl,
          priceVnd: Number(lPrice),
          ownershipConfirmed: lOwnership,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể gửi kiểm duyệt sản phẩm.');
        return;
      }
      setListingModal(false);
      setLTitle('');
      setLSummary('');
      setLDesc('');
      setLFileUrl('');
      setLOwnership(false);
      setNotice('Đã gửi sản phẩm vào hàng chờ kiểm duyệt Marketplace!');
      await loadData();
    } finally {
      setSubmittingListing(false);
    }
  }

  async function handleRequestPayout(e: React.FormEvent) {
    e.preventDefault();
    setRequestingPayout(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/v1/creator/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountVnd: Number(payoutAmount) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể gửi yêu cầu rút tiền.');
        return;
      }
      setNotice('Đã gửi yêu cầu rút tiền thành công! Quản trị viên sẽ đối soát và chuyển khoản.');
      await loadData();
    } finally {
      setRequestingPayout(false);
    }
  }

  async function handleModerateListing(listingId: string, decision: 'APPROVED' | 'REJECTED') {
    const res = await fetch('/api/v1/creator/listings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listingId,
        decision,
        moderatorNote: decision === 'APPROVED' ? 'Đạt chuẩn chất lượng, đã xuất bản lên Cửa hàng!' : 'Vui lòng bổ sung mô tả chi tiết và bản xem trước.',
      }),
    });
    if (res.ok) {
      setNotice(decision === 'APPROVED' ? 'Đã phê duyệt & tự động xuất bản sản phẩm lên /shop!' : 'Đã từ chối sản phẩm.');
      await loadData();
    }
  }

  async function handleProcessPayout(payoutId: string, decision: 'PAID' | 'REJECTED') {
    const res = await fetch('/api/v1/creator/payouts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payoutId,
        decision,
        adminNote: decision === 'PAID' ? 'Đã đối soát và hoàn tất chuyển khoản.' : 'Thông tin ngân hàng chưa khớp.',
      }),
    });
    if (res.ok) {
      setNotice(`Đã cập nhật trạng thái rút tiền: ${decision}`);
      await loadData();
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted">
        <Loader2 className="mr-2 h-6 w-6 animate-spin text-primary" />
        Đang tải Creator Studio...
      </div>
    );
  }

  const profile = data?.profile;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-danger">
          {error}
        </div>
      )}

      {/* 10-step Workflow Overview */}
      <Card className="bg-gradient-to-r from-indigo-50 via-surface to-cyan-50 dark:from-indigo-950/20 dark:to-cyan-950/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="primary">Content Creator Marketplace · Hoa hồng 80% cho tác giả</Badge>
            <h2 className="mt-2 text-xl font-extrabold text-ink">
              Biến giáo án, phiếu học tập & slide sáng tạo thành nguồn thu nhập bền vững
            </h2>
          </div>
          {profile && (
            <div className="flex flex-wrap gap-2">
              <Link href={`/creators/${profile.slug}`}>
                <Button size="sm" variant="outline">
                  <ExternalLink className="h-4 w-4" />
                  Xem cửa hàng của tôi
                </Button>
              </Link>
              <Button size="sm" onClick={() => setListingModal(true)}>
                <Plus className="h-4 w-4" />
                Đăng bán sản phẩm mới
              </Button>
            </div>
          )}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {CREATOR_LISTING_STEPS.map((step) => (
            <div key={step} className="rounded-lg border border-border bg-surface/80 px-2.5 py-1.5 text-[11px] font-medium text-muted">
              {step}
            </div>
          ))}
        </div>
      </Card>

      {/* Revenue KPIs (when Creator active) */}
      {profile && data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
              <TrendingUp className="h-4 w-4" /> Tổng doanh thu ròng (80%)
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{formatVnd(data.balance.totalEarnedVnd)}</p>
            <p className="text-xs text-muted">Phí nền tảng: {profile.platformFeePercent}%</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-600">
              <Wallet className="h-4 w-4" /> Số dư khả dụng rút
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">{formatVnd(data.balance.availableBalanceVnd)}</p>
            <p className="text-xs text-muted">Tối thiểu: {formatVnd(MIN_PAYOUT_VND)}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-600">
              <Banknote className="h-4 w-4" /> Chờ đối soát / Đã rút
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{formatVnd(data.balance.pendingPayoutVnd)}</p>
            <p className="text-xs text-muted">Đã nhận: {formatVnd(data.balance.paidOutVnd)}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-secondary">
              <Users className="h-4 w-4" /> Người theo dõi & Sản phẩm
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{profile.followersCount} người theo dõi</p>
            <p className="text-xs text-muted">{profile.listings.length} sản phẩm đã gửi</p>
          </Card>
        </div>
      )}

      {/* Profile + Bank Account Form */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-ink">
            <Store className="h-5 w-5 text-primary" />
            {profile ? 'Hồ sơ Cửa hàng & Ngân hàng đối soát' : 'Đăng ký trở thành Content Creator'}
            {profile?.isVerified && <BadgeCheck className="h-4 w-4 text-primary" />}
          </h3>
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <Input
              label="Tên hiển thị / Tên cửa hàng"
              required
              placeholder="VD: Học liệu Cô Minh Anh"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <Input
              label="Giới thiệu ngắn về tác giả"
              placeholder="Giáo viên Toán THCS với 10 năm kinh nghiệm thiết kế phiếu học tập..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Ngân hàng" placeholder="VD: Vietcombank" value={bankName} onChange={(e) => setBankName(e.target.value)} />
              <Input label="Số tài khoản" placeholder="0123456789" value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} />
              <Input label="Chủ tài khoản" placeholder="NGUYEN MINH ANH" value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} />
            </div>
            <Button type="submit" loading={savingProfile}>
              {profile ? 'Cập nhật hồ sơ Creator' : 'Kích hoạt tài khoản Creator ngay'}
            </Button>
          </form>
        </Card>

        {/* Payout Request Card */}
        {profile && (
          <Card className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-ink">
              <Banknote className="h-5 w-5 text-emerald-600" />
              Yêu cầu rút tiền đối soát
            </h3>
            <p className="text-xs text-muted">
              Số dư khả dụng được tính nguyên tử từ doanh thu đơn hàng đã xác minh trừ các lệnh rút tiền đang chờ/đã chi trả.
            </p>
            <form onSubmit={handleRequestPayout} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Số tiền muốn rút (VNĐ)"
                  type="number"
                  min={MIN_PAYOUT_VND}
                  step={10000}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                loading={requestingPayout}
                disabled={!data || data.balance.availableBalanceVnd < MIN_PAYOUT_VND}
              >
                Gửi lệnh rút tiền
              </Button>
            </form>

            {profile.payouts.length > 0 && (
              <div className="space-y-1.5 border-t border-border pt-3">
                <p className="text-xs font-bold text-muted">Lịch sử rút tiền gần đây</p>
                {profile.payouts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-xs">
                    <span className="font-bold text-ink">{formatVnd(p.amountVnd)}</span>
                    <Badge variant={p.status === 'PAID' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'accent'}>
                      {p.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>

      {/* My Listings */}
      {profile && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-ink">
              <Package className="h-5 w-5 text-primary" />
              Sản phẩm của tôi ({profile.listings.length})
            </h3>
            <Button size="sm" onClick={() => setListingModal(true)}>
              <Plus className="h-4 w-4" /> Đăng bán mới
            </Button>
          </div>
          {profile.listings.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Bạn chưa đăng bán sản phẩm nào. Nhấn &ldquo;Đăng bán mới&rdquo; để gửi kiểm duyệt sản phẩm đầu tiên!
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {profile.listings.map((item) => {
                const st = LISTING_STATUS_BADGE[item.status] || LISTING_STATUS_BADGE.DRAFT;
                return (
                  <div key={item.id} className="rounded-xl border border-border bg-canvas p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={st.variant}>{st.label}</Badge>
                      <span className="font-bold text-primary">{formatVnd(item.priceVnd)}</span>
                    </div>
                    <h4 className="mt-2 font-bold text-ink">{item.title}</h4>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{item.summary}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                      <span>{item.categoryName}</span>
                      {item.product && <span>Đã bán: {item.product.soldCount} lượt</span>}
                    </div>
                    {item.moderatorNote && (
                      <p className="mt-2 rounded-lg bg-surface p-2 text-xs text-muted">
                        Ghi chú kiểm duyệt: {item.moderatorNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Admin / Moderator Queue */}
      {data?.isAdminOrMod && (
        <Card className="space-y-5 border-2 border-indigo-200 dark:border-indigo-900/50">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-ink">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Kiểm duyệt Marketplace & Đối soát Rút tiền (Quản trị viên)
          </h3>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-muted">
                Sản phẩm chờ phê duyệt ({data.pendingListings.length})
              </p>
              {data.pendingListings.length === 0 ? (
                <p className="text-xs text-muted">Không có sản phẩm nào chờ duyệt.</p>
              ) : (
                data.pendingListings.map((l) => (
                  <div key={l.id} className="space-y-2 rounded-xl border border-border bg-canvas p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-ink">
                      <span>{l.title}</span>
                      <span className="text-primary">{formatVnd(l.priceVnd)}</span>
                    </div>
                    <p className="text-muted">Tác giả: {l.creator.displayName} · {l.categoryName}</p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleModerateListing(l.id, 'APPROVED')}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Duyệt & Xuất bản
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleModerateListing(l.id, 'REJECTED')}>
                        <XCircle className="h-3.5 w-3.5" /> Từ chối
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-muted">
                Yêu cầu rút tiền chờ xử lý ({data.pendingPayouts.length})
              </p>
              {data.pendingPayouts.length === 0 ? (
                <p className="text-xs text-muted">Không có yêu cầu rút tiền nào đang chờ.</p>
              ) : (
                data.pendingPayouts.map((p) => (
                  <div key={p.id} className="space-y-2 rounded-xl border border-border bg-canvas p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-ink">
                      <span>{p.creator.displayName}</span>
                      <span className="text-emerald-600">{formatVnd(p.amountVnd)}</span>
                    </div>
                    <p className="text-muted">
                      {p.bankSnapshotJson?.bankName} · {p.bankSnapshotJson?.bankAccountNo} ({p.bankSnapshotJson?.bankAccountName})
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleProcessPayout(p.id, 'PAID')}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu Đã chuyển khoản
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleProcessPayout(p.id, 'REJECTED')}>
                        <XCircle className="h-3.5 w-3.5" /> Từ chối
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Modal: Submit New Product Listing */}
      <Modal open={listingModal} onClose={() => setListingModal(false)} title="Đăng bán học liệu số trên Marketplace">
        <form onSubmit={handleSubmitListing} className="space-y-4">
          <Input
            label="Tên sản phẩm học liệu"
            required
            placeholder="VD: Bộ 30 phiếu bài tập Toán 5 tư duy sáng tạo (PDF + Word)"
            value={lTitle}
            onChange={(e) => setLTitle(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Danh mục"
              value={lCat}
              onChange={(e) => setLCat(e.target.value)}
              options={[
                { value: 'Giáo án & Bài giảng', label: 'Giáo án & Bài giảng' },
                { value: 'Phiếu học tập & Đề thi', label: 'Phiếu học tập & Đề thi' },
                { value: 'Template PowerPoint', label: 'Template PowerPoint' },
                { value: 'Dự án STEAM', label: 'Dự án STEAM' },
                { value: 'Flashcard & Trò chơi', label: 'Flashcard & Trò chơi' },
              ]}
            />
            <Input
              label="Giá bán (VNĐ)"
              type="number"
              min={0}
              step={1000}
              required
              value={lPrice}
              onChange={(e) => setLPrice(e.target.value)}
            />
          </div>
          <Input
            label="Mô tả ngắn"
            required
            placeholder="Tóm tắt lợi ích và định dạng tệp của học liệu..."
            value={lSummary}
            onChange={(e) => setLSummary(e.target.value)}
          />
          <Input
            label="Đường dẫn tệp nguồn / R2 key (tùy chọn)"
            placeholder="https://... hoặc marketplace/bo-toan-5.pdf"
            value={lFileUrl}
            onChange={(e) => setLFileUrl(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Mô tả chi tiết nội dung</label>
            <textarea
              rows={3}
              value={lDesc}
              onChange={(e) => setLDesc(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
            />
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            <input
              type="checkbox"
              checked={lOwnership}
              onChange={(e) => setLOwnership(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              <strong>Xác nhận bản quyền (Bắt buộc):</strong> Tôi cam kết sản phẩm này do tôi trực tiếp biên soạn hoặc có đầy đủ quyền phân phối hợp pháp, không vi phạm quyền sở hữu trí tuệ của bên thứ ba.
            </span>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setListingModal(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={submittingListing} disabled={!lOwnership}>
              Gửi kiểm duyệt
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
