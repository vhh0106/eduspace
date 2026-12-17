'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  RichTextEditor,
  Select,
  Tabs,
} from '@/components/ui/primitives';
import { formatNumber } from '@/lib/utils';
import { CheckCircle2, ExternalLink, History, Plus, RotateCcw, Save, Trash2, XCircle } from 'lucide-react';

interface CategoryOption {
  id: string;
  slug: string;
  nameVi: string;
}

interface PostRow {
  id: string;
  slug: string;
  titleVi: string;
  excerptVi: string | null;
  contentVi: string;
  status: string;
  categoryId: string | null;
  categoryName: string;
  authorName: string;
  viewCount: number;
  seoTitle: string | null;
  seoDesc: string | null;
  canonicalUrl: string | null;
  attachmentUrl: string | null;
  embeddedGameSlug: string | null;
  tagNames: string[];
  versionsCount: number;
  commentsCount: number;
}

interface CommentModerationRow {
  id: string;
  postTitle: string;
  postSlug: string;
  authorLabel: string;
  content: string;
  status: string;
  createdAt: string;
}

interface VersionItem {
  id: string;
  versionNumber: number;
  titleVi: string;
  changeNote: string | null;
  editorName: string;
  createdAt: string;
}

const EMPTY_FORM = {
  id: '',
  titleVi: '',
  excerptVi: '',
  contentVi: '## 1. Giới thiệu\nNội dung bài viết giáo dục...',
  categoryId: '',
  tagInput: '',
  status: 'DRAFT',
  seoTitle: '',
  seoDesc: '',
  canonicalUrl: '',
  attachmentUrl: '',
  embeddedGameSlug: '',
  changeNote: '',
};

