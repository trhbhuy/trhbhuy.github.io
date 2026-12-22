/** One result of the site search. The index is written to /search-index.json at build time. */
export interface SearchEntry {
  kind: 'page' | 'pdf' | 'news' | 'publication';
  title: string;
  /** Short line under the title, such as venue and year. */
  detail?: string;
  /** Further text that is searched but only shown as a snippet around the match. */
  text: string;
  href: string;
}
