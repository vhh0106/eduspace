'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Button, Drawer } from '@/components/ui/primitives';
import {
  ChevronDown,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  Menu,
  Moon,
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
    title: 'Studio Khảo thí 7991 & AI Giáo viên',
    desc: 'Đề 5 phần + 12 tiêu chí, Giáo án 4 Thông tư, xuất PowerPoint (.pptx), Excel nhận xét & nâng cấp Word',
    href: '/exam-studio',
    icon: Sparkles,
    color: 'text-primary bg-indigo-50 dark:bg-indigo-950/60',
  },
  {
    title: 'Trộn Đề & PDF Pro',
    desc: 'Trộn nhiều mã đề chuẩn A4, xuất Word/Excel, gộp/tách, sắp trang & đóng dấu PDF',
    href: '/documents',
    icon: FileSpreadsheet,
    color: 'text-secondary bg-cyan-50 dark:bg-cyan-950/60',
  },
  {
    title: 'Classroom Screen Pro',
    desc: 'Vòng quay tên lớp SVG, chia nhóm, đồng hồ, bảng điểm & bảng trắng tối ưu máy chiếu',
    href: '/classroom-screen',
    icon: Wrench,
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    title: 'Flashcard & Phiếu Tự Chấm',
    desc: 'Tạo bộ thẻ lật ghi nhớ và phiếu bài tập trực tuyến tự động chấm điểm cho học sinh',
    href: '/ai',
    icon: LayoutDashboard,
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60',
  },
];

const MEGA_MENU_QUICK_LINKS = [
  { href: '/design', label: 'Design Studio' },
  { href: '/tools', label: 'Virtual Lab & QR' },
  { href: '/steam', label: 'STEAM Hub' },
  { href: '/creator', label: 'Creator' },
  { href: '/pricing', label: 'Bảng giá' },
];

export function SiteHeader({ user }: { user?: HeaderUser | null }) {
  const pathname = usePathname();
  const { branding, theme, toggleTheme, locale, setLocale, t, setCommandOpen } = useApp();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryNavLinks = [
    { href: '/resources', label: t.nav.resources },
    { href: '/games', label: t.nav.games },
    { href: '/courses', label: t.nav.courses },
    { href: '/shop', label: t.nav.shop },
    { href: '/blog', label: t.nav.blog },
  ];

  const isToolsActive = ['/exam-studio', '/ai', '/documents', '/classroom-screen', '/design', '/tools'].some((p) =>
    pathname?.startsWith(p)
  );

  const mobileNavLinks = [
    { href: '/exam-studio', label: 'Studio Đề 7991 & PowerPoint' },
    { href: '/documents', label: 'Trộn Đề & PDF Pro' },
    { href: '/classroom-screen', label: 'Classroom Screen Pro' },
    { href: '/ai', label: 'Flashcard & Phiếu Tự Chấm' },
    { href: '/design', label: 'Design Studio' },
    { href: '/tools', label: 'Virtual Lab & Tiện ích' },
    ...primaryNavLinks,
    { href: '/steam', label: t.nav.steam },
    { href: '/pricing', label: t.nav.pricing },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-white shadow-[0_2px_8px_rgba(79,70,229,0.3)] transition-transform duration-150 group-hover:scale-105">
            {branding.logoText.slice(0, 1).toUpperCase()}
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-ink">
              {branding.brandName}
            </span>
            <span className="block text-[10px] font-medium text-muted">{branding.domain}</span>
          </div>
        </Link>

        {/* Desktop Nav — 6 crisp top-level items with active indicator */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              aria-expanded={megaOpen}
              onClick={() => setMegaOpen((o) => !o)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                isToolsActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-ink hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
              }`}
            >
              {t.nav.tools}
              <ChevronDown className={`h-3.5 w-3.5 text-muted transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
            </button>

            {megaOpen && (
              <div className="absolute left-0 top-full w-[580px] pt-2">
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
                          <p className="text-sm font-bold text-ink">{g.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">{g.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                  <div className="col-span-2 mt-1 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      {MEGA_MENU_QUICK_LINKS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMegaOpen(false)}
                          className="font-semibold text-muted transition hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                    <Link
                      href="/tools"
                      onClick={() => setMegaOpen(false)}
                      className="font-bold text-primary hover:underline"
                    >
                      Tất cả →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {primaryNavLinks.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-ink hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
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
            className="rounded-xl border border-border p-2 text-ink lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title={branding.brandName}>
        <div className="flex flex-col gap-1">
          {mobileNavLinks.map((l) => (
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
