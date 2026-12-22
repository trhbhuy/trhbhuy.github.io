'use client';

import { EnvelopeIcon } from '@heroicons/react/24/outline';
import type { SiteConfig } from '@/lib/config';
import { useMessages } from '@/lib/i18n/useMessages';
import { GitHubIcon, GoogleScholarIcon, LinkedInIcon, OrcidIcon, XIcon } from '@/components/ui/SocialIcons';

interface FooterProps {
  social: SiteConfig['social'];
  year: number;
}

/** The year and the contact links of [social] in config.toml. A link without an address is left out. */
export default function Footer({ social, year }: FooterProps) {
  const messages = useMessages();
  const links = [
    { label: messages.profile.email, href: social.email && `mailto:${social.email}`, icon: EnvelopeIcon, size: 'h-5 w-5' },
    { label: 'GitHub', href: social.github, icon: GitHubIcon, size: 'h-[18px] w-[18px]' },
    { label: 'LinkedIn', href: social.linkedin, icon: LinkedInIcon, size: 'h-[17px] w-[17px]' },
    { label: 'ORCID', href: social.orcid, icon: OrcidIcon, size: 'h-[18px] w-[18px]' },
    { label: messages.publications.googleScholar, href: social.google_scholar, icon: GoogleScholarIcon, size: 'h-[18px] w-[18px]' },
    { label: 'X', href: social.x, icon: XIcon, size: 'h-4 w-4' },
  ].filter((link): link is typeof link & { href: string } => typeof link.href === 'string' && link.href !== '');

  return (
    <footer className="border-t border-neutral-200/50 bg-neutral-50/75 dark:bg-neutral-900/75">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-6">
        <p className="text-sm tracking-wide text-neutral-600">© {year}</p>
        <ul className="flex items-center gap-1.5">
          {links.map(({ label, href, icon: Icon, size }) => (
            <li key={label}>
              <a
                href={href}
                {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                aria-label={label}
                title={label}
                className="flex h-9 w-9 items-center justify-center rounded text-neutral-500 transition-colors duration-200 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Icon className={size} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
