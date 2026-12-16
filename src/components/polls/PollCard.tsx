'use client';

import { RiDeleteBinLine, RiPencilLine } from 'react-icons/ri';
import { Avatar, AvatarStack, Badge, Card, Menu, cx, timeAgo } from '@/components/ui';
import type { ID, Member, Poll } from '@/lib/types';

export interface PollCardProps {
  poll: Poll;
  author: Member | undefined;
  /** To show who voted on polls that aren't anonymous. */
  membersById: Map<string, Member>;
  canDelete: boolean;
  /** Only the poll's author can edit it. */
  canEdit: boolean;
  /** True while a vote for this poll is being saved. */
  voting: boolean;
  onVote: (poll: Poll, optionId: ID) => void;
  onDelete: (poll: Poll) => void;
  onEdit: (poll: Poll) => void;
}

/** One poll: each option is a bar with its share of the votes. Your vote is violet; click another to change it. */
export default function PollCard({ poll, author, membersById, canDelete, canEdit, voting, onVote, onDelete, onEdit }: PollCardProps) {
  const total = poll.total_votes;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[15px] font-semibold text-nyx-text">{poll.question}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-nyx-muted">
            <Avatar name={author?.display_name ?? 'Former member'} imageUrl={author?.image_url} seed={poll.user_id} size="xs" />
            {author?.display_name ?? 'Former member'} · {timeAgo(poll.created_at)}
            <Badge tone={poll.anonymous ? 'muted' : 'violet'} className="ml-1">
              {poll.anonymous ? 'Anonymous' : 'Votes visible'}
            </Badge>
          </p>
        </div>
        {(canEdit || canDelete) && (
          <Menu
            label={`Options for poll "${poll.question}"`}
            items={[
              ...(canEdit ? [{ label: 'Edit poll', icon: <RiPencilLine />, onSelect: () => onEdit(poll) }] : []),
              ...(canDelete ? [{ label: 'Delete poll', icon: <RiDeleteBinLine />, danger: true, onSelect: () => onDelete(poll) }] : []),
            ]}
          />
        )}
      </div>

      <div className="flex flex-col gap-2" role="radiogroup" aria-label={poll.question}>
        {poll.options.map((option) => {
          const pct = total === 0 ? 0 : Math.round((option.vote_count / total) * 100);
          const mine = poll.my_vote_option_id === option.id;
          const voters = poll.anonymous
            ? []
            : option.voter_ids.map((id) => {
                const m = membersById.get(id);
                return { user_id: id, display_name: m?.display_name ?? 'Former member', image_url: m?.image_url ?? null };
              });
          return (
            <div key={option.id} className="flex flex-col gap-1.5">
            <button
              type="button"
              role="radio"
              aria-checked={mine}
              disabled={voting}
              onClick={() => !mine && onVote(poll, option.id)}
              className={cx(
                'relative w-full overflow-hidden rounded-xl border px-4 py-3 text-left text-sm transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink disabled:cursor-wait',
                mine
                  ? 'border-nyx-ink text-nyx-text'
                  : 'border-nyx-border text-nyx-text hover:border-nyx-ink/60 hover:text-nyx-text',
              )}
            >
              <span
                aria-hidden
                className={cx('absolute inset-y-0 left-0 transition-all duration-500', mine ? 'bg-nyx-ink/30' : 'bg-nyx-border/60')}
                style={{ width: `${pct}%` }}
              />
              <span className="relative flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  {mine && <span className="text-nyx-ink" aria-hidden>✦</span>}
                  <span className="break-words">{option.option_name}</span>
                </span>
                <span className="shrink-0 font-geist-mono text-xs text-nyx-muted">
                  {pct}% · {option.vote_count}
                </span>
              </span>
            </button>
            {voters.length > 0 && (
              <div className="flex items-center gap-2 pl-1">
                <AvatarStack people={voters} max={6} size="xs" />
                <span className="min-w-0 truncate text-[11px] text-nyx-muted">
                  {voters.map((v) => v.display_name).join(', ')}
                </span>
              </div>
            )}
            </div>
          );
        })}
      </div>

      <p className="mt-3 font-geist-mono text-xs text-nyx-muted">
        {total} vote{total === 1 ? '' : 's'}
        {poll.my_vote_option_id === null ? ' · tap an option to vote' : ' · tap another option to change your vote'}
      </p>
    </Card>
  );
}
