'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { RiCloseLine } from 'react-icons/ri';
import { Button, ErrorBanner, FIELD_CLASS, Modal } from '@/components/ui';
import type { ID, Poll } from '@/lib/types';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

export interface CreatePollModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (question: string, options: string[], anonymous: boolean) => Promise<Poll>;
  onCreated: (poll: Poll) => void;
  /** When set, the modal edits this poll instead of creating one. */
  editing?: Poll | null;
  onUpdate?: (pollId: ID, question: string, options: { id: ID | null; name: string }[]) => Promise<void>;
}

/** id: an existing option (kept and maybe renamed); null: a new one. */
type Opt = { id: ID | null; name: string };

export default function CreatePollModal({ open, onClose, onCreate, onCreated, editing, onUpdate }: CreatePollModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<Opt[]>([]);
  const [anonymous, setAnonymous] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setQuestion(editing?.question ?? '');
      setOptions(editing ? editing.options.map((o) => ({ id: o.id, name: o.option_name })) : [{ id: null, name: '' }, { id: null, name: '' }]);
      setAnonymous(editing?.anonymous ?? true);
      setError(null);
      setSaving(false);
    }
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    const opts = options.map((o) => ({ ...o, name: o.name.trim() })).filter((o) => o.name);
    if (!q) return setError('Write a question.');
    if (opts.length < MIN_OPTIONS) return setError(`Add at least ${MIN_OPTIONS} options.`);
    if (new Set(opts.map((o) => o.name.toLowerCase())).size !== opts.length) return setError('Each option must be different.');

    setSaving(true);
    setError(null);
    try {
      if (editing && onUpdate) await onUpdate(editing.id, q, opts);
      else onCreated(await onCreate(q, opts.map((o) => o.name), anonymous));
      onClose();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  const formId = 'create-poll-form';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit poll' : 'New poll'}
      dismissible={!saving}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {editing ? 'Save changes' : 'Create poll'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="poll-question" className="text-sm font-medium text-nyx-text">
            Question
          </label>
          <input
            id="poll-question"
            value={question}
            maxLength={300}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask the group…"
            className={FIELD_CLASS}
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium text-nyx-text">
            Options <span className="font-normal text-nyx-muted">({MIN_OPTIONS}–{MAX_OPTIONS})</span>
          </legend>
          {options.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={opt.name}
                maxLength={120}
                onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? { ...o, name: e.target.value } : o)))}
                placeholder={`Option ${i + 1}`}
                aria-label={`Option ${i + 1}`}
                className={FIELD_CLASS}
              />
              {options.length > MIN_OPTIONS && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                  aria-label={`Remove option ${i + 1}`}
                  className="rounded-lg px-2 text-nyx-muted hover:text-nyx-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                >
                  <RiCloseLine aria-hidden />
                </button>
              )}
            </div>
          ))}
          {editing && editing.total_votes > 0 && (
            <p className="text-xs text-nyx-muted">Removing an option also removes the votes on it.</p>
          )}
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={() => setOptions((prev) => [...prev, { id: null, name: '' }])}
              className="self-start rounded font-geist-mono text-xs text-nyx-muted transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
            >
              + Add option
            </button>
          )}
        </fieldset>

        <label className="flex items-start gap-3 rounded-xl border border-nyx-border p-3">
          <input
            type="checkbox"
            checked={anonymous}
            disabled={!!editing}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-nyx-ink disabled:cursor-not-allowed"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Anonymous votes</span>
            <span className="text-xs text-nyx-muted">
              {anonymous
                ? 'Everyone sees the totals, but not who voted for what.'
                : 'Everyone sees who voted for each option.'}{' '}
              {editing ? 'This was set when the poll was created and can’t be changed.' : 'This can’t be changed after the poll is created.'}
            </span>
          </span>
        </label>

        <ErrorBanner error={error} />
      </form>
    </Modal>
  );
}
