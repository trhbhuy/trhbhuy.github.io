'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion';
import Image from 'next/image';

/** How far down the window an entry must be before the line reaches it while scrolling. */
const READING_LINE = 0.6;

/**
 * The moving part of a timeline: the line fills while scrolling, and runs to the entry under the pointer.
 * Every entry is a child of the list in `listRef`, with its circle at the same height in each.
 */
export function useTimeline(count: number) {
    const reducedMotion = useReducedMotion();
    const listRef = useRef<HTMLOListElement>(null);
    const tapped = useRef(false);
    const [pointed, setPointed] = useState<number | null>(null);
    /** Position of each circle on the line, from 0 (first) to 1 (last). */
    const [stops, setStops] = useState<number[]>([]);
    /** Pixels from the first circle to the last one. */
    const [length, setLength] = useState(0);
    const [scrolled, setScrolled] = useState(0);

    useEffect(() => {
        const list = listRef.current;
        if (!list) return;

        let total = 0;
        const follow = () => {
            const start = list.getBoundingClientRect().top;
            // On a tall screen the page can end early: then the line is full at the end of the page.
            const roomLeft = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
            const readingLine = Math.max(window.innerHeight * READING_LINE, start + total - roomLeft);
            const progress = total ? (readingLine - start) / total : 0;
            setScrolled(Math.min(1, Math.max(0, progress)));
        };
        const onScroll = () => {
            // After a tap there is no pointer that can leave the entry: let scrolling take over again.
            if (tapped.current) setPointed(null);
            follow();
        };
        const measure = () => {
            const tops = (Array.from(list.children) as HTMLElement[]).map((entry) => entry.offsetTop);
            total = tops[tops.length - 1] || 0;
            setLength(total);
            setStops(tops.map((top) => (total ? top / total : 0)));
            follow();
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', measure);
        };
    }, [count]);

    const target = pointed !== null ? stops[pointed] ?? 0 : scrolled;
    const fill = useSpring(0, { stiffness: 120, damping: 24, mass: 0.6 });
    const tip = useTransform(fill, (value) => `${value * 100}%`);

    useEffect(() => {
        if (reducedMotion) fill.jump(target);
        else fill.set(target);
    }, [fill, reducedMotion, target]);

    return {
        listRef,
        line: { length, fill, tip, glow: pointed !== null || scrolled < 1 },
        isPointed: (index: number) => pointed === index,
        leave: () => setPointed(null),
        entryProps: (index: number) => ({
            onMouseEnter: () => setPointed(index),
            onPointerDown: (event: React.PointerEvent) => { tapped.current = event.pointerType !== 'mouse'; },
            onClick: () => setPointed(index),
        }),
    };
}

interface TimelineLineProps {
    length: number;
    fill: MotionValue<number>;
    tip: MotionValue<string>;
    glow: boolean;
    /** Where the first circle is. */
    className: string;
}

/** The line from the first circle to the last one, with a soft glow at the end of its filled part. */
export function TimelineLine({ length, fill, tip, glow, className }: TimelineLineProps) {
    return (
        <div aria-hidden="true" style={{ height: length }} className={`absolute w-0.5 -translate-x-1/2 rounded-full bg-accent/25 ${className}`}>
            <motion.div style={{ scaleY: fill }} className="h-full w-full origin-top rounded-full bg-accent" />
            <motion.div style={{ top: tip }} className="absolute left-1/2 h-0 w-0">
                <span className={`absolute h-[1.375rem] w-[1.375rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 transition-opacity duration-500 ${glow ? 'opacity-100' : 'opacity-0'}`} />
            </motion.div>
        </div>
    );
}

/** A filled circle is something still going on; an open one is finished. The same in every timeline. */
export function TimelineCircle({ filled, pointed, className }: { filled: boolean; pointed: boolean; className: string }) {
    return (
        <span
            aria-hidden="true"
            className={`absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent transition duration-300 motion-reduce:transition-none ${filled ? 'bg-accent' : 'bg-neutral-50'} ${pointed ? 'scale-125' : ''} ${className}`}
        />
    );
}

/**
 * "Mar 2022 – Feb 2025", then the flag and the place, on one row.
 * `placeClassName` can give the place a row of its own where the column is too narrow for some entries,
 * so that all entries of a section look the same.
 */
export function TimelineDate({ period, flag, place, className = '', placeClassName = '' }: { period: string; flag?: string; place: string; className?: string; placeClassName?: string }) {
    return (
        <p className={`mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-600 ${className}`}>
            <span className="font-semibold text-accent">{period}</span>
            <span className={`inline-flex items-center gap-1.5 ${placeClassName}`}>
                {flag && <Image src={flag} alt="" width={20} height={15} className="h-[0.8125rem] w-auto rounded-[2px] ring-1 ring-black/15" />}
                {place}
            </span>
        </p>
    );
}

/** A logo as it is, without a box around it. `dark` is its version for dark mode, if it needs one. */
export function TimelineLogo({ src, dark, width, height, className }: { src: string; dark?: string; width: number; height: number; className: string }) {
    return (
        <>
            <Image src={src} alt="" width={width} height={height} className={`${className} ${dark ? 'block dark:hidden' : 'block'}`} />
            {dark && <Image src={dark} alt="" width={width} height={height} className={`${className} hidden dark:block`} />}
        </>
    );
}
