'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';

/* 1. Button */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-primary text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.18)] hover:brightness-105 hover:shadow-[0_6px_16px_-4px_rgba(79,70,229,0.45)]',
    secondary:
      'bg-secondary text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.18)] hover:brightness-105',
    accent:
      'bg-accent text-slate-950 shadow-[0_1px_2px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105',
    outline:
      'border border-border bg-surface text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800/80',
    ghost: 'bg-transparent text-ink hover:bg-slate-100/80 dark:hover:bg-slate-800/70',
    danger: 'bg-danger text-white shadow-sm hover:brightness-105',
  };
  const sizes: Record<string, string> = {
    sm: 'h-9 px-3.5 text-xs rounded-xl',
    md: 'h-10 px-4.5 text-sm rounded-xl',
    lg: 'h-12 px-6 text-sm sm:text-base rounded-2xl',
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/* 2. Input */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className, ...props }: InputProps) {
  const inputId = id || (label ? `in-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition focus:border-primary focus:ring-2 focus:ring-primary/15',
          error && 'border-danger',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/* 3. Select */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, error, options, id, className, ...props }: SelectProps) {
  const selectId = id || (label ? `sel-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition focus:border-primary focus:ring-2 focus:ring-primary/15',
          error && 'border-danger',
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

/* 4. Card */
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'surface-elevated rounded-2xl border border-border/80 p-5 transition-all duration-200',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* 5. Badge */
export function Badge({
  variant = 'primary',
  className,
  children,
}: {
  variant?: 'primary' | 'secondary' | 'accent' | 'success' | 'danger' | 'neutral';
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    primary: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    secondary: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300',
    accent: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    danger: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/* 6. Modal */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* 7. Drawer */
export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] flex justify-end bg-slate-950/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-md overflow-y-auto border-l border-border bg-surface p-6 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button
            type="button"
            aria-label="Đóng bảng"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* 8. Tabs */
export function Tabs({
  items,
  activeKey,
  onChange,
}: {
  items: Array<{ key: string; label: string }>;
  activeKey: string;
  onChange: (key: string) => void;
}) {
  return (
    <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-canvas p-1">
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-sm font-semibold transition',
              active
                ? 'bg-surface text-primary shadow-sm'
                : 'text-muted hover:text-ink'
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* 9. Dropdown */
export function Dropdown({
  trigger,
  items,
}: {
  trigger: React.ReactNode;
  items: Array<{ label: string; onClick?: () => void; href?: string; danger?: boolean }>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-elevated"
        >
          {items.map((it) =>
            it.href ? (
              <Link
                key={it.label}
                href={it.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-ink hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {it.label}
              </Link>
            ) : (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  it.onClick?.();
                }}
                className={cn(
                  'block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800',
                  it.danger ? 'text-danger' : 'text-ink'
                )}
              >
                {it.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* 10. Tooltip */
export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-md transition group-hover:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

/* 11. SearchBar */
export function SearchBar({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  onSubmit,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  className?: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={cn('relative flex items-center', className)}
    >
      <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-muted/70 focus:border-primary"
      />
      {value && (
        <button
          type="button"
          aria-label="Xóa từ khóa"
          onClick={() => onChange('')}
          className="absolute right-2.5 rounded p-1 text-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  );
}

/* 12. Skeleton */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800', className)} />;
}

/* 13. EmptyState */
export function EmptyState({
  title = 'Chưa có dữ liệu',
  description = 'Các mục mới sẽ xuất hiện tại đây ngay khi được tạo.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-canvas/50 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-primary dark:bg-indigo-950/50">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* 14. ErrorState */
export function ErrorState({
  title = 'Đã xảy ra lỗi',
  description = 'Không thể tải dữ liệu lúc này. Vui lòng thử lại.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/30"
    >
      <AlertCircle className="mb-2 h-8 w-8 text-danger" />
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}

/* 15. Breadcrumb */
export function Breadcrumb({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-primary">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

/* 16. Pagination */
export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-4">
      <p className="text-xs text-muted">
        Trang <strong className="text-ink">{page}</strong> / {totalPages}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" /> Trước
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Sau <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* 17. DataTable */
export function DataTable<T extends { id: string }>({
  columns,
  data,
  emptyTitle,
}: {
  columns: Array<{ key: string; header: string; render: (row: T) => React.ReactNode }>;
  data: T[];
  emptyTitle?: string;
}) {
  if (data.length === 0) {
    return <EmptyState title={emptyTitle || 'Không có bản ghi nào'} />;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-canvas/80 text-xs font-semibold uppercase tracking-wide text-muted">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-4 py-3">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((row) => (
            <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
              {columns.map((c) => (
                <td key={c.key} className="px-4 py-3.5 text-ink">
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* 18. FileUpload */
export function FileUpload({
  accept,
  label = 'Kéo thả tài liệu vào đây hoặc chọn từ máy tính',
  onFileSelect,
}: {
  accept?: string;
  label?: string;
  onFileSelect: (file: File) => void;
}) {
  return (
    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-canvas/60 px-6 py-8 text-center transition hover:border-primary">
      <UploadCloud className="mb-2 h-8 w-8 text-primary" />
      <span className="text-sm font-semibold text-ink">{label}</span>
      <span className="mt-1 text-xs text-muted">Hỗ trợ PDF, DOCX, PPTX, XLSX, PNG, JPG</span>
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelect(f);
        }}
      />
    </label>
  );
}

/* 19. RichTextEditor (Clean semantic editor foundation for Blog & Lesson Plans) */
export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung (hỗ trợ Markdown & công thức toán)...',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  const appendSnippet = (snippet: string) => onChange(`${value}${value ? '\n' : ''}${snippet}`);
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap gap-1 border-b border-border bg-canvas px-2.5 py-2 text-xs">
        <button type="button" onClick={() => appendSnippet('**Chữ đậm**')} className="rounded px-2 py-1 font-bold hover:bg-slate-200 dark:hover:bg-slate-700">
          B
        </button>
        <button type="button" onClick={() => appendSnippet('*Chữ nghiêng*')} className="rounded px-2 py-1 italic hover:bg-slate-200 dark:hover:bg-slate-700">
          I
        </button>
        <button type="button" onClick={() => appendSnippet('## Tiêu đề mục')} className="rounded px-2 py-1 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700">
          H2
        </button>
        <button type="button" onClick={() => appendSnippet('- Mục danh sách')} className="rounded px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700">
          Danh sách
        </button>
        <button type="button" onClick={() => appendSnippet('$$a^2 + b^2 = c^2$$')} className="rounded px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700">
          Công thức
        </button>
      </div>
      <textarea
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-y bg-surface p-3.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
      />
    </div>
  );
}
