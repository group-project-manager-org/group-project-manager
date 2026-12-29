import type { SupabaseClient } from '@supabase/supabase-js';
import type { Actor, Announcement, AnnouncementReply, ID } from '../types';
import { DbError, toDbError } from './errors';

const COLUMNS = 'id, project_id, user_id, user_name, title, body, target_ids, created_at, announcement_replies(count)';
const REPLY_COLUMNS = 'id, announcement_id, user_id, user_name, content, created_at';

type Row = Omit<Announcement, 'reply_count'> & { announcement_replies: { count: number }[] };
const toAnnouncement = ({ announcement_replies, ...row }: Row): Announcement => ({
  ...row,
  reply_count: announcement_replies[0]?.count ?? 0,
});

/** Newest first. Every member sees every announcement, whoever it was aimed at. */
export async function listAnnouncements(sb: SupabaseClient, projectId: ID): Promise<Announcement[]> {
  const { data, error } = await sb
    .from('announcements')
    .select(COLUMNS)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw toDbError(error);
  return (data as Row[]).map(toAnnouncement);
}

/** Any member. `target_ids` empty = everyone. The DB notifies the targets in-app (0019). */
export async function createAnnouncement(
  sb: SupabaseClient,
  projectId: ID,
  input: { title: string; body: string; target_ids: string[] },
  actor: Actor,
): Promise<Announcement> {
  const { data, error } = await sb
    .from('announcements')
    .insert({
      project_id: projectId,
      title: input.title.trim(),
      body: input.body.trim(),
      target_ids: input.target_ids,
      user_name: actor.display_name,
    })
    .select(COLUMNS)
    .single();
  if (error) throw toDbError(error);
  return toAnnouncement(data as Row);
}

/** Author, owner or admin (RLS). */
export async function deleteAnnouncement(sb: SupabaseClient, id: ID): Promise<void> {
  const { data, error } = await sb.from('announcements').delete().eq('id', id).select('id');
  if (error) throw toDbError(error);
  if (!data || data.length === 0) {
    throw new DbError('Announcement not found, or only its author, the owner or an admin can delete it', 'NOT_FOUND');
  }
}

/** Oldest first. */
export async function listAnnouncementReplies(sb: SupabaseClient, announcementId: ID): Promise<AnnouncementReply[]> {
  const { data, error } = await sb
    .from('announcement_replies')
    .select(REPLY_COLUMNS)
    .eq('announcement_id', announcementId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw toDbError(error);
  return data as AnnouncementReply[];
}

/** Any member. The DB notifies the author and earlier repliers (0020). */
export async function addAnnouncementReply(
  sb: SupabaseClient,
  announcementId: ID,
  content: string,
  actor: Actor,
): Promise<AnnouncementReply> {
  const { data, error } = await sb
    .from('announcement_replies')
    .insert({ announcement_id: announcementId, content: content.trim(), user_name: actor.display_name })
    .select(REPLY_COLUMNS)
    .single();
  if (error) throw toDbError(error);
  return data as AnnouncementReply;
}

/** Author, owner or admin (RLS). */
export async function deleteAnnouncementReply(sb: SupabaseClient, replyId: ID): Promise<void> {
  const { data, error } = await sb.from('announcement_replies').delete().eq('id', replyId).select('id');
  if (error) throw toDbError(error);
  if (!data || data.length === 0) throw new DbError('Reply not found, or only its author, the owner or an admin can delete it', 'NOT_FOUND');
}
