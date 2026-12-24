'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Disclosure } from '@headlessui/react';
import { AcademicCapIcon, Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { LinkedInIcon } from '@/components/ui/SocialIcons';
import { cn, isPdf } from '@/lib/utils';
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

const newTab = { target: '_blank', rel: 'noopener noreferrer' };
const focusRing = 'rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const barLink = cn('text-[17px] text-bar-text hover:text-accent transition-colors duration-150', focusRing);
// The menu item of the page or section that is on screen: accent colour and a short line below it.
const currentMark = 'relative text-accent! after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-accent';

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

  // On the main page the menu marks the section that is on screen. A section belongs to the item
  // that links to it ("/#research"), or to a page item whose selection is shown here
  // (id "selected-publications" for "/publications").
  const [section, setSection] = useState<string | null>(null);
  const onHome = pathname === '/';

  useEffect(() => {
    if (!onHome) {
      setSection(null);
      return;
    }
    const sectionOf = (item: NavigationItem) =>
      item.href.startsWith('/#')
        ? document.getElementById(item.href.slice(2))
        : item.type === 'page' && item.href !== '/'
          ? document.getElementById(`selected-${item.target}`)
          : null;
    let frame = 0;
    const update = () => {
      frame = 0;
      const marks = effectiveItems
        .map((item) => ({ target: item.target, top: sectionOf(item)?.getBoundingClientRect().top }))
        .filter((mark): mark is { target: string; top: number } => mark.top !== undefined)
        .sort((a, b) => a.top - b.top);
      const passed = marks.filter((mark) => mark.top <= 140);
      // The last section can be too short to reach the top of the window.
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const current = atEnd ? marks[marks.length - 1] : passed[passed.length - 1];
      setSection(current?.target ?? effectiveItems.find((item) => item.href === '/')?.target ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [onHome, effectiveItems]);

  const isPageOf = (item: NavigationItem) =>
    !enableOnePageMode && item.type === 'page' && (
      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
    );

  const isCurrent = (item: NavigationItem) =>
    onHome && section !== null ? item.target === section : isPageOf(item);

  const ariaCurrent = (item: NavigationItem) =>
    !isCurrent(item) ? undefined : isPageOf(item) ? 'page' as const : 'location' as const;

  const leftItems = effectiveItems.filter((item) => item.align !== 'right');
  const rightItems = effectiveItems.filter((item) => item.align === 'right');

  const profileLinks = [
    { label: messages.publications.googleScholar, href: social.google_scholar, icon: AcademicCapIcon, size: 'h-[22px] w-[22px]' },
    { label: 'LinkedIn', href: social.linkedin, icon: LinkedInIcon, size: 'h-[18px] w-[18px]' },
  ].filter((link) => link.href);

  const renderBarItem = (item: NavigationItem) => {
    if (isPdf(item.href)) {
      return (
        <a key={item.target} href={item.href} {...newTab} className={barLink}>
          {item.title}
        </a>
      );
    }
    return (
      <Link
        key={item.target}
        href={getHref(item)}
        prefetch={true}
        aria-current={ariaCurrent(item)}
        className={cn(barLink, isCurrent(item) && currentMark)}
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
                <div className="hidden lg:flex items-center gap-5">
                  {leftItems.map(renderBarItem)}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden lg:flex items-center gap-4">
                  {rightItems.map(renderBarItem)}
                  {profileLinks.map(({ label, href, icon: Icon, size }) => (
                    <a
                      key={label}
                      href={href}
                      {...newTab}
                      aria-label={label}
                      title={label}
                      className={barLink}
                    >
                      <Icon className={size} />
                    </a>
                  ))}
                </div>
                <LanguageToggle i18n={i18n} />
                <ThemeToggle className={cn(barLink, 'tap-area')} />
                <SiteSearch buttonClassName={cn(barLink, 'tap-area')} />
                <Disclosure.Button className={cn('lg:hidden tap-area', barLink)}>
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
                  className="lg:hidden max-h-[calc(100vh-4rem)] overflow-y-auto bg-bar border-b border-neutral-200 shadow-lg"
                >
                  <div className="px-2 pt-1 pb-3 space-y-0.5">
                    {[...leftItems, ...rightItems].map((item) => isPdf(item.href) ? (
                      <Disclosure.Button key={item.target} as="a" href={item.href} {...newTab} className={panelLink}>
                        {item.title}
                      </Disclosure.Button>
                    ) : (
                      <Disclosure.Button
                        key={item.target}
                        as={Link}
                        href={getHref(item)}
                        aria-current={ariaCurrent(item)}
                        className={cn(panelLink, isCurrent(item) && 'bg-accent/10 text-accent')}
                      >
                        {item.title}
                      </Disclosure.Button>
                    ))}
                    {profileLinks.map(({ label, href, icon: Icon, size }) => (
                      <a
                        key={label}
                        href={href}
                        {...newTab}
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
