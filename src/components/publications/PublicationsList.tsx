'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
    BookOpenIcon,
    ClipboardDocumentIcon
} from '@heroicons/react/24/outline';
import { Publication } from '@/types/publication';
import { PublicationPageConfig } from '@/types/page';
import { cn } from '@/lib/utils';
import { useMessages } from '@/lib/i18n/useMessages';
import FormattedBibTeXText from './FormattedBibTeXText';
import PublicationsOverview, { EMPTY_FILTERS, PublicationFilters, matchesFilters } from './PublicationsOverview';
import PublicationTypePlate from './PublicationTypePlate';
import PublicationVenue from './PublicationVenue';

interface PublicationsListProps {
    config: PublicationPageConfig;
    publications: Publication[];
    embedded?: boolean;
}

/**
 * Reports the ?q=... in the page address, set when a paper is opened from the site search.
 * It is a component of its own because useSearchParams must sit inside Suspense in a static export;
 * this way the list itself is still part of the exported HTML.
 */
function AddressQuery({ onChange }: { onChange: (query: string) => void }) {
    const query = useSearchParams().get('q') || '';

    useEffect(() => {
        onChange(query);
    }, [query, onChange]);

    return null;
}

export default function PublicationsList({ config, publications, embedded = false }: PublicationsListProps) {
    const messages = useMessages();
    const [filters, setFilters] = useState<PublicationFilters>(EMPTY_FILTERS);
    const addressCleared = useRef(false);

    const applyAddress = useCallback((query: string) => {
        if (addressCleared.current) {
            addressCleared.current = false;
            return;
        }
        setFilters({ ...EMPTY_FILTERS, query });
    }, []);

    // Once the reader changes a filter, the address no longer describes the list, so its query is dropped.
    const changeFilters = (next: PublicationFilters) => {
        if (new URLSearchParams(window.location.search).get('q')) {
            addressCleared.current = true;
            window.history.replaceState(null, '', window.location.pathname);
        }
        setFilters(next);
    };
    const [expandedBibtexId, setExpandedBibtexId] = useState<string | null>(null);

    const filteredPublications = useMemo(
        () => publications.filter(pub => matchesFilters(pub, filters)),
        [publications, filters]
    );

    // One group per year, newest first. The list arrives sorted (see parseBibTeX), so each group
    // already has its journal papers before its conference papers.
    const yearGroups = useMemo(() => {
        const byYear = new Map<number, Publication[]>();
        for (const pub of filteredPublications) {
            const group = byYear.get(pub.year);
            if (group) {
                group.push(pub);
            } else {
                byYear.set(pub.year, [pub]);
            }
        }
        return Array.from(byYear.entries()).sort((a, b) => b[0] - a[0]);
    }, [filteredPublications]);

    const typeLabel = (pub: Publication) => messages.publications.typeLabels[pub.type] || pub.type;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
        >
            <Suspense fallback={null}>
                <AddressQuery onChange={applyAddress} />
            </Suspense>

            <PublicationsOverview
                title={config.title}
                description={config.description}
                embedded={embedded}
                publications={publications}
                shown={filteredPublications}
                filters={filters}
                onChange={changeFilters}
                topics={config.topics}
                scholarUrl={config.scholarUrl}
            />

            {/* Publications, grouped by year */}
            <div className="space-y-10">
                {filteredPublications.length === 0 ? (
                    <div className="text-center py-12 text-neutral-500">
                        {messages.publications.noResults}
                    </div>
                ) : (
                    yearGroups.map(([year, pubs]) => (
                        <section key={year} aria-labelledby={`publications-${year}`}>
                            <h2
                                id={`publications-${year}`}
                                className={`${embedded ? "text-xl" : "text-3xl"} font-serif text-primary mb-5 pb-2 border-b border-neutral-200`}
                            >
                                {year}
                            </h2>
                            <div className="space-y-6">
                                {pubs.map((pub, index) => (
                        <motion.div
                            key={pub.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.05 * Math.min(index, 8) }}
                            className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-800 hover:shadow-md transition-all duration-200"
                        >
                            <div className="flex flex-col md:flex-row gap-6">
                                {pub.preview && (
                                    <div className="w-full md:w-48 flex-shrink-0">
                                        <div className="aspect-video md:aspect-[4/3] relative rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                                            <Image
                                                src={`/papers/${pub.preview}`}
                                                alt={pub.title}
                                                fill
                                                className="object-cover"
                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                            />
                                        </div>
                                    </div>
                                )}
                                {!pub.preview && pub.cover && (
                                    // The venue is named in the text beside it, so the cover is decorative.
                                    <Image
                                        src={pub.cover}
                                        alt=""
                                        width={96}
                                        height={128}
                                        className="hidden md:block w-24 h-auto flex-shrink-0 self-start bg-white border border-neutral-200"
                                    />
                                )}
                                {!pub.preview && !pub.cover && (
                                    <PublicationTypePlate
                                        type={pub.type}
                                        label={typeLabel(pub)}
                                        className="hidden md:block w-24 h-auto flex-shrink-0 self-start"
                                    />
                                )}
                                <div className="flex-grow min-w-0">
                                    {/* On narrow screens the plate is hidden, so the type is shown as text. */}
                                    <p className="md:hidden mb-1 text-xs uppercase tracking-widest text-neutral-500">
                                        {typeLabel(pub)}
                                    </p>
                                    <h3 className={`${embedded ? "text-lg" : "text-xl"} font-semibold text-primary mb-2 leading-tight`}>
                                        <FormattedBibTeXText nodes={pub.titleNodes} fallback={pub.title} />
                                    </h3>
                                    <p className={`${embedded ? "text-sm" : "text-base"} text-neutral-600 dark:text-neutral-500 mb-2`}>
                                        {pub.authors.map((author, idx) => (
                                            <span key={idx}>
                                                <span className={`${author.isHighlighted ? 'font-semibold text-accent' : ''} ${author.isCoAuthor ? `underline underline-offset-4 ${author.isHighlighted ? 'decoration-accent' : 'decoration-neutral-400'}` : ''}`}>
                                                    {author.name}
                                                </span>
                                                {author.isCorresponding && (
                                                    <sup className={`ml-0 ${author.isHighlighted ? 'text-accent' : 'text-neutral-600 dark:text-neutral-500'}`}>†</sup>
                                                )}
                                                {idx < pub.authors.length - 1 && ', '}
                                            </span>
                                        ))}
                                    </p>
                                    <p className="text-sm font-medium text-neutral-800 dark:text-neutral-600 mb-3">
                                        <PublicationVenue publication={pub} />
                                    </p>

                                    <div className="flex flex-wrap gap-2 mt-auto">
                                        {pub.doi && (
                                            <a
                                                href={`https://doi.org/${pub.doi}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-600 hover:bg-accent hover:text-on-accent transition-colors"
                                            >
                                                DOI
                                            </a>
                                        )}
                                        {pub.pdfUrl && (
                                            <a
                                                href={pub.pdfUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-600 hover:bg-accent hover:text-on-accent transition-colors"
                                            >
                                                {messages.publications.freePdf}
                                            </a>
                                        )}
                                        {pub.code && (
                                            <a
                                                href={pub.code}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-600 hover:bg-accent hover:text-on-accent transition-colors"
                                            >
                                                {messages.publications.code}
                                            </a>
                                        )}
                                        {pub.bibtex && (
                                            <button
                                                onClick={() => setExpandedBibtexId(expandedBibtexId === pub.id ? null : pub.id)}
                                                className={cn(
                                                    "inline-flex items-center px-3 py-1 rounded-md text-xs font-medium transition-colors",
                                                    expandedBibtexId === pub.id
                                                        ? "bg-accent text-on-accent"
                                                        : "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-600 hover:bg-accent hover:text-on-accent"
                                                )}
                                            >
                                                <BookOpenIcon className="h-3 w-3 mr-1.5" />
                                                {messages.publications.bibtex}
                                            </button>
                                        )}
                                    </div>

                                    <AnimatePresence>
                                        {expandedBibtexId === pub.id && pub.bibtex ? (
                                            <motion.div
                                                key="bibtex"
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="overflow-hidden mt-4"
                                            >
                                                <div className="relative bg-neutral-50 dark:bg-neutral-800 rounded-lg p-4 border border-neutral-200 dark:border-neutral-700">
                                                    <pre className="text-xs text-neutral-600 dark:text-neutral-500 overflow-x-auto whitespace-pre-wrap font-mono">
                                                        {pub.bibtex}
                                                    </pre>
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(pub.bibtex || '');
                                                            // Optional: Show copied feedback
                                                        }}
                                                        className="absolute top-2 right-2 p-1.5 rounded-md bg-white dark:bg-neutral-800 text-neutral-500 hover:text-accent shadow-sm border border-neutral-200 dark:border-neutral-300 transition-colors"
                                                        title={messages.common.copyToClipboard}
                                                    >
                                                        <ClipboardDocumentIcon className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ) : null}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </motion.div>
                                ))}
                            </div>
                        </section>
                    ))
                )}
            </div>
        </motion.div>
    );
}
