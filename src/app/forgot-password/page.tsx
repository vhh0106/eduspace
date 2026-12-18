'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button, Card, Input } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      setDoneMsg(json.data?.message || 'Yêu cầu đã được tiếp nhận.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-md p-7 shadow-elevated">
        <div className="mb-5 text-center">
          <Link href="/" className="group inline-flex justify-center">
            <BrandLogo size="md" />
          </Link>
        </div>
        <h1 className="font-display text-2xl font-bold text-ink">Quên mật khẩu</h1>
        <p className="mt-1 text-sm text-muted">Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>
        {doneMsg ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
            {doneMsg}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" loading={loading} className="w-full">
              Gửi hướng dẫn đặt lại mật khẩu
            </Button>
          </form>
        )}
        <p className="mt-5 text-center text-sm text-muted">
          <Link href="/login" className="font-semibold text-primary hover:underline">
            ← Quay lại đăng nhập
          </Link>
        </p>
      </Card>
    </div>
  );
}
