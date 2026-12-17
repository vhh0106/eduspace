'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';

export function SiteFooter() {
  const { branding } = useApp();

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-white">
              {branding.logoText.slice(0, 1).toUpperCase()}
            </span>
            <span className="font-display text-lg font-extrabold text-ink">{branding.brandName}</span>
          </div>
          <p className="text-sm leading-relaxed text-muted">{branding.taglineVi}</p>
          <p className="text-xs text-muted">
            Email: {branding.supportEmail} · Hotline: {branding.hotline}
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-ink">Hệ sinh thái</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/tools" className="hover:text-primary">Công cụ AI & Giảng dạy</Link></li>
            <li><Link href="/resources" className="hover:text-primary">Kho học liệu số</Link></li>
            <li><Link href="/games" className="hover:text-primary">40 Trò chơi học tập</Link></li>
            <li><Link href="/steam" className="hover:text-primary">STEAM Education Hub</Link></li>
            <li><Link href="/courses" className="hover:text-primary">Khóa học LMS</Link></li>
            <li><Link href="/shop" className="hover:text-primary">Cửa hàng học liệu</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-ink">Hỗ trợ & Kiến thức</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/about" className="hover:text-primary">Giới thiệu</Link></li>
            <li><Link href="/blog" className="hover:text-primary">Blog & Kiến thức</Link></li>
            <li><Link href="/help" className="hover:text-primary">Hướng dẫn sử dụng</Link></li>
            <li><Link href="/pricing" className="hover:text-primary">Bảng giá thành viên</Link></li>
            <li><Link href="/contact" className="hover:text-primary">Liên hệ hợp tác</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-ink">Chính sách & Pháp lý</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/help#privacy" className="hover:text-primary">Chính sách bảo mật</Link></li>
            <li><Link href="/help#terms" className="hover:text-primary">Điều khoản sử dụng</Link></li>
            <li><Link href="/help#payment" className="hover:text-primary">Chính sách thanh toán</Link></li>
            <li><Link href="/help#refund" className="hover:text-primary">Chính sách hoàn tiền</Link></li>
          </ul>
          <div className="mt-4 flex gap-3 text-xs font-semibold text-muted">
            <a href="https://vhhedu.tech" target="_blank" rel="noreferrer" className="hover:text-primary">Facebook</a>
            <a href="https://vhhedu.tech" target="_blank" rel="noreferrer" className="hover:text-primary">YouTube</a>
            <a href="https://vhhedu.tech" target="_blank" rel="noreferrer" className="hover:text-primary">Zalo OA</a>
          </div>
        </div>
      </div>

      <div className="border-t border-border bg-canvas/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {branding.companyName} ({branding.domain}). Bảo lưu mọi quyền.</p>
          <p>{branding.address}</p>
        </div>
      </div>
    </footer>
  );
}
