import { getConfig } from '@/lib/config';
import { getBibtexContent, getMarkdownContent, getPageConfig, getTomlContent } from '@/lib/content';
import { parseBibTeX } from '@/lib/bibtexParser';
import { getResearchAreas } from '@/lib/researchAreas';
import { isPdf } from '@/lib/utils';
import type { EducationItem, ExperienceItem } from '@/types/page';
import type { SearchEntry } from '@/types/search';

interface IndexedPageConfig {
  type: string;
  title?: string;
  description?: string;
  source?: string;
  profile?: { research_interests?: string[] };
  sections?: Array<{ type: string; source?: string }>;
  items?: Array<{ title: string; subtitle?: string; date?: string; content?: string }>;
}

function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\*+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pageHref(href: string): string {
  return href.endsWith('/') ? href : `${href}/`;
}

/** Every page and PDF in the menu, with the news items and publications as entries of their own. */
export function buildSearchIndex(): SearchEntry[] {
  const pages: SearchEntry[] = [];
  const parts: SearchEntry[] = [];

  for (const item of getConfig().navigation) {
    if (isPdf(item.href)) parts.push({ kind: 'pdf', title: item.title, text: '', href: item.href });
    if (item.type !== 'page') continue;
    const page = getPageConfig<IndexedPageConfig>(item.target);
    if (!page) continue;

    const href = pageHref(item.href);
    let text = page.description || '';

    if (page.type === 'about') {
      const markdown = (page.sections || [])
        .filter((section) => section.type === 'markdown' && section.source)
        .map((section) => getMarkdownContent(section.source!));
      const areas = (page.sections || []).some((section) => section.type === 'areas')
        ? getResearchAreas().map((area) => `${area.title}: ${area.text}`)
        : [];
      const experience = (page.sections || [])
        .filter((section) => section.type === 'experience' && section.source)
        .flatMap((section) => getTomlContent<{ experience?: ExperienceItem[] }>(section.source!)?.experience || [])
        .map((job) => [job.role, job.organization, job.unit, job.place].filter(Boolean).join(', '));
      const education = (page.sections || [])
        .filter((section) => section.type === 'education' && section.source)
        .flatMap((section) => getTomlContent<{ education?: EducationItem[] }>(section.source!)?.education || [])
        .map((item) => [item.degree, item.school, item.place, item.thesis, item.supervisor].filter(Boolean).join(', '));
      text = plainText([...markdown, ...(page.profile?.research_interests || []), ...areas, ...experience, ...education].join('\n'));

      for (const section of page.sections || []) {
        if (section.type !== 'list' || !section.source) continue;
        const list = getTomlContent<{ news?: Array<{ date: string; content: string }> }>(section.source);
        for (const news of list?.news || []) {
          parts.push({ kind: 'news', title: plainText(news.content), detail: news.date, text: '', href: '/#news' });
        }
      }
    } else if (page.type === 'publication' && page.source) {
      for (const pub of parseBibTeX(getBibtexContent(page.source))) {
        parts.push({
          kind: 'publication',
          title: pub.title,
          detail: [pub.journal || pub.conference, pub.year].filter(Boolean).join(', '),
          text: [pub.authors.map((author) => author.name).join(', '), pub.location, pub.addendum, ...(pub.keywords || [])]
            .filter(Boolean)
            .join(', '),
          href: `${href}?q=${encodeURIComponent(pub.title)}`,
        });
      }
    } else if (page.type === 'text' && page.source) {
      text = plainText(getMarkdownContent(page.source));
    } else if (page.type === 'card') {
      text = [text, ...(page.items || []).map((card) => plainText([card.title, card.subtitle, card.content].filter(Boolean).join(' ')))].join(' ');
    }

    pages.push({ kind: 'page', title: page.title || item.title, text, href });
  }

  return [...pages, ...parts];
}
