'use client';

import { RiCheckLine } from 'react-icons/ri';
import { cx } from '@/components/ui';
import type { Member } from '@/lib/types';

export interface MemberToggleListProps {
  members: Member[];
  selected: string[];
  onChange: (ids: string[]) => void;
  myUserId?: string;
  /** Accessible name for the group. */
  label: string;
}

/** Pill per member; click to add or remove. Keeps the order people were picked in. */
export default function MemberToggleList({ members, selected, onChange, myUserId, label }: MemberToggleListProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {members.map((m) => {
        const on = selected.includes(m.user_id);
        return (
          <button
            key={m.user_id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((id) => id !== m.user_id) : [...selected, m.user_id])}
            className={cx(
              'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-1',
              on ? 'border-nyx-ink bg-nyx-ink text-white' : 'border-nyx-border bg-white text-nyx-text hover:border-nyx-ink',
            )}
          >
            {on && <RiCheckLine aria-hidden size={16} />}
            {m.display_name}
            {m.user_id === myUserId && <span className={on ? 'text-white/70' : 'text-nyx-muted'}>(you)</span>}
          </button>
        );
      })}
    </div>
  );
}
