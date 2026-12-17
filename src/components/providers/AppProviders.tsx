'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DICTIONARIES, type Locale } from '@/lib/i18n/dictionaries';
import type { BrandingConfig } from '@/lib/branding';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';

type Theme = 'light' | 'dark';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'warning' | 'info';
}

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (typeof DICTIONARIES)[Locale];
  branding: BrandingConfig;
  toast: (item: Omit<ToastItem, 'id'>) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProviders');
  return ctx;
}

export function AppProviders({
  branding,
  children,
}: {
  branding: BrandingConfig;
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());
  const [theme, setTheme] = useState<Theme>('light');
  const [locale, setLocaleState] = useState<Locale>('vi');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('eduspace_theme') as Theme | null) || 'light';
    const savedLocale = (localStorage.getItem('eduspace_locale') as Locale | null) || 'vi';
    setTheme(savedTheme);
    setLocaleState(savedLocale);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', branding.primaryColor);
    root.style.setProperty('--color-secondary', branding.secondaryColor);
    root.style.setProperty('--color-accent', branding.accentColor);
  }, [branding]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('eduspace_theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  };

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    localStorage.setItem('eduspace_locale', loc);
    document.documentElement.lang = loc;
  };

  const toast = (item: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...item, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      locale,
      setLocale,
      t: DICTIONARIES[locale],
      branding,
      toast,
      commandOpen,
      setCommandOpen,
    }),
    [theme, locale, branding, commandOpen]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={value}>
        {children}
        {/* Accessible Toast Notification Stack */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-4 right-4 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        >
          {toasts.map((item) => {
            const Icon =
              item.variant === 'success'
                ? CheckCircle2
                : item.variant === 'error'
                ? XCircle
                : item.variant === 'warning'
                ? AlertTriangle
                : Info;
            const accentClass =
              item.variant === 'success'
                ? 'border-emerald-500/40 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/90 dark:text-emerald-50'
                : item.variant === 'error'
                ? 'border-red-500/40 bg-red-50 text-red-950 dark:bg-red-950/90 dark:text-red-50'
                : item.variant === 'warning'
                ? 'border-amber-500/40 bg-amber-50 text-amber-950 dark:bg-amber-950/90 dark:text-amber-50'
                : 'border-indigo-500/40 bg-surface text-ink';
            return (
              <div
                key={item.id}
                role="status"
                className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-elevated transition-all ${accentClass}`}
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.title}</p>
                  {item.description && <p className="mt-0.5 text-xs opacity-85">{item.description}</p>}
                </div>
                <button
                  type="button"
                  aria-label="Đóng thông báo"
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== item.id))}
                  className="rounded p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </AppContext.Provider>
    </QueryClientProvider>
  );
}
