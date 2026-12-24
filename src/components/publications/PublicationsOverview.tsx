'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/20/solid';
import { Publication, PublicationType } from '@/types/publication';
import { cn } from '@/lib/utils';
import { useMessages } from '@/lib/i18n/useMessages';

export interface PublicationFilters {
    query: string;
    year: number | null;
    type: PublicationType | null;
    topic: string | null;
    freePdfOnly: boolean;
}

export const EMPTY_FILTERS: PublicationFilters = {
    query: '',
    year: null,
    type: null,
    topic: null,
    freePdfOnly: false,
};

function hasTopic(pub: Publication, topic: string): boolean {
    const wanted = topic.toLowerCase();
    return (pub.keywords || []).some(keyword => keyword.toLowerCase() === wanted);
}

export function matchesFilters(pub: Publication, filters: PublicationFilters, ignoreYear = false): boolean {
    const query = filters.query.trim().toLowerCase();
    if (query) {
        const haystack = [pub.title, pub.journal, pub.conference, pub.location, pub.addendum, ...pub.authors.map(author => author.name)]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        if (!haystack.includes(query)) return false;
    }
    if (!ignoreYear && filters.year !== null && pub.year !== filters.year) return false;
    if (filters.type && pub.type !== filters.type) return false;
    if (filters.topic && !hasTopic(pub, filters.topic)) return false;
    if (filters.freePdfOnly && !pub.pdfUrl) return false;
    return true;
}

// Order of the type chips. Only types that occur in the data are shown.
const TYPE_ORDER: PublicationType[] = [
    'journal',
    'conference',
    'workshop',
    'book-chapter',
    'book',
    'preprint',
    'thesis',
    'technical-report',
    'patent',
];

// Above this many years the chart labels every fifth year instead of every year,
// and leaves the counts to the tooltip.
const MAX_YEARS_WITH_FULL_LABELS = 12;

interface PublicationsOverviewProps {
    title: string;
    description?: string;
    embedded?: boolean;
    /** Every publication of the page. */
    publications: Publication[];
    /** The publications that pass the current filters. */
    shown: Publication[];
    filters: PublicationFilters;
    onChange: (next: PublicationFilters) => void;
    /** Topic chips, in display order. Each one matches a keyword in the BibTeX file. */
    topics?: string[];
    scholarUrl?: string;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                // The text shrinks a little with the page, so that all topics stay on one line on a computer:
                // the six chips need about 162 px for their padding and gaps plus 73.7 px per px of text size.
                'flex-shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[13px] transition-colors duration-200 lg:text-[clamp(10px,calc((100cqw_-_170px)/74.5),13px)]',
                active
                    ? 'bg-primary text-background border-primary'
                    : 'border-neutral-300 bg-background/70 text-neutral-700 hover:border-accent-dark hover:text-accent-dark'
            )}
        >
            {children}
        </button>
    );
}

// Height of the menu bar at the top of every page, in px.
const MENU_HEIGHT = 64;

/** A filter as a drop-down list in the shape of a chip. The first choice means "no filter". */
function Pick({ label, value, options, onChange }: {
    label: string;
    value: string;
    options: Array<{ value: string; label: string }>;
    onChange: (value: string) => void;
}) {
    return (
        <span className="relative min-w-0 flex-1 sm:flex-none">
            <select
                aria-label={label}
                value={value}
                onChange={event => {
                    onChange(event.target.value);
                    // On a phone the bar hides again on the way down, unless something in it has the focus.
                    if (window.matchMedia('(max-width: 639px)').matches) event.target.blur();
                }}
                className={cn(
                    'h-8 w-full cursor-pointer appearance-none truncate rounded-full border pl-3 pr-7 text-[13px] transition-colors duration-200 sm:max-w-[13rem]',
                    value
                        ? 'border-primary bg-primary text-background'
                        : 'border-neutral-300 bg-background text-neutral-700 hover:border-accent-dark'
                )}
            >
                <option value="" className="bg-background text-foreground">{label}</option>
                {options.map(option => (
                    <option key={option.value} value={option.value} className="bg-background text-foreground">
                        {option.label}
                    </option>
                ))}
            </select>
            <ChevronDownIcon
                className={cn(
                    'pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2',
                    value ? 'text-background' : 'text-neutral-500'
                )}
                aria-hidden="true"
            />
        </span>
    );
}

