'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import type { BrandingConfig } from '@/lib/branding';
import type { IntegrationStatus } from '@/lib/adapters';
import { Badge, Button, Card, DataTable, Input, Modal, Select, Tabs } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ZeroCostGuardPanel } from '@/modules/admin/ZeroCostGuardPanel';
import { MmoStockModal } from '@/modules/admin/MmoStockModal';
import { OrderDeliveryModal, type DeliverableOrderInfo } from '@/modules/admin/OrderDeliveryModal';
import { buildZaloChatUrl } from '@/modules/ecommerce/zalo-helper';
import { formatNumber, formatVnd } from '@/lib/utils';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Coins,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Mail,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Tag,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  status: string;
  isSampleData: boolean;
  roles: string[];
  creditBalance: number;
  planTier: string;
}

interface AdminProductRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  productType: 'DIGITAL' | 'BUNDLE' | 'CREDIT_PACK' | 'PLAN';
  categoryName: string;
  priceVnd: number;
  salePriceVnd: number | null;
  creditGrant: number;
  planTierGrant: string | null;
  fileKey: string;
  fileVersion: string;
  maxDownloads: number;
  soldCount: number;
  isFlashSale: boolean;
  isFeatured: boolean;
}

interface AdminOrderRow {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  itemsSummary: string;
  note: string | null;
  zaloPhone: string | null;
  deliveredCredentials: string[];
  couponCode: string | null;
  totalVnd: number;
  status: string;
  paymentProvider: string;
  providerTxId: string | null;
  createdAt: string;
}

