'use client';

import { motion } from 'framer-motion';
import { useMessages } from '@/lib/i18n/useMessages';

export interface NewsItem {
    date: string;
    content: string;
    /** Key of a paper in publications.bib; its title follows the text as a link. */
    paper?: string;
    paperTitle?: string;
    paperUrl?: string;
}

interface NewsProps {
    items: NewsItem[];
    title?: string;
    /** Anchor for links such as /#news. */
    id?: string;
}

export default function News({ items, title, id }: NewsProps) {
    const messages = useMessages();
    const resolvedTitle = title || messages.home.news;

    return (
        <motion.section
            id={id}
            className="scroll-mt-24"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
        >
            <h2 className="text-2xl font-serif font-bold text-primary mb-4">{resolvedTitle}</h2>
            <div className="space-y-3">
                {items.map((item, index) => (
                    <div key={index} className="flex items-start space-x-3">
                        <span className="text-xs text-neutral-600 mt-1 w-16 flex-shrink-0">{item.date}</span>
                        <p className="text-sm text-neutral-700">
                            {item.content}
                            {item.paperTitle && ' '}
                            {item.paperTitle && item.paperUrl ? (
                                <a
                                    href={item.paperUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent"
                                >
                                    {item.paperTitle}
                                </a>
                            ) : item.paperTitle}
                            {item.paperTitle && '.'}
                        </p>
                    </div>
                ))}
            </div>
        </motion.section>
    );
}
