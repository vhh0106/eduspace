'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Button, Card, Input } from '@/components/ui/primitives';

export default function LoginPage() {
  const router = useRouter();
  const { branding, toast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error?.message || 'Đăng nhập thất bại.');
        return;
      }
      toast({ title: `Chào mừng ${json.data.fullName}!`, variant: 'success' });
      router.push(json.data.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-md p-7 shadow-elevated">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-white">
              {branding.logoText.slice(0, 1).toUpperCase()}
            </span>
            <span className="font-display text-xl font-extrabold text-ink">{branding.brandName}</span>
          </Link>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">Đăng nhập hệ thống</h1>
          <p className="mt-1 text-sm text-muted">Truy cập không gian giảng dạy, học tập và quản trị</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teacher@eduspace.local"
          />
          <Input
            label="Mật khẩu"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-danger dark:border-red-900/50 dark:bg-red-950/30">
              {error}
            </div>
          )}
          <div className="flex items-center justify-end">
            <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
          <Button type="submit" loading={loading} className="w-full" size="lg">
            Đăng nhập
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-border" />
          <span>hoặc</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => {
            window.location.href = '/api/v1/auth/google';
          }}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
            <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
            <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          Tiếp tục với Google
        </button>

        {process.env.NEXT_PUBLIC_APP_ENV !== 'production' && (
          <div className="mt-6 rounded-xl border border-dashed border-border bg-canvas p-3 text-xs text-muted">
            <p className="font-semibold text-ink">Tài khoản thử nghiệm môi trường Dev (mật khẩu: EduSpace@2026):</p>
            <p className="mt-1">• Admin: <code>admin@eduspace.local</code></p>
            <p>• Giáo viên: <code>teacher@eduspace.local</code></p>
            <p>• Học sinh: <code>student@eduspace.local</code> · Phụ huynh: <code>parent@eduspace.local</code></p>
          </div>
        )}

        <p className="mt-5 text-center text-sm text-muted">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Đăng ký miễn phí
          </Link>
        </p>
      </Card>
    </div>
  );
}
