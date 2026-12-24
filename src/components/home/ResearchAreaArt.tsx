'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { resolveTheme, useThemeStore } from '@/lib/stores/themeStore';

/** Areas with a drawing: public/research-areas/<id>-light.svg and <id>-dark.svg. Drawn for this site. */
const drawings = new Set(['forecasting', 'scheduling', 'flexibility', 'grid']);

/** Parts of a drawing that move while the mouse is over its block; the movement is in globals.css (".ra-"). */
const MOVING: Array<[RegExp, string]> = [
    // Links between devices: the dashes run along the line.
    [/stroke-dasharray="3\.5 4\.5"/, 'ra-flow'],
    // Glow behind an orb or a point: it grows a little.
    [/fill="url\(#glow\)"/, 'ra-glow'],
    // Forecast with its band: drawn again from "now".
    [/fill="url\(#band\)"|stroke-dasharray="5 5"/, 'ra-wipe'],
    // Wave on the grid: it settles.
    [/stroke-width="2\.3"|opacity="0\.13"/, 'ra-wave'],
];

const loaded = new Map<string, string>();

/** A drawing as SVG text, with its moving parts marked and with ids that are unique on the page. */
async function loadDrawing(name: string): Promise<string> {
    const known = loaded.get(name);
    if (known) return known;
    const response = await fetch(`/research-areas/${name}.svg`);
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    const svg = (await response.text())
        .replace(/<(\w+)([^>]*?)(\/?)>/g, (tag: string, element: string, attributes: string, close: string) => {
            const mark = MOVING.find(([pattern]) => pattern.test(attributes));
            return mark ? `<${element}${attributes} class="${mark[1]}"${close}>` : tag;
        })
        .replace(/\bid="([^"]+)"/g, `id="${name}-$1"`)
        .replace(/url\(#([^)]+)\)/g, `url(#${name}-$1)`);
    loaded.set(name, svg);
    return svg;
}

export default function ResearchAreaArt({ id, className = '' }: { id: string; className?: string }) {
    const { theme } = useThemeStore();
    const [inline, setInline] = useState<{ name: string; svg: string } | null>(null);
    const known = drawings.has(id);

    // A drawing is a picture at first. On a device with a mouse, the one in use is then put into the
    // page itself, because only there can the style sheet move its parts.
    useEffect(() => {
        if (!known || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
        const name = `${id}-${resolveTheme(theme)}`;
        let current = true;
        loadDrawing(name)
            .then(svg => {
                if (current) setInline({ name, svg });
            })
            .catch(() => {
                // The picture stays.
            });
        return () => {
            current = false;
        };
    }, [id, known, theme]);

    if (!known) return null;

    // The block's title and text say what the drawing shows, so it has no text of its own.
    const drawing = (mode: 'light' | 'dark') => {
        const shown = mode === 'light' ? 'block dark:hidden' : 'hidden dark:block';
        return inline?.name === `${id}-${mode}` ? (
            <div
                key={mode}
                aria-hidden="true"
                className={`research-art ${shown} ${className}`}
                dangerouslySetInnerHTML={{ __html: inline.svg }}
            />
        ) : (
            <Image key={mode} src={`/research-areas/${id}-${mode}.svg`} alt="" width={280} height={140} className={`${shown} ${className}`} />
        );
    };

    return (
        <>
            {drawing('light')}
            {drawing('dark')}
        </>
    );
}
