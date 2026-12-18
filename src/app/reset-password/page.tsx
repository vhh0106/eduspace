'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Card, Input } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/brand/BrandLogo';

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Liên kết thiếu mã xác thực. Vui lòng gửi lại yêu cầu Quên mật khẩu.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = await res.json();
      if (json.success) {
        setSuccessMsg(json.data.message);
      } else {
        setError(json.error?.message || 'Không thể đặt lại mật khẩu.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-7 shadow-elevated">
      <div className="mb-5 text-center">
        <Link href="/" className="group inline-flex justify-center">
          <BrandLogo size="md" />
        </Link>
      </div>
      <h1 className="font-display text-2xl font-bold text-ink">Đặt lại mật khẩu</h1>
      <p className="mt-1 text-sm text-muted">Tạo mật khẩu mới tối thiểu 8 ký tự cho tài khoản EduSpace.</p>
      {successMsg ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
            {successMsg}
          </div>
          <Link href="/login" className="block">
            <Button className="w-full">Đăng nhập ngay</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <Input
            label="Mật khẩu mới"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Xác nhận mật khẩu mới"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {error && <p className="text-xs font-semibold text-danger">{error}</p>}
          <Button type="submit" loading={loading} className="w-full">
            Lưu mật khẩu mới
          </Button>
        </form>
      )}
      <p className="mt-5 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-primary hover:underline">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <Suspense fallback={<Card className="p-8 text-sm text-muted">Đang tải...</Card>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