interface AdminCouponRow {
  id: string;
  code: string;
  description: string;
  discountType: string;
  value: number;
  minOrderVnd: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

interface SubscriberRow {
  id: string;
  email: string;
  locale: string;
  subscribedAt: string;
}

interface LandingSecRow {
  id: string;
  key: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string | null;
  subtitleEn: string | null;
  isVisible: boolean;
  sortOrder: number;
}

interface AuditRow {
  id: string;
  action: string;
  targetType: string | null;
  actorEmail: string;
  createdAt: string;
}

const EMPTY_PRODUCT_FORM = {
  id: '',
  title: '',
  summary: '',
  description: '',
  productType: 'AI_ACCOUNT' as string,
  categoryName: 'ChatGPT',
  priceVnd: 90000,
  salePriceVnd: 0,
  creditGrant: 0,
  planTierGrant: '',
  fileKey: '',
  fileVersion: '1.0',
  maxDownloads: 10,
  isFlashSale: false,
  isFeatured: true,
};

export function AdminDashboardClient({
  adminEmail,
  kpis,
  paymentSummary,
  initialBranding,
  initialSections,
  initialUsers,
  initialProducts,
  initialOrders,
  initialCoupons,
  initialSubscribers,
  auditLogs,
  integrations,
}: {
  adminEmail: string;
  kpis: {
    totalUsers: number;
    activePlans: number;
    totalResources: number;
    totalClassrooms: number;
    totalPosts: number;
    totalProducts: number;
    totalRevenueVnd: number;
    pendingOrdersCount: number;
    totalSubscribers: number;
  };
  paymentSummary: {
    bankId: string;
    accountNo: string;
    accountName: string;
    sepayConfigured: boolean;
    emailFrom: string;
    r2PublicUrl: string;
    appUrl: string;
  };
  initialBranding: BrandingConfig;
  initialSections: LandingSecRow[];
  initialUsers: AdminUserRow[];
  initialProducts: AdminProductRow[];
  initialOrders: AdminOrderRow[];
  initialCoupons: AdminCouponRow[];
  initialSubscribers: SubscriberRow[];
  auditLogs: AuditRow[];
  integrations: IntegrationStatus[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useApp();

  const [tab, setTab] = useState('overview');

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (
      qTab &&
      ['overview', 'cost-guard', 'products', 'orders', 'coupons', 'email', 'users', 'landing', 'branding', 'audit'].includes(qTab)
    ) {
      setTab(qTab);
    }
  }, [searchParams]);

  // Integrations live diagnostic state
  const [testingSvc, setTestingSvc] = useState<string | null>(null);
  const [diagResults, setDiagResults] = useState<Record<string, { ok: boolean; message: string }>>({});

  // Products CRUD state
  const [products, setProducts] = useState(initialProducts);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [stockModalProduct, setStockModalProduct] = useState<{ id: string; title: string } | null>(null);

  // Orders & Payments state
  const [orders, setOrders] = useState(initialOrders);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [deliveryOrder, setDeliveryOrder] = useState<DeliverableOrderInfo | null>(null);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  // Coupons state
  const [coupons, setCoupons] = useState(initialCoupons);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
    value: 20,
    minOrderVnd: 0,
    usageLimit: 100,
    expiresAt: '',
  });
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Email Center state
  const [emailMode, setEmailMode] = useState<'single' | 'newsletter'>('single');
  const [emailTo, setEmailTo] = useState(adminEmail);
  const [emailSubject, setEmailSubject] = useState('[EduSpace] Thông báo cập nhật mới');
  const [emailMessage, setEmailMessage] = useState('Xin chào thầy/cô,\n\nEduSpace vừa nâng cấp bộ công cụ AI Studio Giáo viên, Trộn Đề Pro và Classroom Screen Pro.\n\nTrân trọng!');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Users / Landing / Branding state
  const [users, setUsers] = useState(initialUsers);
  const [sections, setSections] = useState(initialSections);
  const [savingLanding, setSavingLanding] = useState(false);
  const [brandingForm, setBrandingForm] = useState(initialBranding);
  const [savingBranding, setSavingBranding] = useState(false);

  /* ================= INTEGRATION DIAGNOSTICS ================= */
  const runDiagnostic = async (service: 'gemini' | 'email' | 'r2' | 'payments') => {
    setTestingSvc(service);
    try {
      const res = await fetch('/api/v1/admin/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service }),
      });
      const json = await res.json();
      if (json.success) {
        setDiagResults((prev) => ({ ...prev, [service]: { ok: json.data.ok, message: json.data.message } }));
        toast({
          title: json.data.ok ? `Kết nối ${service.toUpperCase()} thành công` : `Lỗi kết nối ${service.toUpperCase()}`,
          description: json.data.message,
          variant: json.data.ok ? 'success' : 'error',
        });
      } else {
        toast({ title: 'Không thể kiểm tra', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setTestingSvc(null);
    }
  };

  /* ================= PRODUCTS CRUD ================= */
  const openCreateProduct = () => {
    setProductForm(EMPTY_PRODUCT_FORM);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: AdminProductRow) => {
    setProductForm({
      id: p.id,
      title: p.title,
      summary: p.summary,
      description: p.description,
      productType: p.productType,
      categoryName: p.categoryName,
      priceVnd: p.priceVnd,
      salePriceVnd: p.salePriceVnd ?? 0,
      creditGrant: p.creditGrant,
      planTierGrant: p.planTierGrant || '',
      fileKey: p.fileKey,
      fileVersion: p.fileVersion,
      maxDownloads: p.maxDownloads,
      isFlashSale: p.isFlashSale,
      isFeatured: p.isFeatured,
    });
    setProductModalOpen(true);
  };

  const handleUploadProductFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'products');
      const res = await fetch('/api/v1/storage/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (json.success) {
        setProductForm((prev) => ({ ...prev, fileKey: json.data.key }));
        toast({ title: 'Đã tải tệp lên Cloudflare R2!', description: json.data.key, variant: 'success' });
      } else {
        toast({ title: 'Tải tệp thất bại', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const isEdit = Boolean(productForm.id);
      const payload = {
        ...(isEdit ? { id: productForm.id } : {}),
        title: productForm.title,
        summary: productForm.summary,
        description: productForm.description || null,
        productType: productForm.productType,
        categoryName: productForm.categoryName,
        priceVnd: Number(productForm.priceVnd),
        salePriceVnd: Number(productForm.salePriceVnd) > 0 ? Number(productForm.salePriceVnd) : null,
        creditGrant: Number(productForm.creditGrant) || 0,
        planTierGrant: productForm.planTierGrant || null,
        fileKey: productForm.fileKey || null,
        fileVersion: productForm.fileVersion || '1.0',
        maxDownloads: Number(productForm.maxDownloads) || 10,
        isFlashSale: productForm.isFlashSale,
        isFeatured: productForm.isFeatured,
      };
      const res = await fetch('/api/v1/admin/products', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể lưu sản phẩm', description: json.error?.message, variant: 'error' });
        return;
      }
      const p = json.data;
      const mapped: AdminProductRow = {
        id: p.id,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        description: p.description || '',
        productType: p.productType,
        categoryName: p.categoryName,
        priceVnd: p.priceVnd,
        salePriceVnd: p.salePriceVnd,
        creditGrant: p.creditGrant,
        planTierGrant: p.planTierGrant,
        fileKey: p.fileKey || '',
        fileVersion: p.fileVersion,
        maxDownloads: p.maxDownloads,
        soldCount: p.soldCount ?? 0,
        isFlashSale: p.isFlashSale,
        isFeatured: p.isFeatured,
      };
      setProducts((prev) => (isEdit ? prev.map((x) => (x.id === mapped.id ? mapped : x)) : [mapped, ...prev]));
      setProductModalOpen(false);
      toast({ title: isEdit ? 'Đã cập nhật sản phẩm!' : 'Đã thêm sản phẩm mới lên Cửa hàng!', variant: 'success' });
      router.refresh();
    } finally {
      setSavingProduct(false);
    }
  };

  const deleteProduct = async (id: string, title: string) => {
    if (!confirm(`Xóa sản phẩm "${title}" khỏi cửa hàng?`)) return;
    const res = await fetch(`/api/v1/admin/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast({ title: 'Đã xóa sản phẩm', variant: 'success' });
    } else {
      toast({ title: 'Không thể xóa', description: json.error?.message, variant: 'error' });
    }
  };

  /* ================= ORDERS & PAYMENTS ================= */
  const confirmOrderPayment = async (order: AdminOrderRow) => {
    setProcessingOrderId(order.id);
    try {
      const res = await fetch('/api/v1/admin/orders/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode: order.orderCode }),
      });
      const json = await res.json();
      if (json.success) {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: 'PAID' } : o)));
        toast({
          title: `Đã xác nhận đơn ${order.orderCode}!`,
          description: 'Quyền tải file / AI Credit / Gói thành viên & Email xác nhận đã được kích hoạt tự động.',
          variant: 'success',
        });
        router.refresh();
      } else {
        toast({ title: 'Không thể xác nhận thanh toán', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setProcessingOrderId(null);
    }
  };

  const updateOrderStatus = async (order: AdminOrderRow, status: 'CANCELLED' | 'REFUNDED') => {
    const label = status === 'REFUNDED' ? 'Hoàn tiền & thu hồi quyền' : 'Hủy đơn hàng';
    if (!confirm(`${label} cho đơn ${order.orderCode}?`)) return;
    setProcessingOrderId(order.id);
    try {
      const res = await fetch('/api/v1/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, status }),
      });
      const json = await res.json();
      if (json.success) {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
        toast({ title: `Đã chuyển đơn ${order.orderCode} sang ${status}`, variant: 'success' });
      } else {
        toast({ title: 'Lỗi cập nhật đơn hàng', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setProcessingOrderId(null);
    }
  };

  /* ================= COUPONS ================= */
  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCoupon(true);
    try {
      const res = await fetch('/api/v1/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...couponForm,
          usageLimit: couponForm.usageLimit || null,
          expiresAt: couponForm.expiresAt || null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        const c = json.data;
        setCoupons((prev) => [
          {
            id: c.id,
            code: c.code,
            description: c.description || '',
            discountType: c.discountType,
            value: c.value,
            minOrderVnd: c.minOrderVnd,
            maxDiscount: c.maxDiscount,
            usageLimit: c.usageLimit,
            usedCount: c.usedCount,
            isActive: c.isActive,
            expiresAt: c.expiresAt ? String(c.expiresAt).slice(0, 10) : null,
          },
          ...prev,
        ]);
        setCouponForm({ ...couponForm, code: '', description: '' });
        toast({ title: `Đã tạo mã giảm giá ${c.code}!`, variant: 'success' });
      } else {
        toast({ title: 'Không thể tạo mã giảm giá', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSavingCoupon(false);
    }
  };

  const toggleCoupon = async (c: AdminCouponRow) => {
    const res = await fetch('/api/v1/admin/coupons', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    const json = await res.json();
    if (json.success) {
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? { ...x, isActive: !c.isActive } : x)));
    }
  };

  const deleteCoupon = async (id: string) => {
    const res = await fetch(`/api/v1/admin/coupons?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) {
      setCoupons((prev) => prev.filter((x) => x.id !== id));
      toast({ title: 'Đã xóa mã giảm giá', variant: 'success' });
    }
  };

  /* ================= EMAIL DISPATCH ================= */
  const sendAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingEmail(true);
    try {
      const res = await fetch('/api/v1/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: emailMode,
          to: emailMode === 'single' ? emailTo : undefined,
          subject: emailSubject,
          message: emailMessage,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast({
          title: `Đã gửi thành công ${json.data.sentCount}/${json.data.totalRecipients} email (${json.data.mode})`,
          variant: 'success',
        });
      } else {
        toast({ title: 'Gửi email thất bại', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSendingEmail(false);
    }
  };

  /* ================= USERS, LANDING, BRANDING ================= */
  const updateUser = async (userId: string, body: { roleCode?: string; status?: string; creditDelta?: number }) => {
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...body }),
    });
    const json = await res.json();
    if (json.success) {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          return {
            ...u,
            roles: body.roleCode ? [body.roleCode] : u.roles,
            status: body.status || u.status,
            creditBalance: json.data.creditBalance !== undefined ? json.data.creditBalance : u.creditBalance,
          };
        })
      );
      toast({ title: 'Đã cập nhật tài khoản thành công', variant: 'success' });
    } else {
      toast({ title: 'Từ chối cập nhật', description: json.error?.message, variant: 'error' });
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSections(copy.map((s, i) => ({ ...s, sortOrder: i + 1 })));
  };

  const saveLanding = async () => {
    setSavingLanding(true);
    try {
      const res = await fetch('/api/v1/admin/landing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections }),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: 'Đã lưu cấu hình Landing Page CMS!', variant: 'success' });
        router.refresh();
      } else {
        toast({ title: 'Không thể lưu Landing Page', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSavingLanding(false);
    }
  };

  const saveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      const res = await fetch('/api/v1/admin/branding', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandingForm),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: 'Đã cập nhật thương hiệu White-label!', variant: 'success' });
        router.refresh();
      } else {
        toast({ title: 'Lỗi cập nhật branding', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSavingBranding(false);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'overview', label: 'Tổng quan & API' },
          { key: 'cost-guard', label: 'Bảo vệ 0đ & Data' },
          { key: 'products', label: `Sản phẩm (${products.length})` },
          { key: 'orders', label: `Đơn hàng (${orders.length})` },
          { key: 'coupons', label: `Mã giảm giá (${coupons.length})` },
          { key: 'email', label: 'Email & Bản tin' },
          { key: 'users', label: `Người dùng (${users.length})` },
          { key: 'landing', label: 'Landing CMS' },
          { key: 'branding', label: 'Branding' },
          { key: 'audit', label: 'Audit Log' },
        ]}
      />

      {/* 0. ZERO-COST DATA & QUOTA GUARDRAILS */}
      {tab === 'cost-guard' && <ZeroCostGuardPanel />}

      {/* 1. OVERVIEW & LIVE DIAGNOSTICS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-semibold text-muted">Doanh thu đã thu (PAID)</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-emerald-600 tabular-nums">
                {formatVnd(kpis.totalRevenueVnd)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Đơn chờ xác nhận thanh toán</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-amber-600 tabular-nums">
                {formatNumber(kpis.pendingOrdersCount)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Sản phẩm trên Cửa hàng</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-primary tabular-nums">
                {formatNumber(kpis.totalProducts)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Tổng người dùng</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                {formatNumber(kpis.totalUsers)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Gói đang hoạt động</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">{formatNumber(kpis.activePlans)}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Lớp học đang mở</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">{formatNumber(kpis.totalClassrooms)}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Bài viết Blog</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">{formatNumber(kpis.totalPosts)}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-muted">Đăng ký bản tin Email</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">{formatNumber(kpis.totalSubscribers)}</p>
            </Card>
          </div>

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                  <Activity className="h-4 w-4 text-primary" /> Trạng thái kết nối Dịch vụ &amp; Kiểm tra trực tiếp
                </h3>
                <p className="text-xs text-muted">
                  Nhấn &ldquo;Kiểm tra ngay&rdquo; để ping trực tiếp Gemini AI, Resend Email, Cloudflare R2 hoặc VietQR từ máy chủ hiện tại.
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {integrations.map((intg) => {
                const testable = ['gemini', 'email', 'r2', 'payments'].includes(intg.key);
                const diag = diagResults[intg.key];
                return (
                  <div key={intg.key} className="space-y-2 rounded-xl border border-border bg-canvas p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-ink">{intg.label}</p>
                        <p className="mt-0.5 text-xs text-muted">Env: {intg.requiredEnv.join(', ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={intg.configured ? 'success' : 'accent'}>
                          {intg.configured ? 'LIVE' : 'SANDBOX'}
                        </Badge>
                        {testable && (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={testingSvc === intg.key}
                            onClick={() => runDiagnostic(intg.key as 'gemini' | 'email' | 'r2' | 'payments')}
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Kiểm tra
                          </Button>
                        )}
                      </div>
                    </div>
                    {diag && (
                      <p
                        className={`rounded-lg px-3 py-2 text-xs font-medium ${
                          diag.ok
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                        }`}
                      >
                        {diag.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* 2. PRODUCTS & E-COMMERCE CRUD */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">Quản lý Sản phẩm &amp; Cửa hàng E-commerce</h2>
              <p className="text-xs text-muted">
                Thêm/sửa học liệu số, gói AI Credit, gói thành viên và gắn tệp tải xuống trực tiếp từ Cloudflare R2.
              </p>
            </div>
            <Button onClick={openCreateProduct}>
              <Plus className="h-4 w-4" /> Thêm sản phẩm mới
            </Button>
          </div>

          <DataTable
            data={products}
            emptyTitle="Chưa có sản phẩm nào. Nhấn 'Thêm sản phẩm mới' để mở bán trên /shop."
            columns={[
              {
                key: 'title',
                header: 'Sản phẩm',
                render: (p) => (
                  <div className="max-w-xs">
                    <p className="font-bold text-ink">{p.title}</p>
                    <p className="line-clamp-1 text-xs text-muted">{p.summary}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge variant="neutral">{p.productType}</Badge>
                      {p.isFlashSale && <Badge variant="danger">Flash Sale</Badge>}
                      {p.isFeatured && <Badge variant="primary">Nổi bật</Badge>}
                      {p.fileKey && <Badge variant="success">Có file R2</Badge>}
                    </div>
                  </div>
                ),
              },
              {
                key: 'price',
                header: 'Giá bán',
                render: (p) => (
                  <div className="text-xs">
                    {p.salePriceVnd ? (
                      <>
                        <p className="text-muted line-through">{formatVnd(p.priceVnd)}</p>
                        <p className="font-bold text-primary">{formatVnd(p.salePriceVnd)}</p>
                      </>
                    ) : (
                      <p className="font-bold text-ink">{formatVnd(p.priceVnd)}</p>
                    )}
                    {p.creditGrant > 0 && <p className="text-emerald-600">+{p.creditGrant} AI Credit</p>}
                    {p.planTierGrant && <p className="text-primary">Gói {p.planTierGrant}</p>}
                  </div>
                ),
              },
              {
                key: 'sold',
                header: 'Đã bán',
                render: (p) => <span className="font-mono text-xs font-bold">{p.soldCount}</span>,
              },
              {
                key: 'actions',
                header: 'Thao tác',
                render: (p) => (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button size="sm" variant="primary" onClick={() => setStockModalProduct({ id: p.id, title: p.title })}>
                      Kho Account
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditProduct(p)}>
                      <Edit3 className="h-3.5 w-3.5" /> Sửa
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteProduct(p.id, p.title)}>
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                ),
              },
            ]}
          />

          <MmoStockModal
            product={stockModalProduct}
            onClose={() => setStockModalProduct(null)}
            onStockChanged={() => router.refresh()}
          />

          <Modal
            open={productModalOpen}
            onClose={() => setProductModalOpen(false)}
            title={productForm.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới lên Cửa hàng'}
          >
            <form onSubmit={saveProduct} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
              <Input
                label="Tên sản phẩm *"
                required
                value={productForm.title}
                onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                placeholder="VD: ChatGPT Plus Chính chủ (1 tháng)"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Loại sản phẩm"
                  value={productForm.productType}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      productType: e.target.value as typeof productForm.productType,
                    })
                  }
                  options={[
                    { value: 'AI_ACCOUNT', label: 'Tài khoản AI (ChatGPT, Gemini, Veo3...)' },
                    { value: 'DESIGN_TOOL', label: 'Thiết kế & Video (CapCut, Adobe...)' },
                    { value: 'STUDY_ACCOUNT', label: 'Học tập (Coursera, Quizlet...)' },
                    { value: 'VPN_ENTERTAINMENT', label: 'VPN, Bảo mật & Giải trí' },
                    { value: 'DIGITAL', label: 'Sản phẩm số (File tải xuống)' },
                    { value: 'BUNDLE', label: 'Combo sản phẩm' },
                  ]}
                />
                <Input
                  label="Danh mục"
                  value={productForm.categoryName}
                  onChange={(e) => setProductForm({ ...productForm, categoryName: e.target.value })}
                />
              </div>
              <Input
                label="Mô tả ngắn *"
                required
                value={productForm.summary}
                onChange={(e) => setProductForm({ ...productForm, summary: e.target.value })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Giá gốc (VNĐ)"
                  type="number"
                  min={0}
                  required
                  value={productForm.priceVnd}
                  onChange={(e) => setProductForm({ ...productForm, priceVnd: Number(e.target.value) })}
                />
                <Input
                  label="Giá khuyến mãi (0 = không giảm)"
                  type="number"
                  min={0}
                  value={productForm.salePriceVnd}
                  onChange={(e) => setProductForm({ ...productForm, salePriceVnd: Number(e.target.value) })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Cộng AI Credit khi mua"
                  type="number"
                  min={0}
                  value={productForm.creditGrant}
                  onChange={(e) => setProductForm({ ...productForm, creditGrant: Number(e.target.value) })}
                />
                <Select
                  label="Kích hoạt Gói thành viên"
                  value={productForm.planTierGrant}
                  onChange={(e) => setProductForm({ ...productForm, planTierGrant: e.target.value })}
                  options={[
                    { value: '', label: 'Không áp dụng' },
                    { value: 'BASIC', label: 'Gói Basic (200 AI Credit)' },
                    { value: 'PRO', label: 'Gói Pro (1.000 AI Credit)' },
                    { value: 'SCHOOL', label: 'Gói School' },
                  ]}
                />
              </div>

              {/* Direct Cloudflare R2 Upload */}
              <div className="rounded-xl border border-border bg-canvas p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">Tệp học liệu số (Cloudflare R2)</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingFile ? 'Đang tải...' : 'Tải file lên R2'}
                    <input
                      type="file"
                      accept=".pdf,.docx,.pptx,.xlsx,.zip,.png,.jpg,.webp"
                      onChange={handleUploadProductFile}
                      className="hidden"
                      disabled={uploadingFile}
                    />
                  </label>
                </div>
                <Input
                  value={productForm.fileKey}
                  onChange={(e) => setProductForm({ ...productForm, fileKey: e.target.value })}
                  placeholder="products/... (tự điền sau khi tải lên R2)"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-ink">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                    className="accent-primary"
                  />
                  Hiển thị Nổi bật
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.isFlashSale}
                    onChange={(e) => setProductForm({ ...productForm, isFlashSale: e.target.checked })}
                    className="accent-primary"
                  />
                  Gắn nhãn Flash Sale
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="ghost" onClick={() => setProductModalOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit" loading={savingProduct}>
                  <Package className="h-4 w-4" />
                  {productForm.id ? 'Lưu thay đổi' : 'Đăng bán ngay'}
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      )}

      {/* 3. ORDERS & PAYMENTS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <Card className="border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
                  <CreditCard className="h-4 w-4 text-emerald-600" /> Cấu hình Thanh toán VietQR &amp; SePay
                </h3>
                <p className="text-xs text-muted">
                  Tài khoản nhận tiền:{' '}
                  <strong className="text-ink">
                    {paymentSummary.bankId || 'Chưa đặt'} · {paymentSummary.accountNo || '—'} · {paymentSummary.accountName || '—'}
                  </strong>
                </p>
                <p className="text-xs text-muted">
                  Webhook SePay tự động:{' '}
                  <code className="rounded bg-surface px-1.5 py-0.5 text-[11px] font-semibold">
                    {paymentSummary.appUrl}/api/v1/payments/webhook/sepay
                  </code>
                </p>
              </div>
              <Badge variant={paymentSummary.sepayConfigured ? 'success' : 'accent'}>
                {paymentSummary.sepayConfigured ? 'SePay Tự động: LIVE' : 'Xác nhận thủ công'}
              </Badge>
            </div>
          </Card>

          <DataTable
            data={orders}
            emptyTitle="Chưa có đơn hàng nào trong hệ thống."
            columns={[
              {
                key: 'code',
                header: 'Mã đơn & Thời gian',
                render: (o) => (
                  <div>
                    <p className="font-mono text-xs font-bold text-primary">{o.orderCode}</p>
                    <p className="text-[11px] text-muted">{o.createdAt}</p>
                  </div>
                ),
              },
              {
                key: 'customer',
                header: 'Khách hàng, Zalo & Sản phẩm',
                render: (o) => (
                  <div className="max-w-xs space-y-1">
                    <p className="text-xs font-bold text-ink">{o.customerName}</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-muted">{o.customerEmail}</span>
                      {o.zaloPhone && (
                        <a
                          href={buildZaloChatUrl(o.zaloPhone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 font-semibold text-sky-700 hover:bg-sky-200 dark:bg-sky-950/60 dark:text-sky-300"
                          title="Mở chat Zalo với khách hàng"
                        >
                          <MessageCircle className="h-3 w-3" /> Zalo {o.zaloPhone}
                        </a>
                      )}
                    </div>
                    <p className="line-clamp-2 text-xs text-ink">{o.itemsSummary}</p>
                    {o.note && (
                      <p className="line-clamp-2 rounded bg-canvas px-1.5 py-0.5 text-[11px] text-muted">
                        Ghi chú: {o.note}
                      </p>
                    )}
                    {o.deliveredCredentials.length > 0 && (
                      <Badge variant="success">
                        Đã lưu {o.deliveredCredentials.length} TK bàn giao
                      </Badge>
                    )}
                  </div>
                ),
              },
              {
                key: 'total',
                header: 'Tổng tiền',
                render: (o) => (
                  <div className="text-xs">
                    <p className="font-bold text-ink">{formatVnd(o.totalVnd)}</p>
                    {o.couponCode && <Badge variant="neutral">Mã {o.couponCode}</Badge>}
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Trạng thái',
                render: (o) => (
                  <Badge
                    variant={
                      o.status === 'PAID'
                        ? 'success'
                        : o.status === 'PENDING'
                        ? 'accent'
                        : 'danger'
                    }
                  >
                    {o.status}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: 'Xử lý & Gửi TK',
                render: (o) => (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant={o.status === 'PAID' ? 'primary' : 'outline'}
                      onClick={() => setDeliveryOrder(o)}
                    >
                      <Send className="h-3.5 w-3.5" /> Gửi TK (Web / Zalo / Gmail)
                    </Button>
                    {o.zaloPhone && (
                      <a
                        href={buildZaloChatUrl(o.zaloPhone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                        title={`Mở Zalo ${o.zaloPhone}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Zalo
                      </a>
                    )}
                    {o.status === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          loading={processingOrderId === o.id}
                          onClick={() => confirmOrderPayment(o)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Xác nhận thu tiền
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={processingOrderId === o.id}
                          onClick={() => updateOrderStatus(o, 'CANCELLED')}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Hủy
                        </Button>
                      </>
                    )}
                    {o.status === 'PAID' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={processingOrderId === o.id}
                        onClick={() => updateOrderStatus(o, 'REFUNDED')}
                      >
                        Hoàn tiền
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />

          <OrderDeliveryModal
            order={deliveryOrder}
            onClose={() => setDeliveryOrder(null)}
            onDelivered={() => router.refresh()}
          />
        </div>
      )}

      {/* 4. COUPONS */}
      {tab === 'coupons' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Tag className="h-4 w-4 text-primary" /> Tạo mã giảm giá mới
            </h2>
            <form onSubmit={createCoupon} className="space-y-3">
              <Input
                label="Mã giảm giá *"
                required
                placeholder="VD: EDUSPACE20"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              />
              <Input
                label="Mô tả"
                placeholder="Giảm 20% mừng năm học mới"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Loại giảm"
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value as 'PERCENT' | 'FIXED' })}
                  options={[
                    { value: 'PERCENT', label: 'Phần trăm (%)' },
                    { value: 'FIXED', label: 'Số tiền cố định (VNĐ)' },
                  ]}
                />
                <Input
                  label={couponForm.discountType === 'PERCENT' ? 'Giảm (%)' : 'Giảm (VNĐ)'}
                  type="number"
                  min={1}
                  required
                  value={couponForm.value}
                  onChange={(e) => setCouponForm({ ...couponForm, value: Number(e.target.value) })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Đơn tối thiểu (VNĐ)"
                  type="number"
                  min={0}
                  value={couponForm.minOrderVnd}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderVnd: Number(e.target.value) })}
                />
                <Input
                  label="Giới hạn lượt dùng"
                  type="number"
                  min={1}
                  value={couponForm.usageLimit}
                  onChange={(e) => setCouponForm({ ...couponForm, usageLimit: Number(e.target.value) })}
                />
              </div>
              <Input
                label="Ngày hết hạn (tùy chọn)"
                type="date"
                value={couponForm.expiresAt}
                onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
              />
              <Button type="submit" className="w-full" loading={savingCoupon}>
                <Plus className="h-4 w-4" /> Tạo mã giảm giá
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-7">
            <DataTable
              data={coupons}
              emptyTitle="Chưa có mã giảm giá nào."
              columns={[
                {
                  key: 'code',
                  header: 'Mã & Mô tả',
                  render: (c) => (
                    <div>
                      <p className="font-mono text-sm font-extrabold text-primary">{c.code}</p>
                      <p className="text-xs text-muted">{c.description || '—'}</p>
                    </div>
                  ),
                },
                {
                  key: 'value',
                  header: 'Mức giảm',
                  render: (c) => (
                    <span className="text-xs font-bold text-ink">
                      {c.discountType === 'PERCENT' ? `${c.value}%` : formatVnd(c.value)}
                    </span>
                  ),
                },
                {
                  key: 'usage',
                  header: 'Lượt dùng',
                  render: (c) => (
                    <span className="font-mono text-xs">
                      {c.usedCount} / {c.usageLimit ?? '∞'}
                    </span>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Trạng thái',
                  render: (c) => (
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant={c.isActive ? 'secondary' : 'outline'} onClick={() => toggleCoupon(c)}>
                        {c.isActive ? 'Đang bật' : 'Đã tắt'}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteCoupon(c.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* 5. EMAIL & NEWSLETTER */}
      {tab === 'email' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                  <Mail className="h-4 w-4 text-primary" /> Gửi Email &amp; Bản tin qua Resend
                </h2>
                <p className="text-xs text-muted">Người gửi mặc định: {paymentSummary.emailFrom}</p>
              </div>
              <Button size="sm" variant="outline" loading={testingSvc === 'email'} onClick={() => runDiagnostic('email')}>
                Gửi thử tới email tôi
              </Button>
            </div>

            <form onSubmit={sendAdminEmail} className="space-y-3">
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={emailMode === 'single' ? 'primary' : 'outline'}
                  onClick={() => setEmailMode('single')}
                >
                  Gửi tới 1 người nhận
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={emailMode === 'newsletter' ? 'primary' : 'outline'}
                  onClick={() => setEmailMode('newsletter')}
                >
                  Gửi toàn bộ Bản tin ({initialSubscribers.length})
                </Button>
              </div>

              {emailMode === 'single' && (
                <Input
                  label="Email người nhận *"
                  type="email"
                  required
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                />
              )}
              <Input
                label="Tiêu đề Email *"
                required
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
              />
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Nội dung Email *</label>
                <textarea
                  rows={6}
                  required
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas p-3 text-sm text-ink"
                />
              </div>
              <Button type="submit" loading={sendingEmail}>
                <Send className="h-4 w-4" />
                {emailMode === 'single' ? 'Gửi Email ngay' : `Gửi Bản tin tới ${initialSubscribers.length} người`}
              </Button>
            </form>
          </Card>

          <Card className="space-y-3 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-ink">
              Danh sách đăng ký Bản tin ({initialSubscribers.length})
            </h3>
            {initialSubscribers.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">Chưa có người đăng ký bản tin.</p>
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto">
                {initialSubscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-ink">{sub.email}</span>
                    <span className="text-muted">{sub.subscribedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* 6. USERS, RBAC & AI CREDITS */}
      {tab === 'users' && (
        <DataTable
          data={users}
          columns={[
            {
              key: 'user',
              header: 'Người dùng',
              render: (u) => (
                <div>
                  <p className="font-semibold text-ink">{u.fullName}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                </div>
              ),
            },
            {
              key: 'plan',
              header: 'Gói & AI Credit',
              render: (u) => (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge variant="primary">{u.planTier}</Badge>
                  <span className="font-bold text-ink">{formatNumber(u.creditBalance)} AI</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateUser(u.id, { creditDelta: 100 })}
                    title="Cộng thêm 100 AI Credit"
                  >
                    <Coins className="h-3 w-3" /> +100
                  </Button>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'Vai trò (10-Role RBAC)',
              render: (u) => (
                <Select
                  aria-label={`Vai trò của ${u.email}`}
                  value={u.roles[0] || 'TEACHER'}
                  onChange={(e) => updateUser(u.id, { roleCode: e.target.value })}
                  options={[
                    { value: 'STUDENT', label: 'Student' },
                    { value: 'PARENT', label: 'Parent' },
                    { value: 'TEACHER', label: 'Teacher' },
                    { value: 'CREATOR', label: 'Creator' },
                    { value: 'SCHOOL', label: 'School' },
                    { value: 'EDITOR', label: 'Editor' },
                    { value: 'MODERATOR', label: 'Moderator' },
                    { value: 'ADMIN', label: 'Admin' },
                    { value: 'SUPER_ADMIN', label: 'Super Admin' },
                  ]}
                />
              ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (u) => (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={u.status === 'ACTIVE' ? 'secondary' : 'danger'}
                    onClick={() => updateUser(u.id, { status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                  >
                    {u.status}
                  </Button>
                  {u.isSampleData && <Badge variant="neutral">Dev Seed</Badge>}
                </div>
              ),
            },
          ]}
        />
      )}

      {/* 7. LANDING CMS */}
      {tab === 'landing' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Quản lý Landing Page CMS</h2>
              <p className="text-xs text-muted">Thay đổi thứ tự, ẩn/hiện và tiêu đề áp dụng ngay lên trang chủ.</p>
            </div>
            <Button onClick={saveLanding} loading={savingLanding}>
              <Save className="h-4 w-4" /> Lưu Landing Page
            </Button>
          </div>

          <div className="space-y-3">
            {sections.map((sec, idx) => (
              <div key={sec.id} className="rounded-xl border border-border bg-canvas p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">#{sec.sortOrder}</Badge>
                    <code className="text-xs font-semibold text-muted">{sec.key}</code>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => moveSection(idx, -1)} disabled={idx === 0}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === sections.length - 1}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant={sec.isVisible ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() =>
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, isVisible: !s.isVisible } : s))
                        )
                      }
                    >
                      {sec.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {sec.isVisible ? 'Đang hiện' : 'Đang ẩn'}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Input
                    label="Tiêu đề (Tiếng Việt)"
                    value={sec.titleVi}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) => (s.id === sec.id ? { ...s, titleVi: e.target.value } : s))
                      )
                    }
                  />
                  <Input
                    label="Title (English)"
                    value={sec.titleEn}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) => (s.id === sec.id ? { ...s, titleEn: e.target.value } : s))
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 8. BRANDING */}
      {tab === 'branding' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Cấu hình Thương hiệu (White-label Branding)</h2>
                <p className="mt-1 text-xs text-muted">
                  Thay đổi tên thương hiệu, logo tùy chỉnh, màu sắc chủ đạo và thông tin doanh nghiệp trên toàn hệ thống.
                </p>
              </div>
              <Link href="/brand" className="text-xs font-semibold text-primary hover:underline">
                Xem trang Brand Guidelines (/brand) →
              </Link>
            </div>
            <form onSubmit={saveBranding} className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                label="Tên thương hiệu"
                value={brandingForm.brandName}
                onChange={(e) => setBrandingForm({ ...brandingForm, brandName: e.target.value })}
              />
              <Input
                label="Chữ trên Logo"
                value={brandingForm.logoText}
                onChange={(e) => setBrandingForm({ ...brandingForm, logoText: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="URL Logo tùy chỉnh (để trống để dùng Biểu tượng Sách Mở + Ngôi Sao AI mặc định)"
                  placeholder="https://cdn.vhhedu.tech/..."
                  value={brandingForm.logoUrl || ''}
                  onChange={(e) => setBrandingForm({ ...brandingForm, logoUrl: e.target.value || undefined })}
                />
              </div>
              <Input
                label="Domain chính"
                value={brandingForm.domain}
                onChange={(e) => setBrandingForm({ ...brandingForm, domain: e.target.value })}
              />
              <Input
                label="Tên doanh nghiệp / tổ chức"
                value={brandingForm.companyName}
                onChange={(e) => setBrandingForm({ ...brandingForm, companyName: e.target.value })}
              />
              <Input
                label="Màu chính (Primary HEX)"
                value={brandingForm.primaryColor}
                onChange={(e) => setBrandingForm({ ...brandingForm, primaryColor: e.target.value })}
              />
              <Input
                label="Màu phụ (Secondary HEX)"
                value={brandingForm.secondaryColor}
                onChange={(e) => setBrandingForm({ ...brandingForm, secondaryColor: e.target.value })}
              />
              <Input
                label="Màu nhấn (Accent HEX)"
                value={brandingForm.accentColor}
                onChange={(e) => setBrandingForm({ ...brandingForm, accentColor: e.target.value })}
              />
              <Input
                label="Email hỗ trợ"
                value={brandingForm.supportEmail}
                onChange={(e) => setBrandingForm({ ...brandingForm, supportEmail: e.target.value })}
              />
              <Input
                label="Hotline"
                value={brandingForm.hotline}
                onChange={(e) => setBrandingForm({ ...brandingForm, hotline: e.target.value })}
              />
              <Input
                label="Địa chỉ"
                value={brandingForm.address}
                onChange={(e) => setBrandingForm({ ...brandingForm, address: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Slogan Tiếng Việt"
                  value={brandingForm.taglineVi}
                  onChange={(e) => setBrandingForm({ ...brandingForm, taglineVi: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <Button type="submit" loading={savingBranding}>
                  <Save className="h-4 w-4" /> Lưu cấu hình thương hiệu
                </Button>
              </div>
            </form>
          </Card>

          <Card className="space-y-4 lg:col-span-4">
            <h3 className="font-display text-base font-bold text-ink">Xem trước trực tiếp</h3>
            <div className="rounded-2xl border border-border bg-white p-5 dark:bg-slate-950">
              <BrandLogo
                size="lg"
                showDomain
                override={{
                  brandName: brandingForm.brandName,
                  domain: brandingForm.domain,
                  logoUrl: brandingForm.logoUrl,
                  primaryColor: brandingForm.primaryColor,
                  secondaryColor: brandingForm.secondaryColor,
                  accentColor: brandingForm.accentColor,
                }}
              />
              <p className="mt-3 text-xs text-muted">{brandingForm.taglineVi}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Primary', hex: brandingForm.primaryColor },
                { label: 'Secondary', hex: brandingForm.secondaryColor },
                { label: 'Accent', hex: brandingForm.accentColor },
              ].map((sw) => (
                <div key={sw.label} className="rounded-xl border border-border p-2 text-center">
                  <div className="h-8 w-full rounded-lg" style={{ backgroundColor: sw.hex }} />
                  <div className="mt-1.5 text-[10px] font-bold text-ink">{sw.label}</div>
                  <div className="font-mono text-[10px] text-muted">{sw.hex}</div>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-border pt-3 text-xs">
              <p className="font-semibold text-ink">Tải nhanh tài nguyên vector:</p>
              <div className="flex flex-wrap gap-2">
                <a href="/brand/logo-mark.svg" download className="text-primary hover:underline">
                  logo-mark.svg
                </a>
                <a href="/brand/logo-horizontal.svg" download className="text-primary hover:underline">
                  logo-horizontal.svg
                </a>
                <a href="/brand/og-cover.jpg" download className="text-primary hover:underline">
                  og-cover.jpg
                </a>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 9. AUDIT LOG */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <Card className="flex items-center gap-3 border-indigo-200 bg-indigo-50/40 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <p className="text-xs text-muted">
              Mọi thao tác quản trị (sản phẩm, xác nhận đơn hàng, mã giảm giá, gửi email, phân quyền, cộng AI Credit) đều được ghi nhận tại <code>audit_logs</code>.
            </p>
          </Card>
          <DataTable
            data={auditLogs}
            columns={[
              { key: 'action', header: 'Hành động', render: (a) => <Badge variant="primary">{a.action}</Badge> },
              { key: 'actor', header: 'Người thực hiện', render: (a) => <span>{a.actorEmail}</span> },
              { key: 'target', header: 'Đối tượng', render: (a) => <span className="text-xs text-muted">{a.targetType || '—'}</span> },
              { key: 'time', header: 'Thời gian', render: (a) => <span className="text-xs text-muted">{a.createdAt}</span> },
            ]}
          />
        </div>
      )}
    </div>
  );
}
