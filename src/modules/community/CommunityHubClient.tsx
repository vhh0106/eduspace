'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MessageSquare,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui/primitives';
import { COMMUNITY_CATEGORIES } from '@/modules/creator/marketplace';

interface ReplyItem {
  id: string;
  content: string;
  createdAt: string;
  author: { fullName: string };
}

interface TopicItem {
  id: string;
  slug: string;
  category: string;
  title: string;
  content: string;
  tags: string[];
  likesCount: number;
  repliesCount: number;
  isPinned: boolean;
  isSolved: boolean;
  createdAt: string;
  author: { fullName: string };
  replies: ReplyItem[];
}

export function CommunityHubClient({
  isLoggedIn,
  initialTopics,
}: {
  isLoggedIn: boolean;
  initialTopics: TopicItem[];
}) {
  const [topics, setTopics] = useState<TopicItem[]>(initialTopics);
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(initialTopics[0]?.id || null);

  // Create Topic modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<string>(COMMUNITY_CATEGORIES[0]);
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReply, setSendingReply] = useState<string | null>(null);

  const fetchTopics = useCallback(async (activeCat: string, q: string) => {
    const params = new URLSearchParams();
    if (activeCat !== 'ALL') params.set('category', activeCat);
    if (q.trim()) params.set('q', q.trim());
    const res = await fetch(`/api/v1/community?${params.toString()}`, { cache: 'no-store' });
    const json = await res.json();
    if (res.ok && Array.isArray(json.data)) {
      setTopics(json.data);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchTopics(category, search), 250);
    return () => clearTimeout(t);
  }, [category, search, fetchTopics]);

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const tags = tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);
      const res = await fetch('/api/v1/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: cat, title, content, tags }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCreateError(json?.error?.message || 'Không thể đăng chủ đề.');
        return;
      }
      setCreateOpen(false);
      setTitle('');
      setContent('');
      setTagsText('');
      await fetchTopics(category, search);
      setExpandedId(json.data.id);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleLike(topicId: string) {
    if (!isLoggedIn) {
      window.location.href = '/login';
      return;
    }
    const res = await fetch(`/api/v1/community/${topicId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_like' }),
    });
    const json = await res.json();
    if (res.ok && json.data) {
      setTopics((prev) =>
        prev.map((t) => (t.id === topicId ? { ...t, likesCount: json.data.likesCount } : t))
      );
    }
  }

  async function handleReply(topicId: string) {
    const text = (replyDrafts[topicId] || '').trim();
    if (!text) return;
    setSendingReply(topicId);
    try {
      const res = await fetch(`/api/v1/community/${topicId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reply', content: text }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setReplyDrafts((prev) => ({ ...prev, [topicId]: '' }));
        setTopics((prev) =>
          prev.map((t) =>
            t.id === topicId
              ? { ...t, repliesCount: t.repliesCount + 1, replies: [...t.replies, json.data] }
              : t
          )
        );
      }
    } finally {
      setSendingReply(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-primary via-indigo-600 to-cyan-600 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Users className="h-4 w-4" />
              Cộng đồng Giáo viên & Diễn đàn Sư phạm EduSpace
            </div>
            <h1 className="text-2xl font-extrabold sm:text-4xl">Trao đổi kinh nghiệm & Chia sẻ học liệu</h1>
            <p className="max-w-2xl text-sm text-indigo-100">
              Đặt câu hỏi, chia sẻ kinh nghiệm giảng dạy, mẹo dùng AI, tổ chức dự án STEAM và kết nối với hàng ngàn đồng nghiệp.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isLoggedIn ? (
              <Button variant="accent" size="lg" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Tạo chủ đề mới
              </Button>
            ) : (
              <Link href="/login">
                <Button variant="accent" size="lg">
                  Đăng nhập để thảo luận
                </Button>
              </Link>
            )}
            <Link href="/creator">
              <Button variant="outline" size="lg" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                Creator Studio →
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm chủ đề thảo luận..."
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['ALL', ...COMMUNITY_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {c === 'ALL' ? 'Tất cả chuyên mục' : c}
            </button>
          ))}
        </div>
      </Card>

      {/* Topics List */}
      <div className="space-y-4">
        {topics.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted">
            Chưa có chủ đề thảo luận nào trong chuyên mục này. Hãy là người đầu tiên mở thảo luận!
          </Card>
        ) : (
          topics.map((topic) => {
            const isOpen = expandedId === topic.id;
            return (
              <Card key={topic.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{topic.category}</Badge>
                      {topic.isSolved && (
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 inline h-3 w-3" /> Đã giải quyết
                        </Badge>
                      )}
                      {topic.tags.map((tag) => (
                        <span key={tag} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] text-muted">
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : topic.id)}
                      className="text-left text-lg font-bold text-ink hover:text-primary"
                    >
                      {topic.title}
                    </button>
                    <p className="text-xs text-muted">
                      Đăng bởi <strong className="text-ink">{topic.author.fullName}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleToggleLike(topic.id)}>
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {topic.likesCount}
                    </Button>
                    <Button
                      size="sm"
                      variant={isOpen ? 'primary' : 'outline'}
                      onClick={() => setExpandedId(isOpen ? null : topic.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {topic.repliesCount} phản hồi
                    </Button>
                  </div>
                </div>

                <p className="whitespace-pre-line text-sm text-ink/90">{topic.content}</p>

                {isOpen && (
                  <div className="space-y-3 border-t border-border pt-4">
                    <p className="text-xs font-bold uppercase text-muted">
                      Bình luận & Trao đổi ({topic.replies.length})
                    </p>
                    {topic.replies.length === 0 ? (
                      <p className="text-xs text-muted">Chưa có phản hồi nào. Hãy chia sẻ góc nhìn của bạn!</p>
                    ) : (
                      <div className="space-y-2">
                        {topic.replies.map((r) => (
                          <div key={r.id} className="rounded-xl border border-border bg-canvas p-3 text-sm">
                            <p className="text-xs font-bold text-ink">{r.author.fullName}</p>
                            <p className="mt-1 whitespace-pre-line text-xs text-ink/90">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {isLoggedIn && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[topic.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                          }
                          placeholder="Viết phản hồi hữu ích cho đồng nghiệp..."
                          className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink"
                        />
                        <Button
                          size="sm"
                          loading={sendingReply === topic.id}
                          onClick={() => handleReply(topic.id)}
                        >
                          <Send className="h-4 w-4" />
                          Gửi
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Create Topic Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Đăng chủ đề thảo luận mới">
        <form onSubmit={handleCreateTopic} className="space-y-4">
          <Select
            label="Chuyên mục"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            options={COMMUNITY_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Input
            label="Tiêu đề chủ đề"
            required
            placeholder="VD: Kinh nghiệm dùng AI soạn giáo án CV 5512 tiết kiệm 70% thời gian"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Nội dung chi tiết</label>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
              placeholder="Mô tả rõ vấn đề hoặc chia sẻ kinh nghiệm của bạn..."
            />
          </div>
          <Input
            label="Thẻ tag (phân tách dấu phẩy)"
            placeholder="VD: AI, CV5512, Toán7"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
          {createError && <p className="text-xs font-semibold text-danger">{createError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={creating}>
              Đăng chủ đề
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
