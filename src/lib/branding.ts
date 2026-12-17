import { db } from './db';

export interface BrandingConfig {
  brandName: string;
  taglineVi: string;
  taglineEn: string;
  domain: string;
  logoText: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  supportEmail: string;
  hotline: string;
  companyName: string;
  address: string;
}

export const FALLBACK_BRANDING: BrandingConfig = {
  brandName: 'EduSpace',
  taglineVi: 'Hệ sinh thái giáo dục số toàn diện cho giáo viên, học sinh và nhà trường',
  taglineEn: 'Comprehensive Digital Education Ecosystem for Teachers, Students & Schools',
  domain: 'vhhedu.tech',
  logoText: 'EduSpace',
  primaryColor: '#4F46E5',
  secondaryColor: '#06B6D4',
  accentColor: '#F59E0B',
  supportEmail: 'support@vhhedu.tech',
  hotline: '1900 6868',
  companyName: 'EduSpace Education Technology',
  address: 'Việt Nam • vhhedu.tech',
};

export async function getBranding(): Promise<BrandingConfig> {
  try {
    const row = await db.siteSetting.findUnique({ where: { key: 'branding' } });
    if (!row || typeof row.value !== 'object' || row.value === null) {
      return FALLBACK_BRANDING;
    }
    return { ...FALLBACK_BRANDING, ...(row.value as Partial<BrandingConfig>) };
  } catch {
    return FALLBACK_BRANDING;
  }
}
