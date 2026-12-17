'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import type { BrandingConfig } from '@/lib/branding';
import type { IntegrationStatus } from '@/lib/adapters';
import { Badge, Button, Card, DataTable, Input, Select, Tabs } from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import { ArrowDown, ArrowUp, Eye, EyeOff, Save, ShieldAlert } from 'lucide-react';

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

export function AdminDashboardClient({
  kpis,
  initialBranding,
  initialSections,
  initialUsers,
  auditLogs,
  integrations,
}: {
  kpis: {
    totalUsers: number;
    activePlans: number;
    totalResources: number;
    totalGames: number;
    totalClassrooms: number;
    totalPosts: number;
    totalNewsletter: number;
    totalAuditLogs: number;
  };
  initialBranding: BrandingConfig;
  initialSections: LandingSecRow[];
  initialUsers: AdminUserRow[];
  auditLogs: AuditRow[];
  integrations: IntegrationStatus[];
}) {
  const router = useRouter();
  const { toast } = useApp();
  const [tab, setTab] = useState('overview');
  const [brandingForm, setBrandingForm] = useState(initialBranding);
  const [savingBranding, setSavingBranding] = useState(false);

  const [sections, setSections] = useState(initialSections);
  const [savingLanding, setSavingLanding] = useState(false);

  const [users, setUsers] = useState(initialUsers);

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

  const updateUserRole = async (userId: string, roleCode: string) => {
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, roleCode }),
    });
    const json = await res.json();
    if (json.success) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, roles: [roleCode] } : u)));
      toast({ title: 'Đã cập nhật vai trò người dùng', variant: 'success' });
    } else {
      toast({ title: 'Từ chối cập nhật', description: json.error?.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'overview', label: '01. Tổng quan KPI' },
          { key: 'users', label: '02–03. Người dùng & RBAC' },
          { key: 'landing', label: '32. Landing Page CMS' },
          { key: 'branding', label: '38. White-label Branding' },
          { key: 'audit', label: '37–39. Audit & Tích hợp API' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Tổng người dùng (DB thật)', value: kpis.totalUsers },
              { label: 'Gói đang hoạt động', value: kpis.activePlans },
              { label: 'Lớp học đang mở', value: kpis.totalClassrooms },
              { label: 'Học liệu số công khai', value: kpis.totalResources },
              { label: 'Mẫu trò chơi học tập', value: kpis.totalGames },
              { label: 'Bài viết Blog', value: kpis.totalPosts },
              { label: 'Đăng ký bản tin', value: kpis.totalNewsletter },
              { label: 'Bản ghi Audit Log', value: kpis.totalAuditLogs },
            ].map((item) => (
              <Card key={item.label}>
                <p className="text-xs font-semibold text-muted">{item.label}</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink tabular-nums">
                  {formatNumber(item.value)}
                </p>
              </Card>
            ))}
          </div>

          <Card>
            <h3 className="font-display text-base font-bold text-ink">Trạng thái dịch vụ bên ngoài & Adapter</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {integrations.map((intg) => (
                <div key={intg.key} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-canvas p-3.5">
                  <div>
                    <p className="text-sm font-bold text-ink">{intg.label}</p>
                    <p className="mt-1 text-xs text-muted">Biến môi trường: {intg.requiredEnv.join(', ')}</p>
                  </div>
                  <Badge variant={intg.configured ? 'success' : 'accent'}>
                    {intg.configured ? 'LIVE' : 'SANDBOX'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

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
                <div className="text-xs">
                  <Badge variant="primary">{u.planTier}</Badge>
                  <span className="ml-2 font-semibold text-ink">{u.creditBalance} AI</span>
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
                  onChange={(e) => updateUserRole(u.id, e.target.value)}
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
                  <Badge variant={u.status === 'ACTIVE' ? 'success' : 'danger'}>{u.status}</Badge>
                  {u.isSampleData && <Badge variant="neutral">Dev Seed</Badge>}
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'landing' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Quản lý Landing Page CMS (Thứ tự, Ẩn/Hiện & Nội dung)</h2>
              <p className="text-xs text-muted">Thay đổi áp dụng trực tiếp lên trang chủ vhhedu.tech ngay sau khi lưu.</p>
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
                    <Button variant="outline" size="sm" onClick={() => moveSection(idx, 1)} disabled={idx === sections.length - 1}>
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

      {tab === 'branding' && (
        <Card className="max-w-3xl">
          <h2 className="font-display text-lg font-bold text-ink">Cấu hình Thương hiệu (White-label Branding)</h2>
          <p className="mt-1 text-xs text-muted">
            Thay đổi tên thương hiệu, màu sắc chủ đạo và thông tin doanh nghiệp trên toàn hệ thống.
          </p>
          <form onSubmit={saveBranding} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input label="Tên thương hiệu" value={brandingForm.brandName} onChange={(e) => setBrandingForm({ ...brandingForm, brandName: e.target.value })} />
            <Input label="Chữ trên Logo" value={brandingForm.logoText} onChange={(e) => setBrandingForm({ ...brandingForm, logoText: e.target.value })} />
            <Input label="Domain chính" value={brandingForm.domain} onChange={(e) => setBrandingForm({ ...brandingForm, domain: e.target.value })} />
            <Input label="Tên doanh nghiệp / tổ chức" value={brandingForm.companyName} onChange={(e) => setBrandingForm({ ...brandingForm, companyName: e.target.value })} />
            <Input label="Màu chính (Primary HEX)" value={brandingForm.primaryColor} onChange={(e) => setBrandingForm({ ...brandingForm, primaryColor: e.target.value })} />
            <Input label="Màu phụ (Secondary HEX)" value={brandingForm.secondaryColor} onChange={(e) => setBrandingForm({ ...brandingForm, secondaryColor: e.target.value })} />
            <Input label="Màu nhấn (Accent HEX)" value={brandingForm.accentColor} onChange={(e) => setBrandingForm({ ...brandingForm, accentColor: e.target.value })} />
            <Input label="Email hỗ trợ" value={brandingForm.supportEmail} onChange={(e) => setBrandingForm({ ...brandingForm, supportEmail: e.target.value })} />
            <Input label="Hotline" value={brandingForm.hotline} onChange={(e) => setBrandingForm({ ...brandingForm, hotline: e.target.value })} />
            <Input label="Địa chỉ" value={brandingForm.address} onChange={(e) => setBrandingForm({ ...brandingForm, address: e.target.value })} />
            <div className="sm:col-span-2">
              <Input label="Slogan Tiếng Việt" value={brandingForm.taglineVi} onChange={(e) => setBrandingForm({ ...brandingForm, taglineVi: e.target.value })} />
            </div>
            <div className="sm:col-span-2 pt-2">
              <Button type="submit" loading={savingBranding}>
                <Save className="h-4 w-4" /> Lưu cấu hình thương hiệu
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'audit' && (
        <div className="space-y-4">
          <Card className="flex items-center gap-3 border-indigo-200 bg-indigo-50/40 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <p className="text-xs text-muted">
              Mọi thao tác đăng nhập, đăng ký, thay đổi phân quyền, sửa Landing CMS và đổi thương hiệu đều được ghi nhận tại bảng <code>audit_logs</code>.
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
