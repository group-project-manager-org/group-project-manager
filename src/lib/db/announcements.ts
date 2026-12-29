import type { SupabaseClient } from '@supabase/supabase-js';
import type { Actor, Announcement, ID } from '../types';
import { DbError, toDbError } from './errors';

const COLUMNS = 'id, project_id, user_id, user_name, title, body, target_ids, created_at';

/** Newest first. Every member sees every announcement, whoever it was aimed at. */
export async function listAnnouncements(sb: SupabaseClient, projectId: ID): Promise<Announcement[]> {
  const { data, error } = await sb
    .from('announcements')
    .select(COLUMNS)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw toDbError(error);
  return data as Announcement[];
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
  return data as Announcement;
}

/** Author, owner or admin (RLS). */
export async function deleteAnnouncement(sb: SupabaseClient, id: ID): Promise<void> {
  const { data, error } = await sb.from('announcements').delete().eq('id', id).select('id');
  if (error) throw toDbError(error);
  if (!data || data.length === 0) {
    throw new DbError('Announcement not found, or only its author, the owner or an admin can delete it', 'NOT_FOUND');
  }
}
