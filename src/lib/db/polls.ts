import type { SupabaseClient } from '@supabase/supabase-js';
import type { ID, Poll } from '../types';
import { DbError, toDbError } from './errors';

// `votes` holds only the rows RLS lets the caller see: their own, plus everyone's on non-anonymous polls.
const POLL_SELECT =
  'id, project_id, question, user_id, anonymous, created_at, poll_options(id, poll_id, option_name), votes(poll_option_id, user_id)';

type PollRow = Omit<Poll, 'options' | 'my_vote_option_id' | 'total_votes'> & {
  poll_options: { id: ID; poll_id: ID; option_name: string }[];
  votes: { poll_option_id: ID; user_id: string }[];
};

/** counts: poll_option_id -> votes, from the poll_option_counts view (it sees votes RLS hides). */
function toPoll({ poll_options, votes, ...poll }: PollRow, currentUserId: string, counts: Map<ID, number>): Poll {
  const options = [...poll_options]
    .sort((a, b) => a.id - b.id)
    .map((o) => ({
      ...o,
      vote_count: counts.get(o.id) ?? 0,
      voter_ids: votes.filter((v) => v.poll_option_id === o.id).map((v) => v.user_id),
    }));
  return {
    ...poll,
    options,
    my_vote_option_id: votes.find((v) => v.user_id === currentUserId)?.poll_option_id ?? null,
    total_votes: options.reduce((n, o) => n + o.vote_count, 0),
  };
}

/** Oldest first, one query: polls with their options and votes. */
export async function listPolls(sb: SupabaseClient, projectId: ID, currentUserId: string): Promise<Poll[]> {
  const { data, error } = await sb
    .from('polls')
    .select(POLL_SELECT)
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });
  if (error) throw toDbError(error);
  const rows = data as PollRow[];

  const optionIds = rows.flatMap((p) => p.poll_options.map((o) => o.id));
  const counts = new Map<ID, number>();
  if (optionIds.length) {
    const { data: countRows, error: countError } = await sb
      .from('poll_option_counts')
      .select('poll_option_id, vote_count')
      .in('poll_option_id', optionIds);
    if (countError) throw toDbError(countError);
    for (const c of countRows as { poll_option_id: ID; vote_count: number }[]) counts.set(c.poll_option_id, c.vote_count);
  }
  return rows.map((p) => toPoll(p, currentUserId, counts));
}

/** Question required; 2-6 non-empty options. `anonymous` can't be changed afterwards. */
export async function createPoll(
  sb: SupabaseClient,
  projectId: ID,
  question: string,
  options: string[],
  anonymous = true,
): Promise<Poll> {
  const q = question.trim();
  const opts = options.map((o) => o.trim()).filter(Boolean);
  if (!q) throw new DbError('Poll question is required', 'INVALID_INPUT');
  if (opts.length < 2 || opts.length > 6) throw new DbError('A poll needs 2 to 6 options', 'INVALID_INPUT');

  const { data: poll, error } = await sb
    .from('polls')
    .insert({ project_id: projectId, question: q, anonymous })
    .select('id, project_id, question, user_id, anonymous, created_at')
    .single();
  if (error) throw toDbError(error);

  const { data: rows, error: optError } = await sb
    .from('poll_options')
    .insert(opts.map((option_name) => ({ poll_id: poll.id, option_name })))
    .select('id, poll_id, option_name');
  if (optError) {
    await sb.from('polls').delete().eq('id', poll.id); // don't leave a poll with no options
    throw toDbError(optError);
  }
  return toPoll({ ...(poll as PollRow), poll_options: rows as PollRow['poll_options'], votes: [] }, poll.user_id, new Map());
}

/**
 * Author only (RPC). `options` in display order: `id` keeps (and renames) an existing option, null adds one.
 * Existing options left out are deleted with their votes. Same rules as createPoll; `anonymous` can't change.
 */
export async function updatePoll(
  sb: SupabaseClient,
  pollId: ID,
  question: string,
  options: { id: ID | null; name: string }[],
): Promise<void> {
  const { error } = await sb.rpc('update_poll', {
    p_poll_id: pollId,
    p_question: question,
    p_option_ids: options.map((o) => o.id),
    p_option_names: options.map((o) => o.name),
  });
  if (error) throw toDbError(error);
}

/** Upsert: changes the vote if one exists. */
export async function vote(sb: SupabaseClient, pollId: ID, optionId: ID): Promise<void> {
  const { error } = await sb
    .from('votes')
    .upsert({ poll_id: pollId, poll_option_id: optionId }, { onConflict: 'poll_id,user_id' });
  if (error) throw toDbError(error);
}

/** Author or project owner (RLS). Options and votes cascade. */
export async function deletePoll(sb: SupabaseClient, pollId: ID): Promise<void> {
  const { data, error } = await sb.from('polls').delete().eq('id', pollId).select('id');
  if (error) throw toDbError(error);
  if (!data || data.length === 0) throw new DbError('Poll not found, or only its author, the owner or an admin can delete it', 'NOT_FOUND');
}
