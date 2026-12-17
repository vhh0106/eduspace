'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import type { AuthUser } from '@/lib/auth/session';
import { Badge, Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import {
  LogOut,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';

export interface NavGroup {
  label: string;
  items: Array<{ href: string; label: string; badge?: string }>;
}

export function WorkspaceShell({
  user,
  title,
  subtitle,
  groups,
  isStudentMode = false,
  children,
}: {
  user: AuthUser;
  title: string;
  subtitle?: string;
  groups: NavGroup[];
  isStudentMode?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { branding, theme, toggleTheme, setCommandOpen, toast } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    toast({ title: 'Đã đăng xuất thành công', variant: 'info' });
    router.push('/');
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-display text-sm font-extrabold text-white">
            {branding.logoText.slice(0, 1).toUpperCase()}
          </span>
          <span className="font-display text-base font-extrabold text-ink">{branding.brandName}</span>
        </Link>
        <button
          type="button"
          aria-label="Đóng thanh bên"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-muted lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[11px] font-bold uppercase tracking-wider text-muted">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition',
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-ink hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={cn(
                          'ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold',
                          active ? 'bg-white/20 text-white' : 'bg-canvas text-muted'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border p-3">
        <div className="mb-2.5 rounded-xl bg-canvas p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">{user.planNameVi}</span>
            <Badge variant="primary">
              <Sparkles className="h-3 w-3" /> {user.creditBalance} AI
            </Badge>
          </div>
          <p className="mt-1 truncate text-xs text-muted">{user.email}</p>
        </div>
        <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
          <LogOut className="h-4 w-4" /> Đăng xuất
        </Button>
      </div>
    </div>
  );

  return (
    <div className={cn('flex min-h-screen bg-canvas', isStudentMode && 'font-student')}>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-72 bg-surface shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-border p-2 text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-ink sm:text-lg">{title}</h1>
              {subtitle && <p className="hidden text-xs text-muted sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-muted hover:border-primary"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Tìm nhanh (⌘K)</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="rounded-xl border border-border bg-surface p-2 text-ink"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-accent" />}
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
