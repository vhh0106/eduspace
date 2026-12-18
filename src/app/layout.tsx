import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Inter, Nunito } from 'next/font/google';
import './globals.css';
import 'katex/dist/katex.min.css';
import { getBranding } from '@/lib/branding';
import { getAppEnv, isProductionEnv } from '@/lib/env';
import { AppProviders } from '@/components/providers/AppProviders';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { EnvironmentBanner } from '@/components/layout/EnvironmentBanner';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

export async function generateViewport(): Promise<Viewport> {
  const branding = await getBranding();
  return {
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: branding.primaryColor || '#4F46E5' },
      { media: '(prefers-color-scheme: dark)', color: '#0A0F1E' },
    ],
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  const isProd = isProductionEnv();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `https://${branding.domain}`;

  return {
    applicationName: branding.brandName,
    title: {
      default: isProd
        ? `${branding.brandName} — Hệ sinh thái Giáo dục Số Toàn diện`
        : `[DEV] ${branding.brandName} — Môi trường Thử nghiệm`,
      template: isProd ? `%s | ${branding.brandName}` : `[DEV] %s | ${branding.brandName}`,
    },
    description: branding.taglineVi,
    metadataBase: new URL(baseUrl),
    manifest: '/manifest.webmanifest',
    icons: {
      icon: [{ url: '/brand/logo-mark.svg', type: 'image/svg+xml' }],
      apple: [{ url: '/brand/logo-mark.svg', type: 'image/svg+xml' }],
    },
    robots: isProd ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      siteName: branding.brandName,
      title: `${branding.brandName} — Nền tảng Giáo dục Số Toàn diện (${branding.domain})`,
      description: branding.taglineVi,
      locale: 'vi_VN',
      type: 'website',
      images: [
        {
          url: '/brand/og-cover.jpg',
          width: 1200,
          height: 630,
          alt: `${branding.brandName} — Hệ sinh thái Giáo dục Số`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${branding.brandName} — Nền tảng Giáo dục Số Toàn diện`,
      description: branding.taglineVi,
      images: ['/brand/og-cover.jpg'],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const branding = await getBranding();
  const appEnv = getAppEnv();

  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${inter.variable} ${nunito.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <a href="#main-content" className="skip-link">
          Chuyển đến nội dung chính
        </a>
        <EnvironmentBanner env={appEnv} />
        <AppProviders branding={branding}>
          {children}
          <CommandPalette />
        </AppProviders>
      </body>
    </html>
  );
}
