import { DocumentIcon } from '@heroicons/react/24/solid';
import type { ReactNode } from 'react';
import { useMessages } from '@/lib/i18n/useMessages';
import { cn } from '@/lib/utils';
import type { Publication } from '@/types/publication';

/** Look of a text link under a paper. */
export const paperLink = 'text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent';

/** The links under a paper: free PDF, publisher page and code. `children` come after them. */
export default function PaperLinks({ pub, className, children }: { pub: Publication; className?: string; children?: ReactNode }) {
    const messages = useMessages();
    if (!pub.pdfUrl && !pub.doi && !pub.code && !children) return null;

    return (
        <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-2 text-sm', className)}>
            {pub.pdfUrl && (
                <a
                    href={pub.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={messages.publications.freePdf}
                    className="inline-flex items-center gap-1.5 rounded-md border border-accent px-2.5 py-1 font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent"
                >
                    <DocumentIcon className="h-4 w-4" aria-hidden="true" />
                    {messages.publications.pdf}
                </a>
            )}
            {pub.doi && (
                <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" className={paperLink}>
                    {messages.publications.publisherPage}
                </a>
            )}
            {pub.code && (
                <a href={pub.code} target="_blank" rel="noopener noreferrer" className={paperLink}>
                    {messages.publications.code}
                </a>
            )}
            {children}
        </div>
    );
}
