'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Gamepad2,
  HardDrive,
  Layers,
  Palette,
  PlusCircle,
  Search,
  Settings2,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';

export interface WidgetConfig {
  id: string;
  visible: boolean;
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'quick_create', visible: true },
  { id: 'quota_plan', visible: true },
  { id: 'classrooms', visible: true },
  { id: 'favorite_tools', visible: true },
  { id: 'recent_resources', visible: true },
  { id: 'schedule_grading', visible: true },
  { id: 'activity_notifications', visible: true },
];

const WIDGET_LABELS: Record<string, string> = {
  quick_create: 'Tạo nhanh (10 hành động)',
  quota_plan: 'AI Credit, Dung lượng & Gói thành viên',
  classrooms: 'Lớp học của tôi & Thống kê học sinh',
  favorite_tools: 'Công cụ thường dùng & yêu thích',
  recent_resources: 'Tài liệu gần đây',
  schedule_grading: 'Lịch giảng dạy & Bài tập cần chấm',
  activity_notifications: 'Hoạt động gần đây & Thông báo',
};

const QUICK_ACTIONS = [
  { label: 'Đề CV 7991 & PowerPoint', href: '/exam-studio', icon: ClipboardCheck },
  { label: 'Giáo án 4 Thông tư', href: '/exam-studio', icon: Sparkles },
  { label: 'Trộn nhiều mã đề', href: '/documents', icon: FilePlus2 },
  { label: 'Tạo trò chơi PIN', href: '/games', icon: Gamepad2 },
  { label: 'Tạo Flashcard', href: '/ai?tab=flashcards', icon: Layers },
  { label: 'Phiếu bài tập tự chấm', href: '/ai?tab=worksheets', icon: FileText },
  { label: 'Quản lý lớp học', href: '/teacher/classes', icon: Users },
  { label: 'Kho học liệu số', href: '/resources', icon: Upload },
  { label: 'Thiết kế ấn phẩm', href: '/design', icon: Palette },
  { label: 'Dự án STEAM', href: '/steam', icon: Cpu },
];

