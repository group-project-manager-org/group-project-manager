import type { SupabaseClient } from '@supabase/supabase-js';
import type { ID, Member, MemberRole } from '../types';
import { DbError, toDbError } from './errors';

/** Owner first, then by join date. */
export async function listMembers(sb: SupabaseClient, projectId: ID): Promise<Member[]> {
  const { data, error } = await sb
    .from('project_members')
    .select('*')
    .eq('project_id', projectId)
    .order('role', { ascending: false }) // 'owner' > 'member'
    .order('joined_at', { ascending: true });
  if (error) throw toDbError(error);
  return data as Member[];
}

/** Owner removes anyone except self; a member can remove self (leave). People join by accepting an invitation (inviteByEmail in src/lib/api.ts, acceptInvitation in ./invitations). */
export async function removeMember(sb: SupabaseClient, projectId: ID, userId: string): Promise<void> {
  const { data, error } = await sb
    .from('project_members')
    .delete()
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw toDbError(error);
  if (!data || data.length === 0) {
    throw new DbError('Member not found, or you are not allowed to remove them', 'NOT_FOUND');
  }
}

/** Owner only (RPC). Makes a member an admin, or an admin a member again. */
export async function setMemberRole(
  sb: SupabaseClient,
  projectId: ID,
  userId: string,
  role: Exclude<MemberRole, 'owner'>,
): Promise<Member> {
  const { data, error } = await sb.rpc('set_member_role', { p_project_id: projectId, p_user_id: userId, p_role: role });
  if (error) throw toDbError(error);
  return data as Member;
}
