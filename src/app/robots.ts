import type { MetadataRoute } from 'next';
import { getConfig } from '@/lib/config';

export const dynamic = 'force-static';

/** /robots.txt: search engines may read everything, and find the site map here. */
export default function robots(): MetadataRoute.Robots {
  const { site } = getConfig();
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(site.url ? { sitemap: `${site.url}/sitemap.xml` } : {}),
  };
}
