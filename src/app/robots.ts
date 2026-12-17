import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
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
