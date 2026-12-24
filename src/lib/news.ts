import { parseBibTeX } from '@/lib/bibtexParser';
import { getBibtexContent, getTomlContent } from '@/lib/content';

export interface NewsEntry {
  date: string;
  content: string;
  /** Key of a paper in publications.bib. */
  paper?: string;
  paperTitle?: string;
  paperUrl?: string;
}

/** The news items of a TOML file. An item with `paper` gets the title and the address of that paper. */
export function getNews(source: string, locale?: string): NewsEntry[] {
  const news = getTomlContent<{ news?: NewsEntry[] }>(source, locale)?.news || [];
  if (!news.some((item) => item.paper)) return news;

  const papers = parseBibTeX(getBibtexContent('publications.bib', locale), locale);
  return news.map((item) => {
    const paper = item.paper ? papers.find((pub) => pub.id === item.paper) : undefined;
    if (item.paper && !paper) throw new Error(`news: no paper "${item.paper}" in publications.bib`);
    if (!paper) return item;
    return { ...item, paperTitle: paper.title, paperUrl: paper.doi ? `https://doi.org/${paper.doi}` : paper.url || paper.pdfUrl };
  });
}
