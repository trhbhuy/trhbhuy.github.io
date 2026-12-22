import { Fragment } from 'react';
import { Publication } from '@/types/publication';

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

/** "8181--8195" -> "pp. 8181–8195", "113797" -> "p. 113797", "e70021" stays as it is. */
function formatPages(pages?: string): string | undefined {
    if (!pages) return undefined;
    if (/^\d+$/.test(pages)) return `p. ${pages}`;
    if (/^\d+\s*[-–]+\s*\d+$/.test(pages)) return `pp. ${pages.replace(/\s*[-–]+\s*/, '–')}`;
    return pages;
}

/**
 * Where and when a paper appeared, in the order used in the CV:
 * "Journal, vol. 62, no. 5, pp. 8181–8195, September 2026" or
 * "Conference, City, Country, pp. 1–5, July 2026".
 */
export default function PublicationVenue({ publication: pub }: { publication: Publication }) {
    const month = MONTHS[Number(pub.month) - 1];
    const details = [
        pub.type === 'book-chapter' && pub.publisher,
        pub.location,
        pub.volume && `vol. ${pub.volume}`,
        pub.issue && `no. ${pub.issue}`,
        formatPages(pub.pages),
        month ? `${month} ${pub.year}` : String(pub.year),
    ].filter(Boolean);

    return (
        <>
            <em>{pub.journal || pub.conference}</em>
            {/* Each item stays on one line, so "pp. 183–188" is never split. */}
            {details.map((detail, index) => (
                <Fragment key={index}>, <span className="whitespace-nowrap">{detail}</span></Fragment>
            ))}
            {pub.addendum && <span className="block">{pub.addendum}</span>}
        </>
    );
}
