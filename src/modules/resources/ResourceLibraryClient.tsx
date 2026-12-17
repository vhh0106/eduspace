'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, EmptyState, Input, Modal, SearchBar, Select } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';
import { Download, Heart, Plus, ShieldCheck } from 'lucide-react';

export interface ResourceItemView {
  id: string;
  slug: string;
  title: string;
  description: string;
  resourceType: string;
  gradeLevel: string;
  subject: string;
  textbookSeries: string;
  fileFormat: string;
  fileUrl: string | null;
  isFree: boolean;
  priceVnd: number;
  licenseType: string;
  downloadCount: number;
  authorName: string;
  favorited: boolean;
}

const RESOURCE_TYPES = [
  { value: 'ALL', label: 'Tất cả 15 loại học liệu' },
  { value: 'LESSON_PLAN', label: 'Giáo án' },
  { value: 'WORKSHEET', label: 'Phiếu học tập (Worksheet)' },
  { value: 'FLASHCARD', label: 'Flashcard' },
  { value: 'PPTX', label: 'Bài giảng PowerPoint' },
  { value: 'EXAM', label: 'Đề thi & Đáp án' },
  { value: 'STEAM', label: 'Dự án STEAM' },
  { value: 'TEMPLATE', label: 'Template & Poster' },
];

export function ResourceLibraryClient({
  initialResources,
  isLoggedIn,
}: {
  initialResources: ResourceItemView[];
  isLoggedIn: boolean;
}) {
  const { toast } = useApp();
  const [items, setItems] = useState(initialResources);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [freeOnly, setFreeOnly] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    resourceType: 'LESSON_PLAN',
    gradeLevel: 'Lớp 7',
    subject: 'Toán học',
    textbookSeries: 'Kết nối tri thức',
    fileFormat: 'DOCX + PDF',
    fileUrl: '',
    isFree: true,
    priceVnd: 0,
  });

  const subjects = Array.from(new Set(items.map((i) => i.subject)));

  const filtered = items.filter((r) => {
    const matchQ =
      !q.trim() ||
      r.title.toLowerCase().includes(q.toLowerCase()) ||
      r.description.toLowerCase().includes(q.toLowerCase()) ||
      r.subject.toLowerCase().includes(q.toLowerCase());
    const matchType = typeFilter === 'ALL' || r.resourceType === typeFilter;
    const matchSub = subjectFilter === 'ALL' || r.subject === subjectFilter;
    const matchFree = !freeOnly || r.isFree;
    return matchQ && matchType && matchSub && matchFree;
  });

  const toggleFavorite = async (id: string) => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để lưu học liệu yêu thích', variant: 'warning' });
      return;
    }
    const res = await fetch(`/api/v1/resources/${id}/favorite`, { method: 'POST' });
    const json = await res.json();
    if (json.success) {
      setItems((prev) => prev.map((r) => (r.id === id ? { ...r, favorited: json.data.favorited } : r)));
      toast({
        title: json.data.favorited ? 'Đã thêm vào Yêu thích' : 'Đã bỏ khỏi Yêu thích',
        variant: 'info',
      });
    }
  };

  const handleDownload = async (r: ResourceItemView) => {
    const res = await fetch(`/api/v1/resources/${r.id}/favorite`, { method: 'PUT' });
    const json = await res.json();
    if (json.success) {
      setItems((prev) =>
        prev.map((x) => (x.id === r.id ? { ...x, downloadCount: json.data.downloadCount } : x))
      );
      toast({ title: `Đã ghi nhận lượt tải: ${r.title}`, variant: 'success' });
      if (r.fileUrl) window.open(r.fileUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/v1/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể đăng học liệu', description: json.error?.message, variant: 'error' });
        return;
      }
      const created: ResourceItemView = {
        ...json.data,
        authorName: json.data.author?.fullName || 'Bạn',
        favorited: false,
      };
      setItems((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({ ...form, title: '', description: '', fileUrl: '' });
      toast({ title: 'Đã xuất bản học liệu vào Kho học liệu số!', variant: 'success' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="primary">Giai đoạn 6 • Digital Resource Library</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Kho Học liệu Số Chuẩn Chương trình
          </h1>
          <p className="mt-1 text-sm text-muted">
            Phân loại theo cấp học, khối lớp, môn học, bộ sách (Kết nối tri thức, Chân trời sáng tạo, Cánh diều) và giấy phép sử dụng.
          </p>
        </div>
        <Button onClick={() => (isLoggedIn ? setCreateOpen(true) : toast({ title: 'Vui lòng đăng nhập để đăng học liệu', variant: 'warning' }))}>
          <Plus className="h-4 w-4" /> Đóng góp học liệu mới
        </Button>
      </div>

      {/* Multi-criteria Filter Bar */}
      <Card className="grid gap-3 md:grid-cols-4">
        <SearchBar value={q} onChange={setQ} placeholder="Tìm giáo án, đề thi, flashcard..." />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} options={RESOURCE_TYPES} />
        <Select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'Tất cả môn học' },
            ...subjects.map((s) => ({ value: s, label: s })),
          ]}
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2 text-xs font-semibold text-ink">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />
          Chỉ hiện học liệu Miễn phí
        </label>
      </Card>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState title="Không có học liệu phù hợp" description="Hãy thử bỏ bớt bộ lọc hoặc đóng góp học liệu đầu tiên cho chủ đề này." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <Card key={r.id} className="flex flex-col justify-between">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="primary">{r.subject}</Badge>
                    <Badge variant="neutral">{r.gradeLevel}</Badge>
                    <Badge variant={r.isFree ? 'success' : 'accent'}>
                      {r.isFree ? 'Miễn phí' : formatVnd(r.priceVnd)}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    aria-label="Yêu thích"
                    onClick={() => toggleFavorite(r.id)}
                    className="rounded-lg p-1.5 hover:bg-canvas"
                  >
                    <Heart className={`h-4 w-4 ${r.favorited ? 'fill-danger text-danger' : 'text-muted'}`} />
                  </button>
                </div>
                <h2 className="font-display text-base font-bold text-ink">{r.title}</h2>
                <p className="mt-1.5 text-sm text-muted">{r.description}</p>
                <p className="mt-2 text-xs text-muted">
                  Bộ sách: <strong className="text-ink">{r.textbookSeries}</strong> · Định dạng: {r.fileFormat}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div className="text-xs text-muted">
                  <span className="inline-flex items-center gap-1 font-medium text-ink">
                    <ShieldCheck className="h-3.5 w-3.5 text-success" /> {r.authorName}
                  </span>
                  <p>{formatNumber(r.downloadCount)} lượt tải</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleDownload(r)}>
                  <Download className="h-3.5 w-3.5" /> Tải xuống
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Resource Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Đóng góp Học liệu mới">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input label="Tên học liệu" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Input label="Mô tả ngắn" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Môn học" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <Input label="Khối lớp" required value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Loại học liệu" value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })} options={RESOURCE_TYPES.slice(1)} />
            <Input label="Bộ sách" value={form.textbookSeries} onChange={(e) => setForm({ ...form, textbookSeries: e.target.value })} />
          </div>
          <Input label="Đường dẫn file (tùy chọn)" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} placeholder="https://..." />
          <Button type="submit" loading={creating} className="w-full">
            Đăng vào Kho học liệu
          </Button>
        </form>
      </Modal>
    </div>
  );
}
