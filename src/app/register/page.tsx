'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('TEACHER');
  const [schoolName, setSchoolName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, role, schoolName }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error?.message || 'Đăng ký thất bại.');
        return;
      }
      toast({
        title: 'Tạo tài khoản thành công!',
        description: 'Toàn bộ công cụ Giáo dục & AI đã mở khóa miễn phí 100%.',
        variant: 'success',
      });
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
          <Link href="/" className="group inline-flex justify-center">
            <BrandLogo size="lg" />
          </Link>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">Đăng ký tài khoản miễn phí</h1>
          <p className="mt-1 text-sm text-muted">Dùng miễn phí 100% công cụ giảng dạy &amp; mua tài khoản AI giá sỉ 24/7</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <Input label="Họ và tên" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Minh Anh" />
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@truong.edu.vn" />
          <Input
            label="Mật khẩu"
            type="password"
            required
            hint="Tối thiểu 8 ký tự, gồm cả chữ cái và chữ số."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Select
            label="Vai trò của bạn"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: 'TEACHER', label: 'Giáo viên' },
              { value: 'STUDENT', label: 'Học sinh' },
              { value: 'PARENT', label: 'Phụ huynh' },
              { value: 'CREATOR', label: 'Content Creator (Đăng bán học liệu)' },
              { value: 'SCHOOL', label: 'Quản lý Trường học / Trung tâm' },
            ]}
          />
          <Input
            label="Trường học / Trung tâm (tùy chọn)"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="THCS Chu Văn An"
          />

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-danger dark:border-red-900/50 dark:bg-red-950/30">
              {error}
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Tạo tài khoản miễn phí
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          Đã có tài khoản?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </Card>
    </div>
  );
}
