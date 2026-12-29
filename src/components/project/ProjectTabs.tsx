'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';
import { FEATURE_AI_SUMMARY } from '@/hooks/flags';
import type { ID } from '@/lib/types';

export default function ProjectTabs({ projectId }: { projectId: ID }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const base = `/project/${projectId}`;

  const tabs = [
    { href: base, label: 'Tasks', exact: true },
    { href: `${base}/announcements`, label: 'Announcements' },
    { href: `${base}/notes`, label: 'Notes' },
    { href: `${base}/polls`, label: 'Polls' },
    { href: `${base}/files`, label: 'Files' },
    ...(FEATURE_AI_SUMMARY ? [{ href: `${base}/summary`, label: 'AI Summary' }] : []),
  ];

  const path = pathname.replace(/\/$/, '');

  // On narrow screens the tabs scroll sideways; keep the active one in view.
  useEffect(() => {
    navRef.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [path]);

  return (
    <nav
      ref={navRef}
      aria-label="Project sections"
      className="scrollbar-none flex snap-x gap-6 overflow-x-auto border-b border-nyx-border sm:gap-8"
    >
      {tabs.map((tab) => {
        const active = tab.exact ? path === tab.href : path === tab.href || path.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              '-mb-px shrink-0 snap-start whitespace-nowrap border-b-2 pb-3 pt-1 text-[15px] font-semibold transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink',
              active ? 'border-nyx-ink text-nyx-ink' : 'border-transparent text-nyx-muted hover:border-nyx-tone-3 hover:text-nyx-ink',
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
