'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Disclosure } from '@headlessui/react';
import { AcademicCapIcon, Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import LanguageToggle from '@/components/ui/LanguageToggle';
import SiteSearch from '@/components/layout/SiteSearch';
import type { NavigationItem, SiteConfig } from '@/lib/config';
import { useLocaleStore } from '@/lib/stores/localeStore';
import { useMessages } from '@/lib/i18n/useMessages';
import type { I18nRuntimeConfig } from '@/types/i18n';

interface NavigationProps {
  items: NavigationItem[];
  siteTitle: string;
  social: SiteConfig['social'];
  enableOnePageMode?: boolean;
  i18n: I18nRuntimeConfig;
  itemsByLocale?: Record<string, NavigationItem[]>;
  siteTitleByLocale?: Record<string, string>;
}

const LinkedInIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const focusRing = 'rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const barLink = cn('text-[17px] text-bar-text hover:text-accent transition-colors duration-150', focusRing);

export default function Navigation({
  items,
  siteTitle,
  social,
  enableOnePageMode,
  i18n,
  itemsByLocale,
  siteTitleByLocale,
}: NavigationProps) {
  const pathname = usePathname();
  const locale = useLocaleStore((state) => state.locale);
  const [scrolled, setScrolled] = useState(false);
  const messages = useMessages();
  const resolvedLocale = i18n.enabled ? locale : i18n.defaultLocale;

  const effectiveItems = useMemo(() => {
    return itemsByLocale?.[resolvedLocale] || itemsByLocale?.[i18n.defaultLocale] || items;
  }, [i18n.defaultLocale, items, itemsByLocale, resolvedLocale]);

  const effectiveSiteTitle = useMemo(() => {
    return siteTitleByLocale?.[resolvedLocale] || siteTitleByLocale?.[i18n.defaultLocale] || siteTitle;
  }, [i18n.defaultLocale, resolvedLocale, siteTitle, siteTitleByLocale]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getHref = (item: NavigationItem) =>
    enableOnePageMode && item.type === 'page'
      ? (item.href === '/' ? '/' : `/#${item.target}`)
      : item.href;

  const isCurrent = (item: NavigationItem) =>
    !enableOnePageMode && item.type === 'page' && (
      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
    );

  const leftItems = effectiveItems.filter((item) => item.align !== 'right');
  const rightItems = effectiveItems.filter((item) => item.align === 'right');

  const profileLinks = [
    { label: messages.publications.googleScholar, href: social.google_scholar, icon: AcademicCapIcon, size: 'h-[22px] w-[22px]' },
    { label: 'LinkedIn', href: social.linkedin, icon: LinkedInIcon, size: 'h-[18px] w-[18px]' },
  ].filter((link) => link.href);

  const renderBarItem = (item: NavigationItem) => {
    return (
      <Link
        key={item.target}
        href={getHref(item)}
        prefetch={true}
        aria-current={isCurrent(item) ? 'page' : undefined}
        className={barLink}
      >
        {item.title}
      </Link>
    );
  };

  const panelLink = 'block px-3 py-2 rounded-md text-base text-bar-text hover:bg-accent/10 hover:text-accent';

  return (
    <Disclosure as="nav" className="fixed top-0 left-0 right-0 z-50">
      {({ open }) => (
        <>
          <div className={cn('bg-bar transition-shadow duration-200', scrolled && 'shadow-sm')}>
            <div className="flex h-16 items-center justify-between px-4 sm:px-6">
              <div className="flex items-center gap-7">
                <Link
                  href="/"
                  className={cn('flex-shrink-0 text-[22px] font-bold tracking-tight text-accent', focusRing)}
                >
                  {effectiveSiteTitle}
                </Link>
                <div className="hidden md:flex items-center gap-5">
                  {leftItems.map(renderBarItem)}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-4">
                  {rightItems.map(renderBarItem)}
                  {profileLinks.map(({ label, href, icon: Icon, size }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className={barLink}
                    >
                      <Icon className={size} />
                    </a>
                  ))}
                </div>
                <LanguageToggle i18n={i18n} />
                <ThemeToggle className={barLink} />
                <SiteSearch buttonClassName={barLink} />
                <Disclosure.Button className={cn('md:hidden', barLink)}>
                  <span className="sr-only">{messages.navigation.openMainMenu}</span>
                  {open ? (
                    <XMarkIcon className="block h-6 w-6" aria-hidden="true" />
                  ) : (
                    <Bars3Icon className="block h-6 w-6" aria-hidden="true" />
                  )}
                </Disclosure.Button>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {open && (
              <Disclosure.Panel static>
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="md:hidden max-h-[calc(100vh-4rem)] overflow-y-auto bg-bar border-b border-neutral-200 shadow-lg"
                >
                  <div className="px-2 pt-1 pb-3 space-y-0.5">
                    {[...leftItems, ...rightItems].map((item) => (
                      <Disclosure.Button
                        key={item.target}
                        as={Link}
                        href={getHref(item)}
                        aria-current={isCurrent(item) ? 'page' : undefined}
                        className={cn(panelLink, isCurrent(item) && 'bg-accent/10 text-accent')}
                      >
                        {item.title}
                      </Disclosure.Button>
                    ))}
                    {profileLinks.map(({ label, href, icon: Icon, size }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(panelLink, 'flex items-center gap-2')}
                      >
                        <Icon className={size} />
                        {label}
                      </a>
                    ))}
                  </div>
                </motion.div>
              </Disclosure.Panel>
            )}
          </AnimatePresence>
        </>
      )}
    </Disclosure>
  );
}
