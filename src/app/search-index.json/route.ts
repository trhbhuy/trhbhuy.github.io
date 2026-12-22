import { buildSearchIndex } from '@/lib/searchIndex';

// Written once at build time as out/search-index.json; the search box loads it when first opened.
export const dynamic = 'force-static';

export function GET() {
  return Response.json(buildSearchIndex());
}
