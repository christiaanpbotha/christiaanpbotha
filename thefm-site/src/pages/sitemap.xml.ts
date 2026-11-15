import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../config/site';
import { services, areas } from '../data/nav';

/**
 * /sitemap.xml, generated at build time.
 * <lastmod> comes from each page's own `updated` date, so it only changes when the content does.
 * Pages marked noindex (404, thank-you) are left out.
 */
const STATIC_UPDATED = '2026-11-15'; // Bump when home, services hub, about, contact or privacy copy changes.

export const GET: APIRoute = async () => {
  const [serviceEntries, areaEntries, posts] = await Promise.all([getCollection('services'), getCollection('areas'), getCollection('blog')]);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const newest = (dates: Date[]) => day(new Date(Math.max(...dates.map(Number))));

  const urls: { path: string; lastmod: string; priority: string }[] = [
    { path: '/', lastmod: STATIC_UPDATED, priority: '1.0' },
    { path: '/services', lastmod: STATIC_UPDATED, priority: '0.9' },
    ...services.map((s) => ({
      path: s.path,
      lastmod: day(serviceEntries.find((e) => e.id === s.slug)!.data.updated),
      priority: '0.9',
    })),
    ...areas.map((a) => ({
      path: `/${a.slug}`,
      lastmod: day(areaEntries.find((e) => e.id === a.slug)!.data.updated),
      priority: '0.8',
    })),
    { path: '/about', lastmod: STATIC_UPDATED, priority: '0.7' },
    { path: '/contact', lastmod: STATIC_UPDATED, priority: '0.7' },
    { path: '/blog', lastmod: newest(posts.map((p) => p.data.updated)), priority: '0.6' },
    ...posts
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((p) => ({ path: `/blog/${p.id}`, lastmod: day(p.data.updated), priority: '0.6' })),
    { path: '/privacy', lastmod: STATIC_UPDATED, priority: '0.2' },
  ];

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map((u) => `  <url><loc>${site.url}${u.path === '/' ? '/' : u.path}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`)
      .join('\n') +
    `\n</urlset>\n`;

  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
