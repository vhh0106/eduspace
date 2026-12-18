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
          <h3 className="font-display text-sm font-bold text-ink">Công cụ nổi bật</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/exam-studio" className="hover:text-primary">Studio Đề 7991 &amp; PowerPoint</Link></li>
            <li><Link href="/documents" className="hover:text-primary">Trộn Đề &amp; PDF Pro</Link></li>
            <li><Link href="/classroom-screen" className="hover:text-primary">Classroom Screen Pro</Link></li>
            <li><Link href="/ai" className="hover:text-primary">Flashcard &amp; Phiếu Tự Chấm</Link></li>
            <li><Link href="/design" className="hover:text-primary">Education Design Studio</Link></li>
            <li><Link href="/games" className="hover:text-primary">Game Arena &amp; Thi đấu PIN</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-ink">Hệ sinh thái</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/resources" className="hover:text-primary">Kho học liệu số</Link></li>
            <li><Link href="/courses" className="hover:text-primary">Khóa học LMS</Link></li>
            <li><Link href="/steam" className="hover:text-primary">STEAM Education Hub</Link></li>
            <li><Link href="/shop" className="hover:text-primary">Cửa hàng học liệu</Link></li>
            <li><Link href="/creator" className="hover:text-primary">Creator Marketplace</Link></li>
            <li><Link href="/community" className="hover:text-primary">Cộng đồng giáo viên</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-ink">Hỗ trợ &amp; Pháp lý</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/blog" className="hover:text-primary">Blog &amp; Kiến thức</Link></li>
            <li><Link href="/pricing" className="hover:text-primary">Bảng giá thành viên</Link></li>
            <li><Link href="/help" className="hover:text-primary">Trung tâm Trợ giúp</Link></li>
            <li><Link href="/help#privacy" className="hover:text-primary">Chính sách bảo mật</Link></li>
            <li><Link href="/help#terms" className="hover:text-primary">Điều khoản sử dụng</Link></li>
            <li><Link href="/help#payment" className="hover:text-primary">Thanh toán &amp; Hoàn tiền</Link></li>
          </ul>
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
