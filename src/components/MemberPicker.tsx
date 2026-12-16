'use client';

import { useState, type KeyboardEvent } from 'react';
import { RiCloseLine } from 'react-icons/ri';
import { Avatar, Spinner } from '@/components/ui';
import { useUserSearch } from '@/hooks/useUserSearch';
import type { UserSearchResult } from '@/lib/api';

export interface MemberPickerProps {
  value: UserSearchResult[];
  onChange: (people: UserSearchResult[]) => void;
  /** The signed-in user's id, hidden from suggestions. */
  selfId: string;
}

/** Pick classmates to invite while creating a project. Only real accounts can be picked. */
export default function MemberPicker({ value, onChange, selfId }: MemberPickerProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { results, searching, clear } = useUserSearch(text);

  const pickedIds = new Set(value.map((p) => p.user_id));
  const suggestions = results.filter((r) => r.user_id !== selfId && !pickedIds.has(r.user_id));

  function add(person: UserSearchResult) {
    onChange([...value, person]);
    setText('');
    setError(null);
    clear();
  }

  // Enter adds the exact email match instead of submitting the project form.
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const typed = text.trim().toLowerCase();
    if (!typed) return;
    const match = suggestions.find((s) => s.email.toLowerCase() === typed) ?? (suggestions.length === 1 ? suggestions[0] : null);
    if (match) add(match);
    else if (!searching) setError("We couldn't find an account with that email. They need to sign up first.");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor="member-search" className="text-sm font-medium text-nyx-text">
          Group members <span className="ml-1.5 font-normal text-nyx-muted">(optional)</span>
        </label>
        <span className="font-geist-mono text-[11px] text-nyx-muted">They get an invite to accept or decline</span>
      </div>

      {value.length > 0 && (
        <ul aria-label="People to invite" className="flex flex-wrap gap-2">
          {value.map((p) => (
            <li key={p.user_id} className="flex items-center gap-2 rounded-full border border-nyx-border bg-nyx-bg py-1 pl-1 pr-2">
              <Avatar name={p.display_name} imageUrl={p.image_url} seed={p.user_id} size="xs" />
              <span className="text-sm">{p.display_name}</span>
              <button
                type="button"
                aria-label={`Remove ${p.display_name}`}
                onClick={() => onChange(value.filter((x) => x.user_id !== p.user_id))}
                className="rounded-full p-0.5 text-nyx-muted hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
              >
                <RiCloseLine size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <input
          id="member-search"
          type="email"
          autoComplete="off"
          placeholder="Search by email, e.g. classmate@uni.edu"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={onKeyDown}
          aria-describedby={error ? 'member-search-error' : undefined}
          className="w-full rounded-lg border border-nyx-border bg-nyx-bg px-4 py-3 text-nyx-text placeholder:text-nyx-muted outline-none transition-colors focus:border-nyx-ink"
        />
        {searching && <Spinner size="sm" className="absolute right-3 top-3.5" label="Searching" />}
      </div>

      {suggestions.length > 0 && (
        <ul aria-label="Matching accounts" className="flex flex-col gap-1 rounded-xl border border-nyx-border bg-nyx-bg p-1.5">
          {suggestions.map((u) => (
            <li key={u.user_id}>
              <button
                type="button"
                onClick={() => add(u)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-nyx-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
              >
                <Avatar name={u.display_name} imageUrl={u.image_url} seed={u.user_id} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{u.display_name}</span>
                  <span className="block truncate font-geist-mono text-[11px] text-nyx-muted">{u.email}</span>
                </span>
                <span className="font-geist-mono text-xs text-nyx-ink">+ Add</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p id="member-search-error" className="text-xs text-nyx-danger">
          {error}
        </p>
      )}
    </div>
  );
}
