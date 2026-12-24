import type { SiteConfig } from '@/lib/config';

/** Who the website is about, in the schema.org form that search engines read. */
export function personData({ site, author, social }: SiteConfig): Record<string, unknown> {
  const profiles = [social.orcid, social.google_scholar, social.github, social.linkedin, social.x].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.name,
    jobTitle: author.title,
    description: site.description,
    affiliation: { '@type': 'CollegeOrUniversity', name: author.institution },
    ...(site.url ? { url: `${site.url}/`, image: `${site.url}${author.avatar}` } : {}),
    ...(profiles.length ? { sameAs: profiles } : {}),
  };
}
