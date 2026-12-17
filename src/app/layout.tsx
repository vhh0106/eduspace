import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Inter, Nunito } from 'next/font/google';
import './globals.css';
import { getBranding } from '@/lib/branding';
import { AppProviders } from '@/components/providers/AppProviders';
import { CommandPalette } from '@/components/layout/CommandPalette';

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

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  return {
    title: {
      default: `${branding.brandName} — Hệ sinh thái Giáo dục Số Toàn diện`,
      template: `%s | ${branding.brandName}`,
    },
    description: branding.taglineVi,
    metadataBase: new URL(`https://${branding.domain}`),
    openGraph: {
      title: `${branding.brandName} — Modern Education SaaS`,
      description: branding.taglineVi,
      locale: 'vi_VN',
      type: 'website',
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const branding = await getBranding();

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
        <AppProviders branding={branding}>
          {children}
          <CommandPalette />
        </AppProviders>
      </body>
    </html>
  );
}
