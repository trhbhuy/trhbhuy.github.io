import type { ResearchAreaItem } from '@/types/page';
import { getTomlContent } from './content';

/** The research areas of content/research_areas.toml. */
export function getResearchAreas(locale?: string): ResearchAreaItem[] {
  return getTomlContent<{ areas?: ResearchAreaItem[] }>('research_areas.toml', locale)?.areas || [];
}
