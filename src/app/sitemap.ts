import type { MetadataRoute } from 'next';
import { getConfig } from '@/lib/config';

export const dynamic = 'force-static';

/** /sitemap.xml: the main page and every page of its own in the menu. */
export default function sitemap(): MetadataRoute.Sitemap {
  const { site, navigation } = getConfig();
  if (!site.url) return [];
  const paths = new Set(['/']);
  for (const item of navigation) {
    if (item.type === 'page') paths.add(item.href === '/' ? '/' : `${item.href.replace(/\/$/, '')}/`);
  }
  return [...paths].map((path) => ({ url: `${site.url}${path}`, priority: path === '/' ? 1 : 0.8 }));
}
