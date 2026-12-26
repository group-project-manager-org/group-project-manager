'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RiArrowRightUpLine } from 'react-icons/ri';
import GroupAssignment from '@/components/GroupAssignment';
import AppNav from '@/components/AppNav';
import PendingInvitations from '@/components/PendingInvitations';
import { EmptyState, ErrorBanner, LoadingBlock } from '@/components/ui';
import { useMyInvitations } from '@/hooks/useMyInvitations';
import { useMyProjects } from '@/hooks/useMyProjects';
import { daysUntil } from '@/lib/utils/dates';
import type { ID, ProjectSummary } from '@/lib/types';

/** Black pill with an arrow chip, the page's one primary action. */
function AddLink() {
  return (
    <Link
      href="/add-group-assignment"
      className="group inline-flex h-14 max-w-full items-center gap-4 rounded-full bg-nyx-ink py-2 pl-6 pr-2 text-base font-semibold text-white transition-colors hover:bg-nyx-ink/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-2 focus-visible:ring-offset-nyx-bg"
    >
      Add New Group Assignment
      <span
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-nyx-ink transition-transform duration-300 ease-out group-hover:rotate-45"
      >
        <RiArrowRightUpLine size={20} />
      </span>
    </Link>
  );
}

export default function Home() {
  // Paper goes on <html> so it fills the whole window, behind the scrollbar too. Other pages stay white.
  useEffect(() => {
    document.documentElement.classList.add('paper');
    return () => document.documentElement.classList.remove('paper');
  }, []);

  const { data: projects, loading, error, reload, remove } = useMyProjects();
  const invitations = useMyInvitations();

  async function acceptInvitation(id: ID) {
    await invitations.accept(id);
    await reload(); // the new project now shows in the list
  }

  // listMyProjects is already sorted by due date; overdue ones move to the bottom.
  const upcoming: ProjectSummary[] = [];
  const pastDue: ProjectSummary[] = [];
  for (const p of projects ?? []) (daysUntil(p.due_date) < 0 ? pastDue : upcoming).push(p);

  let list;
  if (error) {
    list = <ErrorBanner error={error} onRetry={reload} />;
  } else if (loading && !projects) {
    list = <LoadingBlock label="Loading projects" />;
  } else if (!projects || projects.length === 0) {
    list = (
      <EmptyState
        title="No group assignments yet"
        description="Create one, then add your group members to start sharing tasks, notes, polls and files."
        action={<AddLink />}
      />
    );
  } else {
    list = (
      <>
        {upcoming.map((p) => (
          <GroupAssignment key={p.id} project={p} onDelete={remove} onMembersChanged={reload} />
        ))}
        {pastDue.length > 0 && (
          <>
            <h2 className="mb-3 mt-10 font-display text-3xl uppercase leading-none">Past due</h2>
            {pastDue.map((p) => (
              <GroupAssignment key={p.id} project={p} onDelete={remove} onMembersChanged={reload} />
            ))}
          </>
        )}
      </>
    );
  }

  const hasProjects = !!projects && projects.length > 0;

  return (
    <main className="min-h-screen text-nyx-text">
      <AppNav />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:pt-10">
        <section className="flex flex-col items-start gap-6 lg:sticky lg:top-10 lg:self-start">
          <h1 className="text-balance font-display text-[clamp(2.75rem,min(13vw,11vh),6.5rem)] uppercase leading-[0.95] lg:text-[clamp(3.5rem,min(8.5vw,12.5vh),8rem)]">
            Plan projects, assign work.
          </h1>
          {/* The empty state has its own add button. */}
          {(hasProjects || loading || !!error) && <AddLink />}
        </section>

        <div className="min-w-0">
          <PendingInvitations
            invitations={invitations.data ?? []}
            onAccept={acceptInvitation}
            onDecline={invitations.decline}
          />
          {list}
        </div>
      </div>
    </main>
  );
}
