'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RiArrowLeftLine, RiPencilLine, RiTeamLine } from 'react-icons/ri';
import { AvatarStack, Button, DueBadge } from '@/components/ui';
import UserNav from '@/components/UseNav';
import MembersModal from './MembersModal';
import { useProjectContext } from './ProjectContext';

export default function ProjectHeader() {
  const { project, reload, tabStat } = useProjectContext();
  const router = useRouter();
  const [membersOpen, setMembersOpen] = useState(false);

  return (
    <header className="border-b border-nyx-border px-4 py-5 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg font-geist-mono text-sm text-nyx-muted transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
        >
          <RiArrowLeftLine aria-hidden />
          All projects
        </Link>
        <UserNav />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate font-display text-4xl uppercase leading-tight sm:text-5xl">{project.project_name}</h1>
          {project.description && <p className="mt-1 max-w-2xl text-sm text-nyx-muted">{project.description}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <DueBadge date={project.due_date} />
            {tabStat && (
              <span aria-live="polite" className="font-geist-mono text-xs tabular-nums text-nyx-muted">
                {tabStat}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <AvatarStack people={project.members} max={4} />
          {/* Owner and admins can edit the details; the edit page enforces the same rule. */}
          {project.my_role !== 'member' && (
            <Link
              href={`/edit-group-assignment/${project.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-nyx-border px-3.5 font-geist-mono text-xs font-semibold text-nyx-text transition-colors hover:border-nyx-ink hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
            >
              <RiPencilLine aria-hidden />
              Edit
            </Link>
          )}
          <Button variant="ghost" size="sm" onClick={() => setMembersOpen(true)} aria-label="Manage members">
            <RiTeamLine aria-hidden />
            Members
          </Button>
        </div>
      </div>

      <MembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        project={project}
        onChanged={reload}
        onLeft={() => router.push('/')}
      />
    </header>
  );
}
