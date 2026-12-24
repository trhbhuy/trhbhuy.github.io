'use client';

import { motion } from 'framer-motion';
import type { EducationItem } from '@/types/page';
import { useMessages } from '@/lib/i18n/useMessages';
import { TimelineCircle, TimelineDate, TimelineLine, TimelineLogo, useTimeline } from '@/components/home/Timeline';

interface EducationProps {
    items: EducationItem[];
    title?: string;
    /** Anchor for links such as /#education. */
    id?: string;
}

/**
 * Degrees on a timeline, newest first, each with the logo of its university beside the text.
 * (With the logo above the text, the section is not shorter on a phone: 837 px against 817 px.)
 * As in Experience, a filled circle is a degree still going on; a finished one has an open circle.
 */
export default function Education({ items, title, id }: EducationProps) {
    const messages = useMessages();
    const { listRef, line, isPointed: pointedAt, leave, entryProps } = useTimeline(items.length);

    return (
        <motion.section
            id={id}
            className="scroll-mt-24"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
        >
            <h2 className="text-2xl font-serif font-bold text-primary mb-5">{title || messages.home.education}</h2>
            <div className="relative" onMouseLeave={leave}>
                <TimelineLine {...line} className="left-[9px] top-7 sm:top-9" />

                <ol ref={listRef} className="relative">
                    {items.map((item, index) => {
                        const isPointed = pointedAt(index);

                        return (
                            <li
                                key={`${item.school}-${item.period}`}
                                {...entryProps(index)}
                                className="relative flex items-start gap-3 pb-9 pl-8 last:pb-0 sm:gap-5 sm:pl-11"
                            >
                                {/* The circle, level with the middle of the logo, and its short link to it. */}
                                <span
                                    aria-hidden="true"
                                    className={`absolute left-[9px] top-7 h-0.5 w-[23px] origin-left -translate-y-1/2 bg-accent transition-transform duration-300 motion-reduce:transition-none sm:top-9 sm:w-[35px] ${isPointed ? 'scale-x-100' : 'scale-x-0'}`}
                                />
                                <TimelineCircle filled={item.current === true} pointed={isPointed} className="left-[9px] top-7 sm:top-9" />

                                {item.logo && (
                                    <span
                                        className={`flex h-14 w-14 flex-shrink-0 items-center justify-center transition-transform duration-300 motion-reduce:transition-none sm:h-[4.5rem] sm:w-[4.5rem] sm:p-1 ${isPointed ? 'scale-105' : ''}`}
                                    >
                                        <span className={`flex h-full w-full items-center justify-center ${item.logo_plate ? 'dark:rounded-full dark:bg-white/95 dark:p-1.5' : ''}`}>
                                            <TimelineLogo src={item.logo} dark={item.logo_dark} width={96} height={96} className="h-full w-full object-contain" />
                                        </span>
                                    </span>
                                )}

                                <div className="min-w-0">
                                    {/* A 360 px phone has room for date and place on one row; a narrower one gives every place its own row. */}
                                    <TimelineDate period={item.period} flag={item.flag} place={item.place} placeClassName="max-[350px]:basis-full" />
                                    <h3 className={`text-lg font-semibold leading-snug transition-colors duration-300 ${isPointed ? 'text-accent' : 'text-primary'}`}>{item.degree}</h3>
                                    <p className="text-sm font-medium text-neutral-700">{item.school}</p>
                                    {item.thesis && (
                                        <p className="mt-2 text-sm text-neutral-600">
                                            {messages.home.thesis}: <em>{item.thesis}</em>
                                        </p>
                                    )}
                                    {item.supervisor && (
                                        <p className="mt-0.5 text-sm text-neutral-600">
                                            {messages.home.supervisor}: {item.supervisor}
                                        </p>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </motion.section>
    );
}
