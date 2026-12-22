'use client';

import { motion } from 'framer-motion';
import type { ExperienceItem } from '@/types/page';
import { useMessages } from '@/lib/i18n/useMessages';
import { TimelineCircle, TimelineDate, TimelineLine, TimelineLogo, useTimeline } from '@/components/home/Timeline';

interface ExperienceProps {
    items: ExperienceItem[];
    title?: string;
    /** Anchor for links such as /#experience. */
    id?: string;
}

/**
 * Jobs on a timeline, newest first: academic ones left of the line, industry ones right of it.
 * On a phone the line is at the left, and each entry says which kind it is.
 * A filled circle is a job that is still going on.
 */
export default function Experience({ items, title, id }: ExperienceProps) {
    const messages = useMessages();
    const { listRef, line, isPointed: pointedAt, leave, entryProps } = useTimeline(items.length);
    const sides = { academic: messages.home.academic, industry: messages.home.industry };

    return (
        <motion.section
            id={id}
            className="scroll-mt-24"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
        >
            <h2 className="text-2xl font-serif font-bold text-primary mb-5">{title || messages.home.experience}</h2>

            <div aria-hidden="true" className="mb-6 hidden grid-cols-2 gap-14 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 sm:grid">
                <p className="border-b border-neutral-300 pb-2 text-right">{sides.academic}</p>
                <p className="border-b border-neutral-300 pb-2">{sides.industry}</p>
            </div>

            <div className="relative" onMouseLeave={leave}>
                <TimelineLine {...line} className="left-[9px] top-5 sm:left-1/2" />

                <ol ref={listRef} className="relative">
                    {items.map((item, index) => {
                        const isPointed = pointedAt(index);
                        const isAcademic = item.side === 'academic';
                        const logoClass = `h-10 w-[5.5rem] object-contain object-left ${isAcademic ? 'sm:ml-auto sm:object-right' : ''}`;

                        return (
                            <li
                                key={`${item.organization}-${item.period}`}
                                {...entryProps(index)}
                                className="relative pb-9 pl-9 last:pb-0 sm:grid sm:grid-cols-2 sm:gap-14 sm:pl-0"
                            >
                                {/* The circle, level with the middle of the logo, and its short link to it. */}
                                <span
                                    aria-hidden="true"
                                    className={`absolute left-[9px] top-5 h-0.5 w-[21px] origin-left -translate-y-1/2 bg-accent transition-transform duration-300 motion-reduce:transition-none sm:w-[22px] ${isAcademic ? 'sm:left-auto sm:right-1/2 sm:origin-right' : 'sm:left-1/2'} ${isPointed ? 'scale-x-100' : 'scale-x-0'}`}
                                />
                                <TimelineCircle filled={item.current === true} pointed={isPointed} className="left-[9px] top-5 sm:left-1/2" />

                                <div className={`min-w-0 ${isAcademic ? 'sm:text-right' : 'sm:col-start-2'}`}>
                                    <div className="mb-2.5">
                                        <TimelineLogo src={item.logo} dark={item.logo_dark} width={176} height={80} className={logoClass} />
                                    </div>
                                    <TimelineDate period={item.period} flag={item.flag} place={item.place} className={isAcademic ? 'sm:justify-end' : ''} />
                                    <h3 className={`text-lg font-semibold leading-snug transition-colors duration-300 ${isPointed ? 'text-accent' : 'text-primary'}`}>{item.role}</h3>
                                    <p className="text-sm font-medium text-neutral-700">{item.organization}</p>
                                    {item.unit && <p className="mt-0.5 text-sm text-neutral-600">{item.unit}</p>}
                                    <p className="mt-1 text-xs text-neutral-600 sm:sr-only">{sides[item.side]}</p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </motion.section>
    );
}
