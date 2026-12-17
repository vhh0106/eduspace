'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Gamepad2, Radio } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

export default function JoinGamePinPage() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = pin.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Mã PIN gồm đúng 6 chữ số (do giáo viên cung cấp).');
      return;
    }
    setError(null);
    router.push(`/play/${cleaned}`);
  }

  return (
    <div className="font-student flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-600 via-primary to-cyan-500 p-4">
      <Card className="w-full max-w-md space-y-6 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Gamepad2 className="h-9 w-9" />
        </div>
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            EduSpace Live Arena
          </span>
          <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">Nhập mã PIN lớp học</h1>
          <p className="text-sm text-muted">
            Nhập mã PIN 6 chữ số trên màn hình của thầy/cô để tham gia trò chơi ngay!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (error) setError(null);
            }}
            placeholder="000000"
            aria-label="Mã PIN 6 chữ số"
            className="w-full rounded-2xl border-2 border-border bg-slate-50 py-4 text-center font-mono text-3xl font-black tracking-[0.35em] text-ink focus:border-primary focus:outline-none dark:bg-slate-900"
          />
          {error && <p className="text-sm font-semibold text-danger">{error}</p>}
          <Button type="submit" size="lg" className="w-full">
            Tham gia phòng chơi
            <ArrowRight className="h-5 w-5" />
          </Button>
        </form>

        <div className="pt-2 text-xs text-muted">
          Bạn là giáo viên?{' '}
          <Link href="/games" className="font-bold text-primary hover:underline">
            Quay lại kho 40 trò chơi
          </Link>
        </div>
      </Card>
    </div>
  );
}
