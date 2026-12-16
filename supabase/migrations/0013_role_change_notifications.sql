-- 0013_role_change_notifications.sql: tell a member when the owner makes them an admin or removes it.
-- Idempotent. Run after 0011_admins_anon_polls_folder_rename.sql.

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in ('task_due_soon', 'task_overdue', 'project_due_soon', 'task_assigned', 'comment_added',
           'project_invite', 'invite_accepted', 'invite_declined', 'role_changed')
);

-- Same rules as 0011, plus a notification for the member whose role actually changed.
create or replace function public.set_member_role(p_project_id bigint, p_user_id text, p_role text)
returns public.project_members
language plpgsql security definer set search_path = public as $$
declare
  old_role text;
  updated public.project_members;
begin
  if not public.is_project_owner(p_project_id) then
    raise exception 'Only the project owner can change roles' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'member') then
    raise exception 'Role must be admin or member' using errcode = '22023';
  end if;

  select role into old_role from public.project_members
  where project_id = p_project_id and user_id = p_user_id and role <> 'owner'
  for update;

  update public.project_members set role = p_role
  where project_id = p_project_id and user_id = p_user_id and role <> 'owner'
  returning * into updated;
  if not found then
    raise exception 'That person is not a member of this project' using errcode = 'P0002';
  end if;

  if old_role is distinct from p_role then
    insert into public.notifications (user_id, project_id, type, message)
    select p_user_id, p_project_id, 'role_changed',
           case when p_role = 'admin'
                then 'You are now an admin of "' || coalesce(p.project_name, 'a project') || '" and can edit its details'
                else 'You are no longer an admin of "' || coalesce(p.project_name, 'a project') || '"'
           end
    from public.projects p where p.id = p_project_id;
  end if;

  return updated;
end $$;

revoke execute on function public.set_member_role(bigint, text, text) from public, anon;
grant execute on function public.set_member_role(bigint, text, text) to authenticated;

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
