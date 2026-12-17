'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { Button, Card, Input, Select } from '@/components/ui/primitives';

export function ProfileForm({
  initial,
}: {
  initial: {
    fullName: string;
    email: string;
    phone: string;
    bio: string;
    schoolName: string;
    subjectArea: string;
    gradeLevel: string;
    province: string;
    preferredLocale: string;
  };
}) {
  const { toast } = useApp();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: 'Đã lưu hồ sơ cá nhân', variant: 'success' });
      } else {
        toast({ title: 'Lỗi lưu hồ sơ', description: json.error?.message, variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-2xl">
      <h2 className="font-display text-lg font-bold text-ink">Thông tin cá nhân</h2>
      <p className="mt-1 text-sm text-muted">Cập nhật hồ sơ hiển thị trên lớp học và thư viện học liệu.</p>
      <form onSubmit={onSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input label="Họ và tên" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <Input label="Email" value={form.email} disabled hint="Email đăng nhập cố định" />
        <Input label="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input label="Trường học / Trung tâm" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} />
        <Input label="Môn giảng dạy / Quan tâm" value={form.subjectArea} onChange={(e) => setForm({ ...form, subjectArea: e.target.value })} />
        <Input label="Khối lớp" value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} />
        <Input label="Tỉnh / Thành phố" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
        <Select
          label="Ngôn ngữ ưu tiên"
          value={form.preferredLocale}
          onChange={(e) => setForm({ ...form, preferredLocale: e.target.value })}
          options={[
            { value: 'vi', label: 'Tiếng Việt (Mặc định)' },
            { value: 'en', label: 'English' },
          ]}
        />
        <div className="sm:col-span-2">
          <Input label="Giới thiệu ngắn" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>
        <div className="sm:col-span-2 pt-2">
          <Button type="submit" loading={saving}>
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Card>
  );
}