interface FilterBarProps {
    /** The full search and filters; the bar takes over once they are out of sight. */
    anchor: React.RefObject<HTMLDivElement | null>;
    filters: PublicationFilters;
    onChange: (filters: PublicationFilters) => void;
    topics: string[];
    types: PublicationType[];
    years: number[];
    hasFreePdf: boolean;
    count: string;
    filtersActive: boolean;
}

/**
 * Slim copy of the search and filters, fixed under the menu while the list is read.
 * On a phone it shows on the way up only, so that it does not cover the list on the way down.
 */
function FilterBar({ anchor, filters, onChange, topics, types, years, hasFreePdf, count, filtersActive }: FilterBarProps) {
    const text = useMessages().publications;
    const bar = useRef<HTMLDivElement>(null);
    const [past, setPast] = useState(false);
    const [goingUp, setGoingUp] = useState(true);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        let lastY = window.scrollY;
        let frame = 0;
        const update = () => {
            frame = 0;
            const y = window.scrollY;
            if (Math.abs(y - lastY) > 6) {
                setGoingUp(y < lastY);
                lastY = y;
            }
            const box = anchor.current?.getBoundingClientRect();
            setPast(!!box && box.bottom < MENU_HEIGHT + (bar.current?.offsetHeight ?? 0));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, [anchor]);

    // After a change made here the first result can be far above, so the page moves to the top of the list.
    const change = (next: PublicationFilters) => {
        onChange(next);
        requestAnimationFrame(() => {
            const list = document.getElementById('publication-list');
            if (!list) return;
            const top = list.getBoundingClientRect().top + window.scrollY - MENU_HEIGHT - (bar.current?.offsetHeight ?? 0) - 16;
            window.scrollTo({ top, behavior: 'instant' });
        });
    };

    const shown = past || focused;

    return (
        <div
            ref={bar}
            role="group"
            aria-label={text.searchPlaceholder}
            inert={!shown}
            onFocus={() => setFocused(true)}
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
            }}
            className={cn(
                'fixed inset-x-0 top-16 z-40 border-b border-neutral-200 bg-bar shadow-sm transition-[translate,opacity] duration-200',
                shown ? 'opacity-100' : 'pointer-events-none -translate-y-full opacity-0',
                shown && !goingUp && !focused && 'max-sm:pointer-events-none max-sm:-translate-y-full max-sm:opacity-0'
            )}
        >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2 sm:flex-nowrap sm:px-6 lg:px-8">
                <div className="flex w-full items-center gap-2 sm:w-auto sm:max-w-xs sm:flex-1">
                    <input
                        type="search"
                        value={filters.query}
                        onChange={event => change({ ...filters, query: event.target.value })}
                        placeholder={text.searchPlaceholder}
                        aria-label={text.searchPlaceholder}
                        className="h-9 min-w-0 flex-1 rounded-full border border-neutral-200 bg-neutral-100 px-4 text-sm text-foreground placeholder:text-neutral-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    {filtersActive && (
                        <button
                            type="button"
                            onClick={() => change(EMPTY_FILTERS)}
                            aria-label={text.clearFilters}
                            title={text.clearFilters}
                            className="flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-300 text-neutral-700 sm:hidden"
                        >
                            <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                        </button>
                    )}
                </div>
                {topics.length > 0 && (
                    <Pick
                        label={text.allTopics}
                        value={filters.topic || ''}
                        options={topics.map(topic => ({ value: topic, label: topic }))}
                        onChange={value => change({ ...filters, topic: value || null })}
                    />
                )}
                <Pick
                    label={text.allTypes}
                    value={filters.type || ''}
                    options={types.map(type => ({ value: type, label: text.typeLabels[type] || type }))}
                    onChange={value => change({ ...filters, type: (value || null) as PublicationType | null })}
                />
                <Pick
                    label={text.allYears}
                    value={filters.year === null ? '' : String(filters.year)}
                    options={years.map(year => ({ value: String(year), label: String(year) }))}
                    onChange={value => change({ ...filters, year: value ? Number(value) : null })}
                />
                {hasFreePdf && (
                    <span className="hidden md:block">
                        <Chip active={filters.freePdfOnly} onClick={() => change({ ...filters, freePdfOnly: !filters.freePdfOnly })}>
                            {text.freePdf}
                        </Chip>
                    </span>
                )}
                <p className="ml-auto hidden whitespace-nowrap text-sm text-neutral-600 dark:text-neutral-500 lg:block">{count}</p>
                {filtersActive && (
                    <button
                        type="button"
                        onClick={() => change(EMPTY_FILTERS)}
                        className="hidden cursor-pointer whitespace-nowrap text-sm text-primary underline decoration-neutral-400 underline-offset-4 hover:text-accent-dark sm:block"
                    >
                        {text.clearFilters}
                    </button>
                )}
            </div>
        </div>
    );
}

