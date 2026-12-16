'use client';

import { useState } from 'react';
import { RiDeleteBinLine, RiPencilLine } from 'react-icons/ri';
import { Avatar, DueBadge, Menu, PriorityTag, StatusBadge, cx } from '@/components/ui';
import CommentsSection from '@/components/tasks/CommentsSection';
import SubtaskList from '@/components/tasks/SubtaskList';
import type { Member, MemberRole, Task, TaskStatus } from '@/lib/types';

export interface TaskCardProps {
  task: Task;
  membersById: Map<string, Member>;
  myUserId: string | null;
  myRole: MemberRole;
  /** Briefly highlight the card (e.g. opened from a notification). */
  highlighted?: boolean;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  /** Local changes (subtasks, comment count) to merge into the list. */
  onTaskChange: (task: Task) => void;
}

type TapeSpot = 'tl' | 'tr' | 'bl' | 'br' | 'top';

// Where the tape goes; each task gets one layout, picked from its id, so the board looks hand-stuck.
const TAPE_LAYOUTS: TapeSpot[][] = [['tl', 'br'], ['tr', 'bl'], ['top'], ['tl', 'tr'], ['top', 'br']];

const TAPE_SPOT: Record<TapeSpot, string> = {
  tl: '-left-5 top-0 -rotate-[38deg]',
  tr: '-right-5 top-0 rotate-[38deg]',
  bl: '-left-5 bottom-0 rotate-[38deg]',
  br: '-right-5 bottom-0 -rotate-[38deg]',
  top: 'left-1/2 -top-3 -translate-x-1/2 -rotate-2',
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Ragged top and bottom edges, the same for a task on every render. */
function tornEdges(seed: number): string {
  let s = seed || 1;
  const rand = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ (s >>> 13)) >>> 0) / 4294967296;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = ((i / 40) * 100).toFixed(2);
    top.push(`${x}% ${(rand() * 8).toFixed(1)}px`);
    bottom.unshift(`${x}% calc(100% - ${(rand() * 8).toFixed(1)}px)`);
  }
  return `polygon(${[...top, ...bottom].join(', ')})`;
}

export default function TaskCard({
  task,
  membersById,
  myUserId,
  myRole,
  highlighted,
  onStatusChange,
  onEdit,
  onDelete,
  onTaskChange,
}: TaskCardProps) {
  const [showComments, setShowComments] = useState(false);

  const assignee = task.assignee_id ? membersById.get(task.assignee_id) : undefined;
  const creator = membersById.get(task.created_by);
  const canManage =
    myRole === 'owner' || (myUserId !== null && (task.created_by === myUserId || task.assignee_id === myUserId));
  const isDone = task.status === 'done';
  const seed = hash(String(task.id));
  const tapes = TAPE_LAYOUTS[seed % TAPE_LAYOUTS.length];

  return (
    <div
      id={`task-${task.id}`}
      className={cx(
        'relative flex scroll-mt-24 flex-col gap-3 py-6 pl-12 pr-4',
        highlighted && 'ring-2 ring-nyx-ink ring-offset-4 ring-offset-nyx-bg',
      )}
    >
      {/* Paper and tape are background layers, so dropdowns inside the card are never clipped. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 drop-shadow-[0_3px_4px_rgba(0,0,0,0.14)]">
        <div className="notebook-paper absolute inset-0" style={{ clipPath: tornEdges(seed) }} />
      </div>
      {tapes.map((spot) => (
        <span
          key={spot}
          aria-hidden
          className={cx('pointer-events-none absolute h-7 w-24 drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]', TAPE_SPOT[spot])}
        >
          <span className="clear-tape block h-full w-full" />
        </span>
      ))}

      <div className="relative flex items-start gap-2">
        <h3 className={cx('flex-1 break-words text-[15px] font-semibold leading-snug', isDone && 'text-nyx-muted line-through')}>
          {task.title}
        </h3>
        {canManage && (
          <Menu
            label={`Options for task "${task.title}"`}
            items={[
              { label: 'Edit', icon: <RiPencilLine />, onSelect: () => onEdit(task) },
              { label: 'Delete', icon: <RiDeleteBinLine />, danger: true, onSelect: () => onDelete(task) },
            ]}
          />
        )}
      </div>

      <div className="relative flex flex-wrap items-center gap-1.5">
        <StatusBadge status={task.status} onChange={(s) => onStatusChange(task, s)} />
        <PriorityTag priority={task.priority} />
        {task.due_date && <DueBadge date={task.due_date} calmTone="muted" />}
      </div>

      {task.description && (
        <p className="relative line-clamp-3 whitespace-pre-wrap break-words text-[12.5px] leading-snug text-nyx-muted">{task.description}</p>
      )}

      <div className="relative flex items-center gap-2 text-[12px]">
        <span className="text-[10.5px] uppercase tracking-wide text-nyx-muted">Assigned to</span>
        {task.assignee_id ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <Avatar
              name={assignee?.display_name ?? 'Former member'}
              imageUrl={assignee?.image_url}
              seed={task.assignee_id}
              size="xs"
            />
            <span className="truncate text-nyx-text">
              {assignee?.display_name ?? 'Former member'}
              {task.assignee_id === myUserId && <span className="text-nyx-muted"> (you)</span>}
            </span>
          </span>
        ) : (
          <span className="text-nyx-muted">Unassigned</span>
        )}
      </div>

      <div className="relative">
        <SubtaskList task={task} canDelete={canManage} onChange={(subtasks) => onTaskChange({ ...task, subtasks })} />
      </div>

      <div className="relative flex items-center justify-between gap-2 border-t border-nyx-ink/10 pt-3">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-nyx-muted" title={`Created by ${task.created_by_name}`}>
          <Avatar name={task.created_by_name} imageUrl={creator?.image_url} seed={task.created_by} size="xs" />
          <span className="truncate">{task.created_by_name}</span>
        </span>
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          aria-controls={`task-${task.id}-comments`}
          className={cx(
            'shrink-0 rounded-lg px-2.5 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink',
            showComments ? 'bg-nyx-ink/20 text-nyx-ink' : 'bg-nyx-menu text-nyx-text hover:bg-nyx-border',
          )}
        >
          <span aria-hidden>💬</span> {task.comment_count}
          <span className="sr-only"> comments</span>
        </button>
      </div>

      {showComments && (
        <div id={`task-${task.id}-comments`} className="relative">
          <CommentsSection
            task={task}
            membersById={membersById}
            onCountChange={(comment_count) => onTaskChange({ ...task, comment_count })}
          />
        </div>
      )}
    </div>
  );
}
