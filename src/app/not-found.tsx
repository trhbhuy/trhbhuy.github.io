import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

const button = 'rounded-md border border-accent px-4 py-2 text-sm font-semibold transition-colors';

/** Shown for every address that does not exist (404.html in the static export). */
export default function NotFound() {
  return (
    <div className="page-veil mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
      <p className="text-sm font-semibold tracking-[0.3em] text-accent">404</p>
      <h1 className="mt-3 font-serif text-4xl font-bold text-primary">Page not found</h1>
      <p className="mt-4 max-w-md text-neutral-700">
        This address does not exist, or the page has moved. The links below lead back to the website.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={`${button} bg-accent text-on-accent hover:bg-accent-dark`}>Main page</Link>
        <Link href="/publications" className={`${button} text-accent hover:bg-accent hover:text-on-accent`}>Publications</Link>
      </div>
    </div>
  );
}
