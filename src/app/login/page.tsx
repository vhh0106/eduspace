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

        <div className="mt-6 rounded-xl border border-dashed border-border bg-canvas p-3 text-xs text-muted">
          <p className="font-semibold text-ink">Tài khoản thử nghiệm môi trường Dev (mật khẩu: EduSpace@2026):</p>
          <p className="mt-1">• Admin: <code>admin@eduspace.local</code></p>
          <p>• Giáo viên: <code>teacher@eduspace.local</code></p>
          <p>• Học sinh: <code>student@eduspace.local</code> · Phụ huynh: <code>parent@eduspace.local</code></p>
        </div>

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
