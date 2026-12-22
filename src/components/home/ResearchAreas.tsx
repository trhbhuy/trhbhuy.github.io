'use client';

import { motion } from 'framer-motion';
import type { ResearchAreaItem } from '@/types/page';
import { useMessages } from '@/lib/i18n/useMessages';
import ResearchAreaArt from './ResearchAreaArt';

interface ResearchAreasProps {
    areas: ResearchAreaItem[];
    title?: string;
    /** Anchor for links such as /#research. */
    id?: string;
}

/** One block per research area: a small drawing and a short text. */
export default function ResearchAreas({ areas, title, id }: ResearchAreasProps) {
    const messages = useMessages();

    return (
        <motion.section
            id={id}
            className="scroll-mt-24"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
        >
            <h2 className="text-2xl font-serif font-bold text-primary mb-4">{title || messages.home.researchAreas}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                {areas.map((area) => (
                    <article
                        key={area.id}
                        className="bg-neutral-50 dark:bg-neutral-800 p-5 rounded-lg shadow-sm border border-neutral-200 dark:border-[rgba(148,163,184,0.24)] hover:shadow-lg transition-shadow duration-200"
                    >
                        <ResearchAreaArt id={area.id} className="mx-auto mb-4 h-auto w-full max-w-[19rem]" />
                        <h3 className="mb-2 text-lg font-semibold leading-tight text-primary">{area.title}</h3>
                        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-500">{area.text}</p>
                    </article>
                ))}
            </div>
        </motion.section>
    );
}
