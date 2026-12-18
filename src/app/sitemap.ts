import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const domain = process.env.NEXT_PUBLIC_DOMAIN || 'vhhedu.tech';
  const baseUrl = `https://${domain}`;

  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/exam-studio',
    '/documents',
    '/classroom-screen',
    '/ai',
    '/design',
    '/blog',
    '/tools',
    '/resources',
    '/games',
    '/steam',
    '/courses',
    '/shop',
    '/pricing',
    '/brand',
    '/help',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '' || path === '/blog' ? 'daily' : 'weekly',
    priority: path === '' ? 1.0 : path === '/blog' ? 0.9 : 0.7,
  }));

  try {
    const posts = await db.post.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: 'desc' },
      take: 1000,
    });

    const blogRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...blogRoutes];
  } catch {
    return staticRoutes;
  }
}
