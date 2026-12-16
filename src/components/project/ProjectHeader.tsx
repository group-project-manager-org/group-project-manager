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
    <header className="pb-6 pt-5">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-nyx-muted transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
        >
          <RiArrowLeftLine aria-hidden />
          All projects
        </Link>
        <UserNav />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words font-display text-[2.75rem] uppercase leading-[0.95] sm:text-6xl">{project.project_name}</h1>
          {project.description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-nyx-muted">{project.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <DueBadge date={project.due_date} />
            {tabStat && (
              <span aria-live="polite" className="text-xs tabular-nums text-nyx-muted">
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
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-nyx-border px-3.5 text-xs font-semibold text-nyx-text transition-colors hover:border-nyx-ink hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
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
