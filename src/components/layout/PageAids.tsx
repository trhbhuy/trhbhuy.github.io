'use client';

import { useEffect, useState } from 'react';
import { ChevronUpIcon } from '@heroicons/react/24/outline';
import { useMessages } from '@/lib/i18n/useMessages';
import { cn } from '@/lib/utils';

/** First stop of the Tab key: jumps over the menu to the content. Out of sight until it has the focus. */
export function SkipLink() {
  const messages = useMessages();
  return (
    <a
      href="#main"
      className="fixed left-4 top-3 z-[60] -translate-y-20 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent shadow-lg transition-transform duration-150 focus:translate-y-0"
    >
      {messages.navigation.skipToContent}
    </a>
  );
}

/** Round button in the lower right corner. It appears once the reader is well down the page. */
export function BackToTop() {
  const messages = useMessages();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > 700);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <button
      type="button"
      aria-label={messages.navigation.backToTop}
      title={messages.navigation.backToTop}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      onClick={() => window.scrollTo({ top: 0 })}
      className={cn(
        'fixed bottom-5 right-5 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-bar text-accent shadow-md transition-all duration-200 hover:border-accent hover:bg-accent hover:text-on-accent',
        shown ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      )}
    >
      <ChevronUpIcon className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}
