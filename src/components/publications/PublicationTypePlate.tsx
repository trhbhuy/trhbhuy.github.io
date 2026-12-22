import { PublicationType } from '@/types/publication';

// Word shown on the plate. Types not listed here show their label in capitals.
const PLATE_WORDS: Partial<Record<PublicationType, string>> = {
    journal: 'JOURNAL',
    conference: 'CONFERENCE',
    'book-chapter': 'CHAPTER',
    book: 'BOOK',
    preprint: 'PREPRINT',
    thesis: 'THESIS',
};

interface PublicationTypePlateProps {
    type: PublicationType;
    /** Readable type name, used as the accessible name of the icon. */
    label: string;
    className?: string;
}

/**
 * Cover-shaped type icon for a publication: a hairline outline, two short rules and the type
 * in spaced capitals. Journal papers add a spine down the left edge, like a bound issue;
 * conference papers add a badge slot at the top, like a delegate badge. Other types get the
 * plain plate.
 */
export default function PublicationTypePlate({ type, label, className }: PublicationTypePlateProps) {
    const word = PLATE_WORDS[type] || label.toUpperCase();
    const long = word.length > 8;
    const letterSpacing = long ? 1.6 : 2.6;

    return (
        <svg viewBox="0 0 120 158" role="img" aria-label={label} fill="none" className={className}>
            <title>{label}</title>
            <rect x="0.5" y="0.5" width="119" height="157" className="stroke-neutral-300" />
            {type === 'journal' && (
                <path d="M11.5 0.5 V157.5 M15.5 0.5 V157.5" className="stroke-accent-dark" />
            )}
            {type === 'conference' && (
                <rect x="46" y="13" width="28" height="7" rx="3.5" className="stroke-accent-dark" />
            )}
            <path d="M26 52 H94 M26 108 H94" className="stroke-neutral-300" />
            <text
                // Letter spacing also trails the last letter, so shift by half of it to stay centred.
                x={60 + letterSpacing / 2}
                y="84"
                textAnchor="middle"
                fontSize={long ? 10.5 : 12}
                letterSpacing={letterSpacing}
                className="fill-neutral-700 font-serif"
            >
                {word}
            </text>
        </svg>
    );
}
