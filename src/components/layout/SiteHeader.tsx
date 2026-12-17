'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { Button, Drawer } from '@/components/ui/primitives';
import {
  ChevronDown,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  Search,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';

interface HeaderUser {
  fullName: string;
  email: string;
  roles: string[];
}

const MEGA_MENU_GROUPS = [
  {
    title: 'AI hỗ trợ giáo viên (25 công cụ)',
    desc: 'Giáo án, đề kiểm tra, phiếu học tập, slide, nhận xét học sinh',
    href: '/ai',
    icon: Sparkles,
    color: 'text-primary bg-indigo-50 dark:bg-indigo-950/60',
  },
  {
    title: 'Xử lý tài liệu & Hành chính (19 công cụ)',
    desc: 'Gộp/tách PDF-Word, trộn đề nhiều mã đề, giấy khen hàng loạt',
    href: '/documents',
    icon: FileSpreadsheet,
    color: 'text-secondary bg-cyan-50 dark:bg-cyan-950/60',
  },
  {
    title: 'Education Design Studio',
    desc: 'Thiết kế Flashcard, Worksheet, Poster, Chứng nhận kéo-thả',
    href: '/design',
    icon: Palette,
    color: 'text-accent bg-amber-50 dark:bg-amber-950/60',
  },
  {
    title: 'Tiện ích lớp học (30 công cụ)',
    desc: 'Vòng quay, chọn HS, chia nhóm, đồng hồ, đo độ ồn, QR điểm danh',
    href: '/classroom-screen',
    icon: Wrench,
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
  },
];

export function SiteHeader({ user }: { user?: HeaderUser | null }) {
  const { branding, theme, toggleTheme, locale, setLocale, t, setCommandOpen } = useApp();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/resources', label: t.nav.resources },
    { href: '/games', label: t.nav.games },
    { href: '/steam', label: t.nav.steam },
    { href: '/courses', label: t.nav.courses },
    { href: '/shop', label: t.nav.shop },
    { href: '/blog', label: t.nav.blog },
    { href: '/pricing', label: t.nav.pricing },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-white shadow-sm">
            {branding.logoText.slice(0, 1).toUpperCase()}
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-ink">
              {branding.brandName}
            </span>
            <span className="block text-[10px] font-medium text-muted">{branding.domain}</span>
          </div>
        </Link>

        {/* Desktop Nav + Mega Menu */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 xl:flex">
          <Link href="/" className="rounded-lg px-2.5 py-2 text-sm font-medium text-ink hover:bg-slate-100 dark:hover:bg-slate-800">
            {t.nav.home}
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              aria-expanded={megaOpen}
              onClick={() => setMegaOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-ink hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t.nav.tools}
              <ChevronDown className="h-3.5 w-3.5 text-muted" />
            </button>

            {megaOpen && (
              <div className="absolute left-0 top-full w-[560px] pt-2">
                <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border bg-surface p-4 shadow-elevated">
                  {MEGA_MENU_GROUPS.map((g) => {
                    const Icon = g.icon;
                    return (
                      <Link
                        key={g.href}
                        href={g.href}
                        onClick={() => setMegaOpen(false)}
                        className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-canvas"
                      >
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${g.color}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink">{g.title}</p>
                          <p className="mt-0.5 text-xs text-muted">{g.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                  <div className="col-span-2 mt-1 flex items-center justify-between rounded-xl bg-canvas px-3.5 py-2.5 text-xs">
                    <span className="text-muted">Khám phá toàn bộ 90+ công cụ giáo dục trên EduSpace</span>
                    <Link href="/tools" onClick={() => setMegaOpen(false)} className="font-semibold text-primary hover:underline">
                      Xem tất cả →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {navLinks.slice(1).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2.5 py-2 text-sm font-medium text-ink hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Mở tìm kiếm toàn hệ thống"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-2.5 py-2 text-xs text-muted hover:border-primary hover:text-ink"
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline">⌘K</span>
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === 'vi' ? 'en' : 'vi')}
            aria-label="Chuyển đổi ngôn ngữ"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-semibold text-ink hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Globe className="h-3.5 w-3.5 text-primary" />
            {locale.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Chuyển đổi giao diện sáng tối"
            className="rounded-xl border border-border bg-surface p-2 text-ink hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-accent" />}
          </button>

          {user ? (
            <Link href="/dashboard" className="hidden sm:inline-flex">
              <Button size="sm">
                <LayoutDashboard className="h-4 w-4" />
                {t.nav.dashboard}
              </Button>
            </Link>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {t.nav.login}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{t.nav.registerFree}</Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label="Mở menu di động"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-border p-2 text-ink xl:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title={branding.brandName}>
        <div className="flex flex-col gap-1.5">
          <Link href="/tools" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-canvas">
            <Sparkles className="h-4 w-4 text-primary" /> {t.nav.tools}
          </Link>
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-canvas"
            >
              {l.label}
            </Link>
          ))}
          <hr className="my-3 border-border" />
          {user ? (
            <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
              <Button className="w-full">{t.nav.dashboard}</Button>
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">
                  {t.nav.login}
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">{t.nav.registerFree}</Button>
              </Link>
            </div>
          )}
        </div>
      </Drawer>
    </header>
  );
}
