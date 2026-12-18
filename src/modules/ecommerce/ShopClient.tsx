'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, EmptyState, Input, Modal, SearchBar } from '@/components/ui/primitives';
import { formatVnd } from '@/lib/utils';
import { isValidZaloPhone } from '@/modules/ecommerce/zalo-helper';
import {
  Bot,
  CheckCircle2,
  Copy,
  Flame,
  GraduationCap,
  LayoutGrid,
  List,
  Palette,
  QrCode,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';

export interface ShopProduct {
  id: string;
  slug: string;
  title: string;
  summary: string;
  productType: string;
  categoryName: string;
  deliveryMode: string;
  durationLabel: string | null;
  warrantyLabel: string | null;
  bulkMinQty: number | null;
  bulkPriceVnd: number | null;
  priceVnd: number;
  salePriceVnd: number | null;
  availableStock: number;
  soldCount: number;
  ratingAvg: number;
  isFlashSale: boolean;
  isFeatured: boolean;
}

interface QuickOrderResult {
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
}

interface DeliveredAccountItem {
  id: string;
  productTitle: string;
  warrantyLabel: string | null;
  durationLabel: string | null;
  credential: string;
}

function getEffectiveUnit(p: ShopProduct, qty: number): number {
  const base = p.salePriceVnd !== null && p.salePriceVnd < p.priceVnd ? p.salePriceVnd : p.priceVnd;
  if (p.bulkMinQty && p.bulkPriceVnd && qty >= p.bulkMinQty && p.bulkPriceVnd < base) {
    return p.bulkPriceVnd;
  }
  return base;
}

function getCategoryStyle(categoryName: string, productType: string) {
  const c = categoryName.toLowerCase();
  if (c.includes('chatgpt')) return { icon: Bot, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' };
  if (c.includes('gemini') || c.includes('veo')) return { icon: Sparkles, cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' };
  if (productType === 'DESIGN_TOOL') return { icon: Palette, cls: 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300' };
  if (productType === 'STUDY_ACCOUNT') return { icon: GraduationCap, cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' };
  if (productType === 'VPN_ENTERTAINMENT') return { icon: Shield, cls: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300' };
  return { icon: Zap, cls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300' };
}

const MAIN_FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'AI_ACCOUNT', label: 'Tài khoản AI' },
  { key: 'DESIGN_TOOL', label: 'CapCut & Adobe' },
  { key: 'STUDY_ACCOUNT', label: 'Coursera & Quizlet' },
  { key: 'VPN_ENTERTAINMENT', label: 'VPN & Giải trí' },
];

const QUICK_BRAND_CHIPS = [
  'ChatGPT',
  'Gemini',
  'Veo3',
  'Perplexity',
  'Kling',
  'ElevenLabs',
  'CapCut',
  'Adobe',
  'Quizlet',
  'Coursera',
  'NordVPN',
  'Spotify',
];

export function ShopClient({
  products,
  isLoggedIn,
  userEmail,
  cartCount,
}: {
  products: ShopProduct[];
  isLoggedIn: boolean;
  userEmail: string;
  cartCount: number;
}) {
  const router = useRouter();
  const { toast } = useApp();
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [liveCartCount, setLiveCartCount] = useState(cartCount);

  // Instant 1-Click MMO Quick-Buy Modal State
  const [quickProduct, setQuickProduct] = useState<ShopProduct | null>(null);
  const [quickQty, setQuickQty] = useState(1);
  const [quickZalo, setQuickZalo] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [quickCoupon, setQuickCoupon] = useState('');
  const [creatingQuick, setCreatingQuick] = useState(false);
  const [quickOrder, setQuickOrder] = useState<QuickOrderResult | null>(null);
  const [paidStatus, setPaidStatus] = useState<'PENDING' | 'PAID'>('PENDING');
  const [deliveredAccounts, setDeliveredAccounts] = useState<DeliveredAccountItem[]>([]);
  const [verifyingSandbox, setVerifyingSandbox] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchType = typeFilter === 'ALL' || p.productType === typeFilter;
      const matchQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.durationLabel || '').toLowerCase().includes(q);
      return matchType && matchQ;
    });
  }, [products, typeFilter, search]);

  // Live poll order status every 4s while VietQR modal is open & PENDING
  useEffect(() => {
    if (!quickOrder || paidStatus === 'PAID') return;
    const code = quickOrder.order.orderCode;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/orders/${encodeURIComponent(code)}/status`);
        const json = await res.json();
        if (json.success && json.data.status === 'PAID') {
          setPaidStatus('PAID');
          setDeliveredAccounts(json.data.deliveredAccounts || []);
          toast({
            title: `Thanh toán thành công đơn ${code}!`,
            description:
              json.data.deliveredAccounts?.length > 0
                ? 'Tài khoản đã được tự động bàn giao ngay bên dưới.'
                : 'Đơn nâng cấp chính chủ đã xác nhận — Admin sẽ gửi tài khoản qua Zalo hoặc Gmail trong 5–15 phút.',
            variant: 'success',
          });
        }
      } catch {
        // Silent retry next tick
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [quickOrder, paidStatus, toast]);

  const openQuickBuy = (p: ShopProduct) => {
    if (!isLoggedIn) {
      toast({
        title: 'Đăng nhập 1 chạm để mua nhanh',
        description: 'Tài khoản đã mua sẽ được lưu tự động và bảo hành trong mục Đơn hàng của bạn.',
        variant: 'info',
      });
      router.push('/login');
      return;
    }
    setQuickProduct(p);
    setQuickQty(1);
    setQuickNote(p.deliveryMode === 'UPGRADE_OWNER' ? userEmail : '');
    setQuickCoupon('');
    setQuickOrder(null);
    setPaidStatus('PENDING');
    setDeliveredAccounts([]);
  };

  const addToCart = async (product: ShopProduct) => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để thêm vào giỏ hàng', variant: 'warning' });
      router.push('/login');
      return;
    }
    setAddingId(product.id);
    try {
      const res = await fetch('/api/v1/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể thêm vào giỏ', description: json.error?.message, variant: 'error' });
        return;
      }
      setLiveCartCount((c) => c + 1);
      toast({ title: 'Đã thêm vào giỏ hàng', description: product.title, variant: 'success' });
    } finally {
      setAddingId(null);
    }
  };

  const createQuickVietQrOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickProduct) return;
    if (!isValidZaloPhone(quickZalo)) {
      toast({
        title: 'Vui lòng nhập số Zalo hợp lệ (bắt buộc)',
        description: 'Nhập SĐT Zalo Việt Nam (VD: 0912345678) để Admin gửi thông tin tài khoản qua Zalo hoặc Gmail.',
        variant: 'warning',
      });
      return;
    }
    if (quickProduct.deliveryMode === 'UPGRADE_OWNER' && !quickNote.trim()) {
      toast({
        title: 'Vui lòng nhập Email cần nâng cấp chính chủ',
        description: 'Gói chính chủ cần email tài khoản của bạn để tiến hành nâng cấp.',
        variant: 'warning',
      });
      return;
    }
    setCreatingQuick(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'VIETQR',
          directProductSlug: quickProduct.slug,
          quantity: quickQty,
          couponCode: quickCoupon.trim() || null,
          zaloPhone: quickZalo.trim(),
          note: quickNote.trim() || null,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể tạo mã VietQR', description: json.error?.message, variant: 'error' });
        return;
      }
      setQuickOrder(json.data);
      toast({ title: `Đã tạo mã VietQR cho đơn ${json.data.order.orderCode}`, variant: 'success' });
    } finally {
      setCreatingQuick(false);
    }
  };

  const verifyDevSandbox = async () => {
    if (!quickOrder?.sandboxWebhookDemo) return;
    setVerifyingSandbox(true);
    try {
      const res = await fetch('/api/v1/payments/webhook/vietqr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-eduspace-signature': quickOrder.sandboxWebhookDemo.signature,
        },
        body: quickOrder.sandboxWebhookDemo.payload,
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi xác minh Sandbox', description: json.error?.message, variant: 'error' });
        return;
      }
      const statusRes = await fetch(`/api/v1/orders/${encodeURIComponent(quickOrder.order.orderCode)}/status`);
      const statusJson = await statusRes.json();
      if (statusJson.success) {
        setPaidStatus('PAID');
        setDeliveredAccounts(statusJson.data.deliveredAccounts || []);
      }
      toast({ title: 'Xác minh thanh toán thành công!', variant: 'success' });
    } finally {
      setVerifyingSandbox(false);
    }
  };

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    toast({ title: `Đã sao chép ${label}`, variant: 'success' });
  };

  const quickUnit = quickProduct ? getEffectiveUnit(quickProduct, quickQty) : 0;
  const quickBase = quickProduct ? getEffectiveUnit(quickProduct, 1) : 0;
  const quickTotal = quickUnit * quickQty;
  const quickSaved = Math.max(0, (quickBase - quickUnit) * quickQty);

  return (
    <div className="space-y-6">
      {/* MMO HIGH-CONVERSION HERO */}
      <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
                <Flame className="h-3.5 w-3.5" /> Giá sỉ MMO · Mã MMO10 giảm thêm 10%
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/40">
                <Zap className="h-3.5 w-3.5" /> Quét VietQR tự động giao 24/7
              </span>
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Cửa hàng Tài khoản AI &amp; Phần mềm Bản quyền MMO
            </h1>
            <p className="text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              Chuyên <strong>ChatGPT Plus/Pro/Team</strong>, <strong>Gemini Ultra X20 / Veo3 Ultra</strong>,{' '}
              <strong>Perplexity Pro</strong>, <strong>Kling AI</strong>, <strong>ElevenLabs</strong>,{' '}
              <strong>CapCut Pro</strong>, <strong>Adobe Full App</strong>, <strong>Coursera</strong>,{' '}
              <strong>Quizlet</strong> &amp; <strong>VPN</strong> — giá nét căng, mua số lượng tự động áp giá sỉ, bảo
              hành rõ ràng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/orders">
              <Button variant="outline" size="sm" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                Tài khoản đã mua
              </Button>
            </Link>
            <Link href="/checkout">
              <Button size="sm" className="bg-amber-500 text-slate-950 hover:bg-amber-400">
                <ShoppingCart className="h-4 w-4" /> Giỏ hàng ({liveCartCount})
              </Button>
            </Link>
          </div>
        </div>

        {/* 4 MMO Trust Pillars */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { title: 'Giao hàng 5 giây', desc: 'Tự động trả tài khoản sau khi quét VietQR MB' },
            { title: 'Giá sỉ MMO tự động', desc: 'Mua từ 3–5 tài khoản tự động trừ giá sỉ' },
            { title: 'Bảo hành minh bạch', desc: 'Ghi rõ BH Full / BH 24h / Chính chủ gia hạn' },
            { title: 'Công cụ EduSpace Free', desc: 'Toàn bộ AI soạn đề & giáo án miễn phí 100%' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
              <p className="text-xs font-bold text-cyan-200">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FILTER BAR + QUICK BRAND CHIPS + VIEW SWITCHER */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {MAIN_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setTypeFilter(f.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  typeFilter === f.key
                    ? 'bg-primary text-white shadow-sm'
                    : 'border border-border bg-surface text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Tìm ChatGPT, Veo3, CapCut, Adobe, NordVPN..."
              className="w-full sm:w-72"
            />
            <div className="flex shrink-0 rounded-xl border border-border bg-surface p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Bảng giá MMO nhanh"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                  viewMode === 'table' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
                }`}
              >
                <List className="h-3.5 w-3.5" /> Bảng giá
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Dạng thẻ chi tiết"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                  viewMode === 'grid' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Thẻ
              </button>
            </div>
          </div>
        </div>

        {/* Brand quick-filter chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-muted">Lọc nhanh:</span>
          {QUICK_BRAND_CHIPS.map((brand) => {
            const active = search.toLowerCase() === brand.toLowerCase();
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setSearch(active ? '' : brand)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-ink text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-primary dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {brand}
              </button>
            );
          })}
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-xs font-semibold text-danger hover:underline"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* PRODUCT LISTING */}
      {filtered.length === 0 ? (
        <EmptyState title="Không tìm thấy gói tài khoản phù hợp" description="Thử xóa bộ lọc hoặc tìm từ khóa khác (VD: ChatGPT, Veo3, CapCut, Adobe)." />
      ) : viewMode === 'table' ? (
        /* COMPACT MMO PRICE BOARD (High-conversion fast-buy table) */
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-3.5">Dịch vụ &amp; Gói tài khoản</th>
                  <th className="px-3 py-3.5">Thời hạn &amp; Bảo hành</th>
                  <th className="px-3 py-3.5">Giao hàng / Kho</th>
                  <th className="px-3 py-3.5 text-right">Giá bán</th>
                  <th className="px-4 py-3.5 text-right">Mua nhanh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => {
                  const effective = getEffectiveUnit(p, 1);
                  const style = getCategoryStyle(p.categoryName, p.productType);
                  const Icon = style.icon;
                  return (
                    <tr key={p.id} className="transition hover:bg-indigo-50/40 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.cls}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display font-bold text-ink">{p.title}</span>
                              {p.isFlashSale && <Badge variant="danger">HOT</Badge>}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted">{p.summary}</p>
                            {p.bulkMinQty && p.bulkPriceVnd && (
                              <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                Giá sỉ MMO: mua ≥{p.bulkMinQty} chỉ {formatVnd(p.bulkPriceVnd)}/TK
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs">
                        <div className="font-bold text-ink">{p.durationLabel || 'Theo gói'}</div>
                        <div className="mt-0.5 text-muted">{p.warrantyLabel || 'Bảo hành Full'}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs">
                        {p.deliveryMode === 'UPGRADE_OWNER' ? (
                          <Badge variant="secondary">Nâng cấp chính chủ</Badge>
                        ) : (
                          <div className="space-y-1">
                            <Badge variant="success">Giao tự động 24/7</Badge>
                            <div className="text-[11px] text-muted">
                              {p.availableStock > 0 ? `Sẵn kho: ${p.availableStock} TK` : 'Đặt nhanh (nhận trong 5–15p)'}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right">
                        {p.salePriceVnd !== null && p.salePriceVnd < p.priceVnd && (
                          <div className="text-xs text-muted line-through">{formatVnd(p.priceVnd)}</div>
                        )}
                        <div className="font-display text-base font-extrabold text-primary tabular-nums">
                          {formatVnd(effective)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" onClick={() => openQuickBuy(p)}>
                            <QrCode className="h-3.5 w-3.5" /> Mua ngay
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={addingId === p.id}
                            onClick={() => addToCart(p)}
                            title="Thêm vào giỏ"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* DETAILED GRID VIEW */
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const effective = getEffectiveUnit(p, 1);
            const style = getCategoryStyle(p.categoryName, p.productType);
            const Icon = style.icon;
            return (
              <Card key={p.id} className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${style.cls}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <Badge variant="primary">{p.categoryName}</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      {p.isFlashSale && <Badge variant="danger">HOT</Badge>}
                      {p.durationLabel && <Badge variant="neutral">{p.durationLabel}</Badge>}
                    </div>
                  </div>

                  <h2 className="font-display text-base font-bold text-ink">{p.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{p.summary}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                    {p.warrantyLabel && <Badge variant="success">{p.warrantyLabel}</Badge>}
                    <Badge variant={p.deliveryMode === 'UPGRADE_OWNER' ? 'secondary' : 'neutral'}>
                      {p.deliveryMode === 'UPGRADE_OWNER'
                        ? 'Nâng cấp chính chủ'
                        : p.availableStock > 0
                        ? `Tự động giao · Sẵn ${p.availableStock} TK`
                        : 'Giao nhanh 5–15 phút'}
                    </Badge>
                  </div>

                  {p.bulkMinQty && p.bulkPriceVnd && (
                    <div className="mt-2.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                      Giá sỉ MMO: mua ≥{p.bulkMinQty} chỉ {formatVnd(p.bulkPriceVnd)}/tài khoản
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3 border-t border-border pt-4">
                  <div className="flex items-end justify-between">
                    <div>
                      {p.salePriceVnd !== null && p.salePriceVnd < p.priceVnd && (
                        <p className="text-xs text-muted line-through">{formatVnd(p.priceVnd)}</p>
                      )}
                      <p className="font-display text-2xl font-extrabold text-primary tabular-nums">
                        {formatVnd(effective)}
                      </p>
                    </div>
                    <p className="text-xs text-muted">Đã bán {p.soldCount}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" loading={addingId === p.id} onClick={() => addToCart(p)}>
                      <Tag className="h-3.5 w-3.5" /> Thêm giỏ
                    </Button>
                    <Button size="sm" onClick={() => openQuickBuy(p)}>
                      <QrCode className="h-3.5 w-3.5" /> Mua ngay
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* INSTANT 1-CLICK MMO QUICK-BUY & VIETQR MODAL */}
      <Modal
        open={Boolean(quickProduct)}
        onClose={() => setQuickProduct(null)}
        title={quickOrder ? `Thanh toán VietQR — ${quickOrder.order.orderCode}` : `Mua nhanh — ${quickProduct?.title || ''}`}
      >
        {quickProduct && !quickOrder && (
          <form onSubmit={createQuickVietQrOrder} className="space-y-4">
            <div className="rounded-xl border border-border bg-canvas p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">{quickProduct.title}</span>
                <Badge variant="success">{quickProduct.warrantyLabel || 'Bảo hành Full'}</Badge>
              </div>
              <p className="text-muted">{quickProduct.summary}</p>
              {quickProduct.bulkMinQty && quickProduct.bulkPriceVnd && (
                <p className="font-bold text-amber-700 dark:text-amber-300">
                  ★ Ưu đãi sỉ MMO: Mua từ {quickProduct.bulkMinQty} trở lên chỉ {formatVnd(quickProduct.bulkPriceVnd)}/TK
                </p>
              )}
            </div>

            {/* Quantity selector with bulk presets */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-ink">Số lượng cần mua</label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-border bg-surface">
                  <button
                    type="button"
                    onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-sm font-bold text-ink hover:bg-canvas"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={quickQty}
                    onChange={(e) => setQuickQty(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                    className="w-14 border-x border-border bg-transparent py-1.5 text-center text-sm font-bold text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuickQty((q) => Math.min(100, q + 1))}
                    className="px-3 py-1.5 text-sm font-bold text-ink hover:bg-canvas"
                  >
                    +
                  </button>
                </div>
                {[1, 3, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuickQty(preset)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                      quickQty === preset ? 'bg-primary text-white' : 'bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    x{preset}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Số Zalo nhận tài khoản *"
              type="tel"
              required
              value={quickZalo}
              onChange={(e) => setQuickZalo(e.target.value)}
              placeholder="VD: 0912345678 (Bắt buộc để Admin gửi TK qua Zalo)"
            />

            <Input
              label={
                quickProduct.deliveryMode === 'UPGRADE_OWNER'
                  ? 'Email tài khoản cần nâng cấp *'
                  : 'Email nhận thêm / Ghi chú bảo hành (tùy chọn)'
              }
              required={quickProduct.deliveryMode === 'UPGRADE_OWNER'}
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder={
                quickProduct.deliveryMode === 'UPGRADE_OWNER'
                  ? 'VD: emailcuaban@gmail.com'
                  : 'Ghi chú thêm cho Admin (nếu có)'
              }
            />

            <Input
              label="Mã giảm giá (tùy chọn — thử MMO10)"
              value={quickCoupon}
              onChange={(e) => setQuickCoupon(e.target.value)}
              placeholder="MMO10"
            />

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Đơn giá áp dụng ({quickQty} TK):</span>
                <span className="font-bold text-ink">{formatVnd(quickUnit)} / TK</span>
              </div>
              {quickSaved > 0 && (
                <div className="mt-1 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <span>Tiết kiệm giá sỉ MMO:</span>
                  <span>−{formatVnd(quickSaved)}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-indigo-200/70 pt-2">
                <span className="text-sm font-bold text-ink">Tổng thanh toán VietQR:</span>
                <span className="font-display text-xl font-extrabold text-primary">{formatVnd(quickTotal)}</span>
              </div>
            </div>

            <Button type="submit" loading={creatingQuick} className="w-full" size="lg">
              <QrCode className="h-4 w-4" /> Tạo mã VietQR thanh toán ngay
            </Button>
          </form>
        )}

        {quickOrder && paidStatus === 'PENDING' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-amber-500" />
                Đang tự động kiểm tra giao dịch VietQR...
              </span>
              <span className="font-display text-base font-extrabold text-primary">
                {formatVnd(quickOrder.order.totalVnd)}
              </span>
            </div>

            {quickOrder.paymentInfo.qrUrl && (
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={quickOrder.paymentInfo.qrUrl}
                  alt="VietQR thanh toán MB Bank"
                  className="h-60 w-60 rounded-2xl border border-border bg-white p-1.5 shadow-sm"
                />
              </div>
            )}

            <div className="space-y-2 rounded-xl border border-border bg-canvas p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span>Ngân hàng: <strong>{quickOrder.paymentInfo.bankId}</strong></span>
                <span>Chủ TK: <strong>{quickOrder.paymentInfo.accountName}</strong></span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Số tài khoản: <code className="font-bold text-ink">{quickOrder.paymentInfo.accountNo}</code></span>
                <button
                  type="button"
                  onClick={() => copyText(quickOrder.paymentInfo.accountNo, 'Số tài khoản')}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <Copy className="h-3 w-3" /> Chép STK
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Nội dung CK: <code className="font-bold text-primary">{quickOrder.paymentInfo.transferContent}</code></span>
                <button
                  type="button"
                  onClick={() => copyText(quickOrder.paymentInfo.transferContent, 'Nội dung CK')}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <Copy className="h-3 w-3" /> Chép mã đơn
                </button>
              </div>
            </div>

            <p className="flex items-start gap-2 text-[11px] text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              Chuyển đúng số tiền &amp; nội dung mã đơn — hệ thống tự động nhận tiền và trả tài khoản ngay trên màn hình này trong 5–10 giây.
            </p>

            {quickOrder.sandboxWebhookDemo && (
              <div className="rounded-xl border border-dashed border-primary/50 bg-indigo-50/40 p-3 dark:bg-indigo-950/20">
                <p className="text-[11px] font-bold text-primary">Môi trường Dev Sandbox:</p>
                <Button size="sm" className="mt-2" loading={verifyingSandbox} onClick={verifyDevSandbox}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Giả lập SePay xác minh thanh toán (Dev)
                </Button>
              </div>
            )}
          </div>
        )}

        {quickOrder && paidStatus === 'PAID' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 font-display text-lg font-extrabold text-emerald-800 dark:text-emerald-200">
                Thanh toán thành công đơn {quickOrder.order.orderCode}!
              </h3>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                {deliveredAccounts.length > 0
                  ? `Hệ thống đã bàn giao ${deliveredAccounts.length} tài khoản ngay bên dưới và lưu trong mục Đơn hàng.`
                  : 'Đơn hàng nâng cấp chính chủ / bàn giao thủ công đã xác nhận. Admin sẽ xử lý trong 5–15 phút.'}
              </p>
            </div>

            {deliveredAccounts.length > 0 && (
              <div className="space-y-2">
                {deliveredAccounts.map((acc, idx) => (
                  <div key={acc.id} className="rounded-xl border border-border bg-canvas p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-ink">
                        #{idx + 1} · {acc.productTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(acc.credential, 'Tài khoản')}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        <Copy className="h-3 w-3" /> Sao chép
                      </button>
                    </div>
                    <code className="mt-2 block break-all rounded-lg bg-surface p-2 font-mono text-xs text-ink">
                      {acc.credential}
                    </code>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setQuickProduct(null)}>
                Đóng
              </Button>
              <Link href="/orders">
                <Button size="sm">Xem trong Đơn hàng của tôi →</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