export default function PublicationsOverview({
    title,
    description,
    embedded = false,
    publications,
    shown,
    filters,
    onChange,
    topics,
    scholarUrl,
}: PublicationsOverviewProps) {
    const messages = useMessages();
    const text = messages.publications;
    const unit = (count: number) => (count === 1 ? text.paper : text.papers);

    // One slot per year from the first to the last publication, including empty years.
    const years = useMemo(() => {
        if (publications.length === 0) return [];
        const all = publications.map(pub => pub.year);
        const first = Math.min(...all);
        const last = Math.max(...all);
        const exceptYear = publications.filter(pub => matchesFilters(pub, filters, true));
        return Array.from({ length: last - first + 1 }, (_, i) => {
            const year = first + i;
            return {
                year,
                total: publications.filter(pub => pub.year === year).length,
                count: exceptYear.filter(pub => pub.year === year).length,
            };
        });
    }, [publications, filters]);

    const maxTotal = Math.max(1, ...years.map(slot => slot.total));
    const fullLabels = years.length <= MAX_YEARS_WITH_FULL_LABELS;
    const lastYear = years.length > 0 ? years[years.length - 1].year : null;

    const topicChips = useMemo(
        () => (topics || []).filter(topic => publications.some(pub => hasTopic(pub, topic))),
        [topics, publications]
    );
    const typeChips = useMemo(
        () => TYPE_ORDER.filter(type => publications.some(pub => pub.type === type)),
        [publications]
    );
    const hasFreePdf = publications.some(pub => pub.pdfUrl);

    const filtersActive =
        filters.query.trim() !== '' ||
        filters.year !== null ||
        filters.type !== null ||
        filters.topic !== null ||
        filters.freePdfOnly;

    const countText = filtersActive
        ? `${shown.length} ${text.of} ${publications.length} ${unit(publications.length)}`
        : `${publications.length} ${unit(publications.length)}`;
    const filtersRef = useRef<HTMLDivElement>(null);

    const downloadBibtex = () => {
        const entries = shown.map(pub => pub.bibtex).filter(Boolean).join('\n\n') + '\n';
        const url = URL.createObjectURL(new Blob([entries], { type: 'application/x-bibtex;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'publications.bib';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const linkClass =
        'underline underline-offset-4 decoration-neutral-400 text-primary hover:text-accent-dark hover:decoration-accent-dark transition-colors';

    return (
        <div className="mb-8 @container">
            <h1 className={`${embedded ? 'text-2xl' : 'text-4xl'} font-serif font-bold text-primary mb-2`}>{title}</h1>
            {description && (
                <p className={`${embedded ? 'text-base' : 'text-lg'} text-neutral-600 dark:text-neutral-500`}>
                    {description}
                </p>
            )}

            {/* Publications per year. Click a bar to filter by that year. */}
            {years.length > 0 && (
                <div className="mt-6" role="group" aria-label={text.perYear}>
                    <div className="flex items-stretch gap-1 h-28 border-b border-neutral-300">
                        {years.map(({ year, total, count }, index) => {
                            const selected = filters.year === year;
                            // Keep the first and last tooltips inside the chart so they never widen the page.
                            const tooltipAnchor =
                                index === 0
                                    ? 'left-0'
                                    : index === years.length - 1
                                        ? 'right-0'
                                        : 'left-1/2 -translate-x-1/2';
                            const dimmed = filters.year !== null && !selected;
                            return (
                                <button
                                    key={year}
                                    type="button"
                                    disabled={total === 0}
                                    aria-pressed={selected}
                                    aria-label={`${year}: ${count} ${unit(count)}`}
                                    onClick={() => onChange({ ...filters, year: selected ? null : year })}
                                    className="group relative flex-1 min-w-0 flex flex-col justify-end items-stretch rounded-t focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-dark disabled:cursor-default"
                                >
                                    {total > 0 && (
                                        <span
                                            className={cn(
                                                'pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded bg-primary px-2 py-1 text-xs text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
                                                tooltipAnchor
                                            )}
                                        >
                                            {year} · {count} {unit(count)}
                                        </span>
                                    )}
                                    {fullLabels && count > 0 && (
                                        <span className="mb-1 text-center text-xs tabular-nums text-neutral-600 dark:text-neutral-500">
                                            {count}
                                        </span>
                                    )}
                                    <span
                                        className={cn(
                                            'block w-full rounded-t bg-accent-light dark:bg-accent-dark transition-all duration-300 group-hover:bg-accent',
                                            dimmed && 'opacity-30'
                                        )}
                                        style={{
                                            height: `calc((100% - 1.25rem) * ${count / maxTotal})`,
                                            minHeight: count > 0 ? '3px' : '0px',
                                        }}
                                    />
                                </button>
                            );
                        })}
                    </div>
                    <div className="flex gap-1 mt-1" aria-hidden="true">
                        {years.map(({ year }) => (
                            <span
                                key={year}
                                className="flex-1 min-w-0 text-center text-xs tabular-nums text-neutral-600 dark:text-neutral-500"
                            >
                                {fullLabels || year % 5 === 0 || year === lastYear ? year : ''}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div ref={filtersRef}>
            <input
                type="search"
                value={filters.query}
                onChange={event => onChange({ ...filters, query: event.target.value })}
                placeholder={text.searchPlaceholder}
                aria-label={text.searchPlaceholder}
                className="mt-4 w-full rounded-lg border border-neutral-200 bg-neutral-100 px-4 py-3 text-base text-foreground placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all duration-200"
            />

            {topicChips.length > 0 && (
                // One line on a computer. A tablet wraps. A phone has one line that scrolls sideways,
                // out to the edges of the screen, so that a keyword cut off at the edge shows there is more.
                <div className="no-scrollbar -mx-4 mt-4 flex flex-nowrap gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:flex-nowrap">
                    {topicChips.map(topic => (
                        <Chip
                            key={topic}
                            active={filters.topic === topic}
                            onClick={() => onChange({ ...filters, topic: filters.topic === topic ? null : topic })}
                        >
                            {topic}
                        </Chip>
                    ))}
                </div>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
                {typeChips.map(type => (
                    <Chip
                        key={type}
                        active={filters.type === type}
                        onClick={() => onChange({ ...filters, type: filters.type === type ? null : type })}
                    >
                        {text.typeLabels[type] || type}
                    </Chip>
                ))}
                {hasFreePdf && (
                    <span className="sm:ml-4">
                        <Chip
                            active={filters.freePdfOnly}
                            onClick={() => onChange({ ...filters, freePdfOnly: !filters.freePdfOnly })}
                        >
                            {text.freePdf}
                        </Chip>
                    </span>
                )}
            </div>
            </div>

            {!embedded && (
                <FilterBar
                    anchor={filtersRef}
                    filters={filters}
                    onChange={onChange}
                    topics={topicChips}
                    types={typeChips}
                    years={years.filter(slot => slot.total > 0).map(slot => slot.year).reverse()}
                    hasFreePdf={hasFreePdf}
                    count={countText}
                    filtersActive={filtersActive}
                />
            )}

            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-neutral-200 pb-4 text-base">
                <p className="text-neutral-600 dark:text-neutral-500" aria-live="polite">
                    {countText}
                    {filtersActive && (
                        <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className={cn(linkClass, 'ml-4')}>
                            {text.clearFilters}
                        </button>
                    )}
                </p>
                <p className="flex flex-wrap gap-x-6 gap-y-2">
                    <button type="button" onClick={downloadBibtex} className={linkClass}>
                        {text.downloadBibtex}
                    </button>
                    {scholarUrl && (
                        <a href={scholarUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            {text.googleScholar}
                        </a>
                    )}
                </p>
            </div>
        </div>
    );
}
