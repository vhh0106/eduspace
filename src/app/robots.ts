import type { MetadataRoute } from 'next';
import { isProductionEnv } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  if (!isProductionEnv()) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    };
  }

  const domain = process.env.NEXT_PUBLIC_DOMAIN || 'vhhedu.tech';
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api/', '/dashboard', '/teacher', '/student', '/parent'],
      },
    ],
    sitemap: `https://${domain}/sitemap.xml`,
  };
}
