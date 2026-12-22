import Image from 'next/image';

/** Areas with a drawing: public/research-areas/<id>-light.svg and <id>-dark.svg. Drawn for this site. */
const drawings = new Set(['forecasting', 'scheduling', 'flexibility', 'grid']);

export default function ResearchAreaArt({ id, className = '' }: { id: string; className?: string }) {
    if (!drawings.has(id)) return null;

    // The block's title and text say what the drawing shows, so the alt text is empty.
    return (
        <>
            <Image src={`/research-areas/${id}-light.svg`} alt="" width={280} height={140} className={`block dark:hidden ${className}`} />
            <Image src={`/research-areas/${id}-dark.svg`} alt="" width={280} height={140} className={`hidden dark:block ${className}`} />
        </>
    );
}