export function AdminBlogClient({
  categories,
  initialPosts,
  initialComments,
}: {
  categories: CategoryOption[];
  initialPosts: PostRow[];
  initialComments: CommentModerationRow[];
}) {
  const router = useRouter();
  const { toast } = useApp();
  const [tab, setTab] = useState('posts');
  const [posts, setPosts] = useState(initialPosts);
  const [comments, setComments] = useState(initialComments);
  const [form, setForm] = useState(EMPTY_FORM);
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
    setVersions([]);
    setTab('editor');
  };

  const openEdit = async (post: PostRow) => {
    setForm({
      id: post.id,
      titleVi: post.titleVi,
      excerptVi: post.excerptVi || '',
      contentVi: post.contentVi,
      categoryId: post.categoryId || '',
      tagInput: post.tagNames.join(', '),
      status: post.status,
      seoTitle: post.seoTitle || '',
      seoDesc: post.seoDesc || '',
      canonicalUrl: post.canonicalUrl || '',
      attachmentUrl: post.attachmentUrl || '',
      embeddedGameSlug: post.embeddedGameSlug || '',
      changeNote: '',
    });
    setTab('editor');

    try {
      const res = await fetch(`/api/v1/blog/posts/${post.id}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data.versions)) {
        setVersions(
          json.data.versions.map((v: {
            id: string;
            versionNumber: number;
            titleVi: string;
            changeNote: string | null;
            editor: { fullName: string };
            createdAt: string;
          }) => ({
            id: v.id,
            versionNumber: v.versionNumber,
            titleVi: v.titleVi,
            changeNote: v.changeNote,
            editorName: v.editor?.fullName || 'Biên tập viên',
            createdAt: new Date(v.createdAt).toLocaleString('vi-VN'),
          }))
        );
      }
    } catch {
      setVersions([]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const tagNames = form.tagInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        titleVi: form.titleVi,
        excerptVi: form.excerptVi || null,
        contentVi: form.contentVi,
        categoryId: form.categoryId || null,
        tagNames,
        status: form.status,
        seoTitle: form.seoTitle || null,
        seoDesc: form.seoDesc || null,
        canonicalUrl: form.canonicalUrl || null,
        attachmentUrl: form.attachmentUrl || null,
        embeddedGameSlug: form.embeddedGameSlug || null,
        changeNote: form.changeNote || undefined,
      };

      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/v1/blog/posts/${form.id}` : '/api/v1/blog/posts';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể lưu bài viết', description: json.error?.message, variant: 'error' });
        return;
      }

      toast({
        title: isEdit ? 'Đã cập nhật bài viết & lưu lịch sử phiên bản' : 'Đã tạo bài viết mới thành công!',
        variant: 'success',
      });
      router.refresh();
      setTab('posts');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (postId: string) => {
    const res = await fetch(`/api/v1/blog/posts/${postId}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      toast({ title: 'Đã xóa bài viết', variant: 'info' });
    } else {
      toast({ title: 'Không thể xóa', description: json.error?.message, variant: 'error' });
    }
  };

  const handleRestore = async (versionId: string) => {
    if (!form.id) return;
    const res = await fetch(`/api/v1/blog/posts/${form.id}/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ versionId }),
    });
    const json = await res.json();
    if (json.success) {
      setForm((prev) => ({
        ...prev,
        titleVi: json.data.titleVi,
        excerptVi: json.data.excerptVi || '',
        contentVi: json.data.contentVi,
      }));
      toast({ title: 'Đã khôi phục phiên bản bài viết!', variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Lỗi khôi phục', description: json.error?.message, variant: 'error' });
    }
  };

  const moderateComment = async (commentId: string, status: 'APPROVED' | 'REJECTED') => {
    const res = await fetch('/api/v1/admin/comments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commentId, status }),
    });
    const json = await res.json();
    if (json.success) {
      setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, status } : c)));
      toast({
        title: status === 'APPROVED' ? 'Đã duyệt bình luận' : 'Đã từ chối bình luận',
        variant: 'success',
      });
    } else {
      toast({ title: 'Lỗi kiểm duyệt', description: json.error?.message, variant: 'error' });
    }
  };

  const pendingCount = comments.filter((c) => c.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: 'posts', label: `Bài viết (${posts.length})` },
            { key: 'editor', label: form.id ? 'Đang sửa bài viết' : 'Soạn bài mới' },
            { key: 'comments', label: `Kiểm duyệt bình luận (${pendingCount} chờ)` },
          ]}
        />
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Viết bài mới
        </Button>
      </div>

      {tab === 'posts' && (
        <DataTable
          data={posts}
          columns={[
            {
              key: 'title',
              header: 'Bài viết',
              render: (p) => (
                <div>
                  <p className="font-bold text-ink">{p.titleVi}</p>
                  <p className="text-xs text-muted">
                    /blog/{p.slug} · {p.categoryName} · {p.authorName}
                  </p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (p) => (
                <Badge
                  variant={
                    p.status === 'PUBLISHED'
                      ? 'success'
                      : p.status === 'SCHEDULED'
                      ? 'secondary'
                      : 'neutral'
                  }
                >
                  {p.status}
                </Badge>
              ),
            },
            {
              key: 'stats',
              header: 'Thống kê',
              render: (p) => (
                <span className="text-xs text-muted">
                  {formatNumber(p.viewCount)} xem · v{p.versionsCount} · {p.commentsCount} BL
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Thao tác',
              render: (p) => (
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                    Sửa
                  </Button>
                  {p.status === 'PUBLISHED' && (
                    <Link href={`/blog/${p.slug}`} target="_blank">
                      <Button variant="ghost" size="sm" aria-label="Xem bài viết">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" size="sm" aria-label="Xóa bài" onClick={() => handleDelete(p.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'editor' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <h2 className="font-display text-lg font-bold text-ink">
              {form.id ? 'Chỉnh sửa bài viết & SEO' : 'Soạn bài viết mới'}
            </h2>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <Input
                label="Tiêu đề bài viết"
                required
                value={form.titleVi}
                onChange={(e) => setForm({ ...form, titleVi: e.target.value })}
              />
              <Input
                label="Mô tả ngắn (Excerpt)"
                value={form.excerptVi}
                onChange={(e) => setForm({ ...form, excerptVi: e.target.value })}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Danh mục (14 danh mục chuẩn)"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  options={[
                    { value: '', label: '-- Chọn danh mục --' },
                    ...categories.map((c) => ({ value: c.id, label: c.nameVi })),
                  ]}
                />
                <Select
                  label="Trạng thái xuất bản"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  options={[
                    { value: 'DRAFT', label: 'Bản nháp (DRAFT)' },
                    { value: 'SCHEDULED', label: 'Lên lịch (SCHEDULED)' },
                    { value: 'PUBLISHED', label: 'Xuất bản ngay (PUBLISHED)' },
                    { value: 'ARCHIVED', label: 'Lưu trữ (ARCHIVED)' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink">
                  Nội dung bài viết (Hỗ trợ H2/H3 tạo mục lục tự động, bảng, ảnh, video, audio, công thức toán)
                </label>
                <RichTextEditor
                  value={form.contentVi}
                  onChange={(val) => setForm({ ...form, contentVi: val })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Thẻ tag (cách nhau bằng dấu phẩy)"
                  value={form.tagInput}
                  onChange={(e) => setForm({ ...form, tagInput: e.target.value })}
                  placeholder="AI Giáo dục, CV 5512, STEAM"
                />
                <Input
                  label="Nhúng mẫu trò chơi (slug tùy chọn)"
                  value={form.embeddedGameSlug}
                  onChange={(e) => setForm({ ...form, embeddedGameSlug: e.target.value })}
                  placeholder="speed-quiz"
                />
                <Input
                  label="SEO Title"
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                />
                <Input
                  label="SEO Description"
                  value={form.seoDesc}
                  onChange={(e) => setForm({ ...form, seoDesc: e.target.value })}
                />
                <Input
                  label="Canonical URL (tùy chọn)"
                  value={form.canonicalUrl}
                  onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
                  placeholder="https://vhhedu.tech/blog/..."
                />
                <Input
                  label="Ghi chú phiên bản chỉnh sửa"
                  value={form.changeNote}
                  onChange={(e) => setForm({ ...form, changeNote: e.target.value })}
                  placeholder="Bổ sung bảng ví dụ..."
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" loading={saving}>
                  <Save className="h-4 w-4" /> Lưu bài viết
                </Button>
                <Button type="button" variant="outline" onClick={() => setTab('posts')}>
                  Hủy
                </Button>
              </div>
            </form>
          </Card>

          {/* Version History Panel */}
          <Card className="lg:col-span-4">
            <div className="mb-3 flex items-center gap-2 font-display text-base font-bold text-ink">
              <History className="h-4 w-4 text-primary" /> Lịch sử phiên bản
            </div>
            {versions.length === 0 ? (
              <p className="text-xs text-muted">
                Mỗi lần lưu chỉnh sửa sẽ tự động tạo một bản snapshot để bạn khôi phục bất kỳ lúc nào.
              </p>
            ) : (
              <div className="space-y-2.5">
                {versions.map((v) => (
                  <div key={v.id} className="rounded-xl border border-border bg-canvas p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">v{v.versionNumber}</Badge>
                      <Button variant="ghost" size="sm" onClick={() => handleRestore(v.id)}>
                        <RotateCcw className="h-3 w-3" /> Khôi phục
                      </Button>
                    </div>
                    <p className="mt-1.5 font-semibold text-ink">{v.changeNote || v.titleVi}</p>
                    <p className="mt-0.5 text-muted">
                      {v.editorName} · {v.createdAt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'comments' && (
        <DataTable
          data={comments}
          emptyTitle="Chưa có bình luận nào"
          columns={[
            {
              key: 'content',
              header: 'Bình luận',
              render: (c) => (
                <div>
                  <p className="font-semibold text-ink">{c.authorLabel}</p>
                  <p className="mt-0.5 text-sm text-ink">{c.content}</p>
                  <p className="mt-1 text-xs text-muted">Bài: {c.postTitle} · {c.createdAt}</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (c) => (
                <Badge
                  variant={
                    c.status === 'APPROVED' ? 'success' : c.status === 'PENDING' ? 'accent' : 'danger'
                  }
                >
                  {c.status}
                </Badge>
              ),
            },
            {
              key: 'actions',
              header: 'Kiểm duyệt',
              render: (c) => (
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => moderateComment(c.id, 'APPROVED')}>
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Duyệt
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => moderateComment(c.id, 'REJECTED')}>
                    <XCircle className="h-3.5 w-3.5 text-danger" /> Từ chối
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
