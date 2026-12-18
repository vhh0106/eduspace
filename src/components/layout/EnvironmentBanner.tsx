import React from 'react';
import { FlaskConical } from 'lucide-react';
import type { AppEnvironment } from '@/lib/env';

export function EnvironmentBanner({ env }: { env: AppEnvironment }) {
  if (env === 'production') return null;

  const isDevOnline = env === 'development';
  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200"
    >
      <span className="inline-flex flex-wrap items-center justify-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
        <span>
          {isDevOnline
            ? 'MÔI TRƯỜNG DEV (dev.vhhedu.tech) — Dữ liệu thử nghiệm, tách biệt hoàn toàn với bản Production'
            : 'MÔI TRƯỜNG LOCAL DEV — Đang chạy máy phát triển cục bộ'}
        </span>
        {isDevOnline && (
          <a
            href="https://www.vhhedu.tech"
            className="rounded-md bg-amber-900 px-2 py-0.5 text-[11px] font-bold text-white hover:opacity-90 dark:bg-amber-400 dark:text-slate-950"
          >
            Mở Production →
          </a>
        )}
      </span>
    </div>
  );
}
