'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { BookOpen, Cpu, FileText, Gamepad2, GraduationCap, Search, ShoppingBag, Sparkles, X } from 'lucide-react';

interface SearchResults {
  tools: Array<{ slug: string; title: string; href: string; category: string }>;
  resources: Array<{ id: string; slug: string; title: string; subject: string; gradeLevel: string }>;
  games: Array<{ id: string; slug: string; nameVi: string; category: string }>;
  steam: Array<{ id: string; slug: string; title: string; gradeBand: string }>;
  courses: Array<{ id: string; slug: string; title: string }>;
  products: Array<{ id: string; slug: string; title: string }>;
  posts: Array<{ id: string; slug: string; titleVi: string }>;
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, t } = useApp();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    if (!commandOpen) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/public/search?q=${encodeURIComponent(query)}`);
        const json = await res.json();
        if (json.success) setResults(json.data);
      } catch {
        // ignore transient errors
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  if (!commandOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm toàn hệ thống"
      className="fixed inset-0 z-[85] flex items-start justify-center bg-slate-950/60 px-4 pt-20 backdrop-blur-sm"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search className="h-5 w-5 text-primary" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            aria-label="Đóng tìm kiếm"
            onClick={() => setCommandOpen(false)}
            className="rounded-lg p-1 text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 text-sm">
          {loading && <p className="py-6 text-center text-muted">{t.common.loading}</p>}

          {!loading && results && (
            <div className="space-y-4">
              {results.tools.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Công cụ & AI</p>
                  <div className="space-y-1">
                    {results.tools.map((item) => (
                      <Link
                        key={item.slug}
                        href={item.href}
                        onClick={() => setCommandOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Sparkles className="h-4 w-4 text-primary" />
                        <span className="font-medium text-ink">{item.title}</span>
                        <span className="ml-auto text-xs text-muted">{item.category}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.resources.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Kho học liệu</p>
                  {results.resources.map((r) => (
                    <Link
                      key={r.id}
                      href={`/resources/${r.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <BookOpen className="h-4 w-4 text-secondary" />
                      <span className="font-medium text-ink">{r.title}</span>
                      <span className="ml-auto text-xs text-muted">{r.gradeLevel}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.games.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Trò chơi học tập</p>
                  {results.games.map((g) => (
                    <Link
                      key={g.id}
                      href={`/games/${g.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Gamepad2 className="h-4 w-4 text-accent" />
                      <span className="font-medium text-ink">{g.nameVi}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.steam.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Dự án STEAM</p>
                  {results.steam.map((s) => (
                    <Link
                      key={s.id}
                      href={`/steam/${s.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Cpu className="h-4 w-4 text-emerald-500" />
                      <span className="font-medium text-ink">{s.title}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.courses.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Khóa học LMS</p>
                  {results.courses.map((c) => (
                    <Link
                      key={c.id}
                      href={`/courses/${c.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <GraduationCap className="h-4 w-4 text-primary" />
                      <span className="font-medium text-ink">{c.title}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.products.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Cửa hàng</p>
                  {results.products.map((p) => (
                    <Link
                      key={p.id}
                      href={`/shop/${p.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ShoppingBag className="h-4 w-4 text-accent" />
                      <span className="font-medium text-ink">{p.title}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.posts.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted">Blog & Kiến thức</p>
                  {results.posts.map((p) => (
                    <Link
                      key={p.id}
                      href={`/blog/${p.slug}`}
                      onClick={() => setCommandOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FileText className="h-4 w-4 text-muted" />
                      <span className="font-medium text-ink">{p.titleVi}</span>
                    </Link>
                  ))}
                </div>
              )}

              {query &&
                results.tools.length === 0 &&
                results.resources.length === 0 &&
                results.games.length === 0 &&
                results.steam.length === 0 &&
                results.courses.length === 0 &&
                results.products.length === 0 &&
                results.posts.length === 0 && (
                  <p className="py-6 text-center text-muted">
                    Không tìm thấy kết quả nào cho &ldquo;{query}&rdquo;.
                  </p>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