export function TeacherDashboardClient({
  fullName,
  planNameVi,
  creditBalance,
  storageUsedMb,
  storageLimitMb,
  classrooms,
  recentResources,
  initialWidgets,
}: {
  fullName: string;
  planNameVi: string;
  creditBalance: number;
  storageUsedMb: number;
  storageLimitMb: number;
  classrooms: Array<{ id: string; name: string; code: string; subject: string | null; studentCount: number }>;
  recentResources: Array<{ id: string; title: string; subject: string; fileFormat: string; downloadCount: number }>;
  initialWidgets: WidgetConfig[] | null;
}) {
  const { setCommandOpen, toast } = useApp();
  const [widgets, setWidgets] = useState<WidgetConfig[]>(initialWidgets ?? DEFAULT_WIDGETS);
  const [customizing, setCustomizing] = useState(false);
  const [savingLayout, setSavingLayout] = useState(false);

  const storagePct = Math.min(100, Math.round((storageUsedMb / Math.max(1, storageLimitMb)) * 100));

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= widgets.length) return;
    const copy = [...widgets];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setWidgets(copy);
  };

  const toggleWidget = (id: string) => {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const saveLayout = async () => {
    setSavingLayout(true);
    try {
      const res = await fetch('/api/v1/dashboard/layout', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleScope: 'TEACHER', widgets }),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: 'Đã lưu bố cục Dashboard', variant: 'success' });
        setCustomizing(false);
      } else {
        toast({ title: 'Không thể lưu bố cục', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSavingLayout(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Global Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-ink">Xin chào, {fullName}</h2>
          <p className="text-sm text-muted">Không gian làm việc tối ưu năng suất dành cho giáo viên.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCommandOpen(true)}>
            <Search className="h-4 w-4" /> Tìm toàn hệ thống (⌘K)
          </Button>
          <Button
            variant={customizing ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCustomizing((c) => !c)}
          >
            <Settings2 className="h-4 w-4" /> {customizing ? 'Đang tùy chỉnh' : 'Tùy chỉnh Dashboard'}
          </Button>
        </div>
      </div>

      {/* Widget Customizer Panel */}
      {customizing && (
        <Card className="border-primary/40 bg-indigo-50/40 dark:bg-indigo-950/20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-ink">Sắp xếp & Ẩn/Hiện Widget Dashboard</h3>
              <p className="text-xs text-muted">Cấu hình được lưu riêng cho tài khoản của bạn trong PostgreSQL.</p>
            </div>
            <Button size="sm" loading={savingLayout} onClick={saveLayout}>
              Lưu bố cục
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {widgets.map((w, idx) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                <span className={w.visible ? 'font-medium text-ink' : 'text-muted line-through'}>
                  {WIDGET_LABELS[w.id] || w.id}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Lên" onClick={() => moveWidget(idx, -1)} className="rounded p-1 hover:bg-canvas">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" aria-label="Xuống" onClick={() => moveWidget(idx, 1)} className="rounded p-1 hover:bg-canvas">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" aria-label="Ẩn hiện" onClick={() => toggleWidget(w.id)} className="rounded p-1 hover:bg-canvas">
                    {w.visible ? <Eye className="h-3.5 w-3.5 text-primary" /> : <EyeOff className="h-3.5 w-3.5 text-muted" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Ordered Widgets */}
      <div className="space-y-6">
        {widgets
          .filter((w) => w.visible)
          .map((w) => {
            if (w.id === 'quick_create') {
              return (
                <Card key={w.id}>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-ink">Tạo nhanh (10 hành động)</h3>
                    <Badge variant="primary">
                      <PlusCircle className="h-3 w-3" /> 1-Click
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {QUICK_ACTIONS.map((act) => {
                      const Icon = act.icon;
                      return (
                        <Link
                          key={act.label}
                          href={act.href}
                          className="flex items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs font-semibold text-ink transition hover:border-primary hover:text-primary"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{act.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </Card>
              );
            }

            if (w.id === 'quota_plan') {
              void creditBalance;
              void planNameVi;
              return (
                <div key={w.id} className="grid gap-4 md:grid-cols-3">
                  <Card className="border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Tất cả công cụ AI &amp; Giáo dục</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                      Miễn phí 100%
                    </p>
                    <p className="mt-1 text-xs text-muted">Không trừ Credit — dùng thoải mái Studio Đề 7991, Giáo án &amp; PowerPoint</p>
                  </Card>
                  <Card>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted">Dung lượng lưu trữ</p>
                      <HardDrive className="h-4 w-4 text-secondary" />
                    </div>
                    <p className="mt-1 font-display text-xl font-extrabold text-ink">
                      {storageUsedMb} MB <span className="text-xs font-normal text-muted">/ {storageLimitMb} MB</span>
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-secondary" style={{ width: `${storagePct}%` }} />
                    </div>
                  </Card>
                  <Card className="flex flex-col justify-between border-indigo-200 bg-indigo-50/40 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                    <div>
                      <p className="text-xs font-semibold text-primary">Cửa hàng Tài khoản AI &amp; MMO</p>
                      <p className="mt-1 font-display text-lg font-extrabold text-ink">ChatGPT · Gemini Ultra · CapCut</p>
                    </div>
                    <Link href="/shop" className="mt-3 text-xs font-semibold text-primary hover:underline">
                      Xem bảng giá sỉ &amp; Mua tự động VietQR →
                    </Link>
                  </Card>
                </div>
              );
            }

            if (w.id === 'classrooms') {
              const totalStudents = classrooms.reduce((acc, c) => acc + c.studentCount, 0);
              return (
                <Card key={w.id}>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">Lớp học của tôi & Thống kê học sinh</h3>
                      <p className="text-xs text-muted">
                        Đang phụ trách <strong>{classrooms.length}</strong> lớp · Tổng <strong>{totalStudents}</strong> học sinh
                      </p>
                    </div>
                    <Badge variant="success">Dữ liệu PostgreSQL</Badge>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {classrooms.map((cls) => (
                      <div key={cls.id} className="rounded-xl border border-border bg-canvas p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-ink">{cls.name}</span>
                          <Badge variant="neutral">Mã: {cls.code}</Badge>
                        </div>
                        <p className="mt-1.5 text-xs text-muted">
                          Môn: {cls.subject || 'Tổng hợp'} · Sĩ số: <strong className="text-ink">{cls.studentCount}</strong> học sinh
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            }

            if (w.id === 'favorite_tools') {
              return (
                <Card key={w.id}>
                  <h3 className="mb-3 font-display text-base font-bold text-ink">Công cụ thường sử dụng & yêu thích</h3>
                  <div className="grid gap-3 sm:grid-cols-4">
                    {[
                      { name: 'Studio Đề 7991 & Giáo án', tag: 'AI', href: '/exam-studio' },
                      { name: 'Trộn đề kiểm tra', tag: 'Tài liệu', href: '/documents' },
                      { name: 'Vòng quay may mắn', tag: 'Lớp học', href: '/classroom-screen' },
                      { name: 'Design Studio', tag: 'Thiết kế', href: '/design' },
                    ].map((t) => (
                      <Link key={t.name} href={t.href} className="rounded-xl border border-border bg-canvas p-3.5 hover:border-primary">
                        <Badge variant="secondary">{t.tag}</Badge>
                        <p className="mt-2 text-sm font-bold text-ink">{t.name}</p>
                      </Link>
                    ))}
                  </div>
                </Card>
              );
            }

            if (w.id === 'recent_resources') {
              return (
                <Card key={w.id}>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-ink">Tài liệu gần đây</h3>
                    <Link href="/resources" className="text-xs font-semibold text-primary hover:underline">
                      Mở Kho học liệu →
                    </Link>
                  </div>
                  <div className="divide-y divide-border">
                    {recentResources.map((r) => (
                      <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div className="flex items-center gap-2.5">
                          <BookOpen className="h-4 w-4 text-primary" />
                          <span className="font-medium text-ink">{r.title}</span>
                        </div>
                        <span className="text-xs text-muted">{r.fileFormat} · {r.downloadCount} tải</span>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            }

            if (w.id === 'schedule_grading') {
              return (
                <div key={w.id} className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <div className="mb-2 flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <h3 className="font-display text-sm font-bold text-ink">Lịch giảng dạy</h3>
                    </div>
                    <p className="text-xs text-muted">
                      Module Thời khóa biểu & Lịch giảng dạy chi tiết sẽ kết nối tự động ở Giai đoạn 4 & 8.
                    </p>
                  </Card>
                  <Card>
                    <div className="mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <h3 className="font-display text-sm font-bold text-ink">Bài tập cần chấm</h3>
                    </div>
                    <p className="text-xs text-muted">
                      Hiện có 0 bài nộp chờ chấm. Các bài tập tương tác (Interactive Worksheet) sẽ đồng bộ tại đây ở Giai đoạn 5 & 8.
                    </p>
                  </Card>
                </div>
              );
            }

            return (
              <Card key={w.id}>
                <div className="mb-2 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-accent" />
                  <h3 className="font-display text-sm font-bold text-ink">Hoạt động gần đây & Thông báo</h3>
                </div>
                <p className="text-xs text-muted">
                  Tài khoản của bạn đã sẵn sàng trên nền tảng EduSpace (vhhedu.tech). Mọi thay đổi bố cục Dashboard đều được lưu tự động.
                </p>
              </Card>
            );
          })}
      </div>
    </div>
  );
}
