'use client';

import { useState, type FormEvent } from 'react';
import { RiCloseLine, RiPencilLine } from 'react-icons/ri';
import { ErrorBanner, cx } from '@/components/ui';
import { useTaskApi } from '@/hooks/useTaskApi';
import type { Subtask, Task } from '@/lib/types';

export interface SubtaskListProps {
  task: Task;
  /** Whether the current user may delete subtasks (task creator, owner, admins). */
  canDelete: boolean;
  /** Whether the current user may rename subtasks (task creator only). */
  canEdit: boolean;
  onChange: (subtasks: Subtask[]) => void;
}

const ICON_BUTTON =
  'mt-[7px] rounded p-0.5 text-nyx-muted transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink can-hover:opacity-0 can-hover:focus-visible:opacity-100 can-hover:group-hover:opacity-100';

/** Checklist with a done/total bar, inline add, rename, toggle and delete. */
export default function SubtaskList({ task, canDelete, canEdit, onChange }: SubtaskListProps) {
  const api = useTaskApi();
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [editingId, setEditingId] = useState<Subtask['id'] | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const subtasks = [...task.subtasks].sort((a, b) => a.position - b.position);
  const done = subtasks.filter((s) => s.done).length;
  const pct = subtasks.length === 0 ? 0 : Math.round((done / subtasks.length) * 100);

  async function toggle(s: Subtask) {
    const prev = task.subtasks;
    onChange(prev.map((x) => (x.id === s.id ? { ...x, done: !s.done } : x))); // optimistic
    try {
      await api.toggleSubtask(s.id, !s.done);
    } catch (e) {
      onChange(prev);
      setError(e);
    }
  }

  async function remove(s: Subtask) {
    const prev = task.subtasks;
    onChange(prev.filter((x) => x.id !== s.id));
    try {
      await api.deleteSubtask(s.id);
    } catch (e) {
      onChange(prev);
      setError(e);
    }
  }

  function startEdit(s: Subtask) {
    setEditingId(s.id);
    setEditDraft(s.title);
    setError(null);
  }

  async function rename(e: FormEvent, s: Subtask) {
    e.preventDefault();
    const title = editDraft.trim();
    if (!title || title === s.title) return setEditingId(null);
    const prev = task.subtasks;
    onChange(prev.map((x) => (x.id === s.id ? { ...x, title } : x))); // optimistic
    setEditingId(null);
    try {
      await api.renameSubtask(s.id, title);
    } catch (err) {
      onChange(prev);
      setError(err);
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setAdding(true);
    setError(null);
    try {
      const s = await api.addSubtask(task.id, title);
      onChange([...task.subtasks, s]);
      setDraft('');
    } catch (err) {
      setError(err);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="flex flex-col">
      {subtasks.length > 0 && (
        <div className="relative -top-[9px] flex h-8 items-center gap-2">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-nyx-ink/10"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Subtasks done"
          >
            <div className="h-full rounded-full bg-nyx-ink transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="font-hand text-[19px] text-nyx-text">
            {done}/{subtasks.length}
          </span>
        </div>
      )}

      {subtasks.length > 0 && (
        <ul className="flex flex-col">
          {subtasks.map((s) => (
            <li key={s.id} className="group flex min-h-8 items-start gap-2 rounded px-1 hover:bg-nyx-ink/5">
              <input
                type="checkbox"
                checked={s.done}
                onChange={() => void toggle(s)}
                aria-label={`Mark "${s.title}" as ${s.done ? 'not done' : 'done'}`}
                className="mt-[9px] h-3.5 w-3.5 shrink-0 cursor-pointer accent-nyx-ink"
              />
              {editingId === s.id ? (
                <form onSubmit={(e) => void rename(e, s)} className="flex min-w-0 flex-1 items-start gap-2">
                  <input
                    autoFocus
                    value={editDraft}
                    maxLength={200}
                    onChange={(e) => setEditDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                    aria-label="Subtask title"
                    className="h-8 min-w-0 flex-1 rounded-sm border-0 bg-nyx-ink/[0.04] p-0 font-hand text-[20px] leading-8 text-nyx-ink outline-none"
                  />
                  <button
                    type="submit"
                    className="h-8 rounded font-hand text-[19px] leading-8 text-nyx-ink underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                  >
                    save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="h-8 rounded font-hand text-[19px] leading-8 text-nyx-text/60 hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                  >
                    cancel
                  </button>
                </form>
              ) : (
                <>
                  {/* min-w-0 + overflow-wrap:anywhere so long words wrap onto the next ruled line. */}
                  <span
                    className={cx(
                      'min-w-0 flex-1 font-hand text-[20px] leading-8 [overflow-wrap:anywhere]',
                      s.done ? 'text-nyx-muted line-through' : 'text-nyx-ink',
                    )}
                  >
                    {s.title}
                  </span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      aria-label={`Rename subtask "${s.title}"`}
                      className={cx(ICON_BUTTON, 'hover:text-nyx-ink')}
                    >
                      <RiPencilLine size={14} aria-hidden />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void remove(s)}
                      aria-label={`Delete subtask "${s.title}"`}
                      className={cx(ICON_BUTTON, 'hover:text-nyx-danger')}
                    >
                      <RiCloseLine size={14} aria-hidden />
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {showInput ? (
        // Written straight onto the paper: an empty box, then the text on the ruled line.
        <form onSubmit={add} className="flex h-8 items-start gap-2 px-1">
          <span aria-hidden className="mt-[9px] h-3.5 w-3.5 shrink-0 rounded-[3px] border border-nyx-ink/50" />
          <input
            autoFocus
            value={draft}
            maxLength={200}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (setShowInput(false), setDraft(''))}
            placeholder="Write a subtask…"
            aria-label="New subtask title"
            className="h-8 min-w-0 flex-1 rounded-sm border-0 bg-transparent p-0 font-hand text-[20px] leading-8 text-nyx-ink outline-none placeholder:text-nyx-text/40 focus:bg-nyx-ink/[0.04]"
          />
          <button
            type="submit"
            disabled={adding || !draft.trim()}
            className="h-8 rounded font-hand text-[19px] leading-8 text-nyx-ink underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink disabled:no-underline disabled:opacity-40"
          >
            {adding ? 'adding…' : 'add'}
          </button>
          <button
            type="button"
            onClick={() => (setShowInput(false), setDraft(''))}
            className="h-8 rounded font-hand text-[19px] leading-8 text-nyx-text/60 hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
          >
            cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowInput(true)}
          className="self-start rounded font-hand text-[19px] leading-8 text-nyx-text/70 transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
        >
          + Add subtask
        </button>
      )}
      <ErrorBanner error={error} onDismiss={() => setError(null)} />
    </div>
  );
}
