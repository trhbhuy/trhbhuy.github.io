'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useMessages } from '@/lib/i18n/useMessages';
import { isPdf } from '@/lib/utils';
import type { SearchEntry } from '@/types/search';

const MAX_RESULTS = 20;

function normalize(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Entries that contain every word of the query; matches in the title come first. */
function findEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const inTitle: SearchEntry[] = [];
  const elsewhere: SearchEntry[] = [];
  for (const entry of entries) {
    const title = normalize(entry.title);
    const all = `${title} ${normalize(entry.detail || '')} ${normalize(entry.text)}`;
    if (words.every((word) => title.includes(word))) inTitle.push(entry);
    else if (words.every((word) => all.includes(word))) elsewhere.push(entry);
  }
  return [...inTitle, ...elsewhere].slice(0, MAX_RESULTS);
}

/** The part of the entry's text around the first query word that is not already in its title or detail. */
function snippet(entry: SearchEntry, query: string): string | null {
  const shown = normalize(`${entry.title} ${entry.detail || ''}`);
  const word = normalize(query).split(/\s+/).find((w) => w && !shown.includes(w));
  const at = word ? normalize(entry.text).indexOf(word) : -1;
  if (at < 0) return null;
  const start = Math.max(0, at - 40);
  const end = Math.min(entry.text.length, at + 80);
  return `${start > 0 ? '…' : ''}${entry.text.slice(start, end).trim()}${end < entry.text.length ? '…' : ''}`;
}

export default function SiteSearch({ buttonClassName }: { buttonClassName?: string }) {
  const messages = useMessages();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  const results = useMemo(() => findEntries(entries || [], query), [entries, query]);

  const openSearch = async () => {
    setQuery('');
    setOpen(true);
    if (entries) return;
    setFailed(false);
    try {
      const response = await fetch('/search-index.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setEntries(await response.json());
    } catch (error) {
      console.error('Could not load the search index:', error);
      setFailed(true);
    }
  };

  const goTo = (entry: SearchEntry | null) => {
    if (!entry) return;
    setOpen(false);
    if (isPdf(entry.href)) window.open(entry.href, '_blank', 'noopener');
    else router.push(entry.href);
  };

  let status: string | null = null;
  if (failed) status = messages.search.error;
  else if (query.trim() && entries && results.length === 0) status = messages.search.noResults;

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label={messages.search.open}
        title={messages.search.open}
        className={`cursor-pointer ${buttonClassName || ''}`}
      >
        <MagnifyingGlassIcon className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} className="relative z-[70]" aria-label={messages.search.open}>
        <DialogBackdrop className="fixed inset-0 bg-black/30" />
        <div className="fixed inset-0 overflow-y-auto p-4 pt-20">
          <DialogPanel className="mx-auto max-w-xl overflow-hidden rounded-lg border border-neutral-200 bg-background shadow-xl">
            <Combobox value={null} onChange={goTo} immediate>
              <div className="flex items-center gap-3 px-4">
                <MagnifyingGlassIcon className="h-5 w-5 flex-shrink-0 text-neutral-500" aria-hidden="true" />
                <ComboboxInput
                  autoFocus
                  aria-label={messages.search.open}
                  placeholder={messages.search.placeholder}
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    // Without this, the first Escape only closes the option list.
                    if (event.key === 'Escape') setOpen(false);
                  }}
                  className="h-13 w-full bg-transparent text-base text-foreground placeholder:text-neutral-500 focus:outline-none"
                />
              </div>
              {results.length > 0 && (
                <ComboboxOptions static modal={false} className="max-h-[60vh] overflow-y-auto border-t border-neutral-200 py-2">
                  {results.map((entry) => {
                    const context = snippet(entry, query);
                    return (
                      <ComboboxOption
                        key={`${entry.kind}:${entry.href}:${entry.title}`}
                        value={entry}
                        className="cursor-pointer px-4 py-2 data-focus:bg-accent/10"
                      >
                        <p className="text-sm font-medium text-primary">{entry.title}</p>
                        <p className="text-xs text-neutral-500">
                          {[messages.search.kinds[entry.kind], entry.detail].filter(Boolean).join(' · ')}
                        </p>
                        {context && <p className="text-xs text-neutral-500">{context}</p>}
                      </ComboboxOption>
                    );
                  })}
                </ComboboxOptions>
              )}
            </Combobox>
            <p role="status" className={status ? 'border-t border-neutral-200 px-4 py-4 text-sm text-neutral-500' : 'sr-only'}>
              {status}
            </p>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
