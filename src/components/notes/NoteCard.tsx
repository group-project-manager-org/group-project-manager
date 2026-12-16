'use client';

import { useEffect, useRef, useState } from 'react';
import { RiDeleteBinLine, RiPushpin2Fill, RiPushpin2Line } from 'react-icons/ri';
import { Button, ErrorBanner, cx, timeAgo } from '@/components/ui';
import type { Note, NoteColor } from '@/lib/types';

// Keys are stored in the DB; each maps to a classic sticky-note colour.
export const NOTE_COLORS: { key: NoteColor; label: string; card: string }[] = [
  { key: 'gold', label: 'Yellow', card: 'bg-nyx-sticky-yellow' },
  { key: 'coral', label: 'Pink', card: 'bg-nyx-sticky-pink' },
  { key: 'mint', label: 'Green', card: 'bg-nyx-sticky-green' },
  { key: 'violet', label: 'Blue', card: 'bg-nyx-sticky-blue' },
];
const colorMeta = (c: NoteColor) => NOTE_COLORS.find((x) => x.key === c) ?? NOTE_COLORS[0];

/**
 * Paper that grows with its text, with the adhesive flap across the top: a darker band
 * with a crease line under it. The bottom shadow makes the free corner look lifted.
 */
const STICKY =
  "relative mb-6 flex break-inside-avoid flex-col rounded-[2px] px-5 pb-4 pt-9 shadow-[0_1px_2px_rgba(0,0,0,0.12),0_14px_20px_-12px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-5 before:bg-black/[0.07] before:shadow-[0_1px_0_rgba(0,0,0,0.08),0_2px_0_rgba(255,255,255,0.35)] before:content-['']";

// A small, stable tilt per note so the board looks hand-placed.
const TILTS = ['-rotate-[1.5deg]', 'rotate-[1deg]', '-rotate-[0.5deg]', 'rotate-[1.75deg]', 'rotate-0', '-rotate-[1deg]'];
function tiltFor(id: unknown): string {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return TILTS[Math.abs(h) % TILTS.length];
}

export const NOTE_MAX = 1000;

/** Content + colour editor, used for new notes and for editing your own. */
export function NoteEditor({
  initialContent = '',
  initialColor = 'gold',
  saveLabel,
  onSave,
  onCancel,
}: {
  initialContent?: string;
  initialColor?: NoteColor;
  saveLabel: string;
  onSave: (content: string, color: NoteColor) => Promise<void>;
  onCancel: () => void;
}) {
  const [content, setContent] = useState(initialContent);
  const [color, setColor] = useState<NoteColor>(initialColor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  async function save() {
    const text = content.trim();
    if (!text) return setError('Write something first.');
    if (text.length > NOTE_MAX) return setError(`Notes can be up to ${NOTE_MAX} characters.`);
    setSaving(true);
    setError(null);
    try {
      await onSave(text, color);
    } catch (e) {
      setError(e);
      setSaving(false);
    }
  }

  return (
    <div className={cx(STICKY, 'gap-3', colorMeta(color).card)}>
      <textarea
        ref={ref}
        rows={4}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onCancel();
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void save();
        }}
        placeholder="Share an idea or suggestion…"
        aria-label="Note text"
        className="w-full resize-y rounded-[2px] border border-black/10 bg-white/40 px-3 py-2 text-[15px] leading-relaxed text-nyx-text placeholder:text-nyx-muted outline-none focus:border-nyx-ink"
      />
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Note colour" className="flex gap-1.5">
          {NOTE_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={color === c.key}
              aria-label={c.label}
              onClick={() => setColor(c.key)}
              className={cx(
                'h-6 w-6 rounded-[2px] border border-black/15 shadow-sm transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink',
                c.card,
                color === c.key ? 'scale-110 ring-2 ring-nyx-ink ring-offset-2 ring-offset-transparent' : 'hover:scale-110',
              )}
            />
          ))}
        </div>
        <span className={cx('ml-auto font-geist-mono text-[11px]', content.trim().length > NOTE_MAX ? 'text-nyx-danger' : 'text-nyx-muted')}>
          {content.trim().length}/{NOTE_MAX}
        </span>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => void save()} loading={saving}>
          {saveLabel}
        </Button>
      </div>
      <ErrorBanner error={error} />
    </div>
  );
}

export interface NoteCardProps {
  note: Note;
  isMine: boolean;
  canDelete: boolean;
  onTogglePin: (note: Note) => void;
  onSave: (note: Note, content: string, color: NoteColor) => Promise<void>;
  onDelete: (note: Note) => void;
}

export default function NoteCard({ note, isMine, canDelete, onTogglePin, onSave, onDelete }: NoteCardProps) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <NoteEditor
        initialContent={note.content}
        initialColor={note.color}
        saveLabel="Save"
        onSave={async (content, color) => {
          await onSave(note, content, color);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <article className={cx(STICKY, 'group gap-3 hover:rotate-0 hover:scale-[1.02] focus-within:rotate-0', tiltFor(note.id), colorMeta(note.color).card)}>
      <div className="flex items-start gap-2">
        {isMine ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label="Edit note"
            className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere] rounded text-left text-[15px] leading-relaxed text-nyx-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
          >
            {note.content}
          </button>
        ) : (
          <p className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px] leading-relaxed text-nyx-text">{note.content}</p>
        )}
        <button
          type="button"
          onClick={() => onTogglePin(note)}
          aria-pressed={note.pinned}
          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          title={note.pinned ? 'Unpin' : 'Pin to top'}
          className={cx(
            'shrink-0 rounded p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink',
            note.pinned ? 'text-nyx-muted' : 'text-nyx-muted opacity-60 hover:text-nyx-muted hover:opacity-100',
          )}
        >
          {note.pinned ? <RiPushpin2Fill aria-hidden /> : <RiPushpin2Line aria-hidden />}
        </button>
      </div>

      <div className="mt-auto flex items-center gap-2 font-geist-mono text-[11px] text-nyx-muted">
        {note.pinned && <span aria-hidden>📌</span>}
        <span className="truncate">{note.user_name}</span>
        <span aria-hidden>·</span>
        {/* No "(edited)" label: pinning also bumps updated_at (B6), so it can't tell edits apart. */}
        <time dateTime={note.created_at}>{timeAgo(note.created_at)}</time>
        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(note)}
            aria-label="Delete note"
            className="ml-auto rounded p-1 can-hover:opacity-0 transition-opacity hover:text-nyx-danger can-hover:focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink can-hover:group-hover:opacity-100"
          >
            <RiDeleteBinLine aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}
