'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { Bookmark, Check, MessageSquare, Share2 } from 'lucide-react';

interface CommentItem {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export function ArticleActionsClient({
  postId,
  postUrl,
  isLoggedIn,
  initialSaved,
  initialComments,
}: {
  postId: string;
  postUrl: string;
  isLoggedIn: boolean;
  initialSaved: boolean;
  initialComments: CommentItem[];
}) {
  const { toast } = useApp();
  const [saved, setSaved] = useState(initialSaved);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [copied, setCopied] = useState(false);

  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [guestName, setGuestName] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleSave = async () => {
    if (!isLoggedIn) {
      toast({
        title: 'Cần đăng nhập',
        description: 'Vui lòng đăng nhập để lưu bài viết vào thư viện cá nhân.',
        variant: 'warning',
      });
      return;
    }
    setSavingBookmark(true);
    try {
      const res = await fetch(`/api/v1/blog/posts/${postId}/save`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setSaved(json.data.saved);
        toast({
          title: json.data.saved ? 'Đã lưu bài viết' : 'Đã bỏ lưu bài viết',
          variant: 'success',
        });
      }
    } finally {
      setSavingBookmark(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      toast({ title: 'Đã sao chép liên kết bài viết', variant: 'info' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Không thể sao chép tự động', variant: 'warning' });
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/blog/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          ...(!isLoggedIn ? { guestName } : {}),
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể gửi bình luận', description: json.error?.message, variant: 'error' });
        return;
      }
      toast({ title: 'Thành công', description: json.data.message, variant: 'success' });
      if (json.data.comment?.status === 'APPROVED') {
        setComments((prev) => [
          {
            id: json.data.comment.id,
            authorName: json.data.comment.author?.fullName || guestName || 'Bạn',
            content: json.data.comment.content,
            createdAt: new Date().toLocaleDateString('vi-VN'),
          },
          ...prev,
        ]);
      }
      setContent('');
      setGuestName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Bookmark & Social Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={saved ? 'primary' : 'outline'}
            size="sm"
            loading={savingBookmark}
            onClick={toggleSave}
          >
            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
            {saved ? 'Đã lưu bài viết' : 'Lưu bài viết'}
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink}>
            {copied ? <Check className="h-4 w-4 text-success" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Đã sao chép' : 'Sao chép link'}
          </Button>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink hover:border-primary"
          >
            Chia sẻ Facebook
          </a>
        </div>
        <span className="text-xs text-muted">
          <MessageSquare className="mr-1 inline h-3.5 w-3.5" />
          {comments.length} bình luận đã duyệt
        </span>
      </div>

      {/* Comments Section */}
      <Card>
        <h2 className="font-display text-lg font-bold text-ink">Thảo luận & Bình luận</h2>
        <p className="mt-1 text-xs text-muted">
          Bình luận của khách/người dùng mới sẽ qua hàng chờ kiểm duyệt để giữ môi trường giáo dục văn minh.
        </p>

        <form onSubmit={submitComment} className="mt-4 space-y-3">
          {!isLoggedIn && (
            <Input
              label="Tên hiển thị của bạn"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Ví dụ: Cô Nguyễn Thu Hà"
            />
          )}
          <div>
            <label htmlFor="comment-box" className="mb-1.5 block text-sm font-medium text-ink">
              Nội dung bình luận
            </label>
            <textarea
              id="comment-box"
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Chia sẻ kinh nghiệm giảng dạy hoặc đặt câu hỏi..."
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm" loading={submitting}>
            Gửi bình luận
          </Button>
        </form>

        <div className="mt-6 space-y-3 border-t border-border pt-5">
          {comments.length === 0 ? (
            <p className="text-sm text-muted">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ ý kiến!</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="rounded-xl border border-border bg-canvas p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">{c.authorName}</span>
                  <Badge variant="neutral">{c.createdAt}</Badge>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink">{c.content}</p>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
