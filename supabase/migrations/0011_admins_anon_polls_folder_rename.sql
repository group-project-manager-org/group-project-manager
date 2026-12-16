-- 0011_admins_anon_polls_folder_rename.sql. Idempotent. Run after 0010_folders.sql.
--   1. Folder rename: a folder's creator or the project owner can change its name.
--   2. Anonymous polls: the author picks when creating a poll. On anonymous polls, members see only their own
--      vote row; counts come from the poll_option_counts view. Existing polls become anonymous (votes were never shown).
--   3. Admin role: the owner can make a member an admin. Admins can edit the project's name, description and due date.

------------------------------------------------------------------------------------------------------------
-- 1. Folder rename
------------------------------------------------------------------------------------------------------------
grant update (name) on public.folders to authenticated;

drop policy if exists folders_update on public.folders;
create policy folders_update on public.folders for update
  using (user_id = public.requesting_user_id() or public.is_project_owner(project_id))
  with check (user_id = public.requesting_user_id() or public.is_project_owner(project_id));

------------------------------------------------------------------------------------------------------------
-- 2. Anonymous polls
------------------------------------------------------------------------------------------------------------
-- No update grant on polls, so this can't be flipped later: voters who chose under anonymity stay hidden.
alter table public.polls add column if not exists anonymous boolean not null default true;

-- Your own vote always; other people's only on polls that aren't anonymous.
drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes for select
  using (
    user_id = public.requesting_user_id()
    or exists (
      select 1 from public.polls p
      where p.id = poll_id and not p.anonymous and public.is_project_member(p.project_id)
    )
  );

-- Vote totals per option. A plain view runs as its owner, so it can count votes that RLS hides from the caller;
-- the where clause limits it to the caller's projects. It exposes counts only, never who voted.
create or replace view public.poll_option_counts as
select v.poll_option_id, count(*)::int as vote_count
from public.votes v
join public.polls p on p.id = v.poll_id
where public.is_project_member(p.project_id)
group by v.poll_option_id;

revoke all on public.poll_option_counts from anon, authenticated;
grant select on public.poll_option_counts to authenticated;

------------------------------------------------------------------------------------------------------------
-- 3. Admin role
------------------------------------------------------------------------------------------------------------
alter table public.project_members drop constraint if exists project_members_role_check;
alter table public.project_members
  add constraint project_members_role_check check (role in ('owner', 'admin', 'member'));

-- Owner or admin.
create or replace function public.is_project_admin(p_project_id bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id and user_id = public.requesting_user_id() and role in ('owner', 'admin')
  )
$$;

-- Only the details are editable. With no grant on user_id, ownership can't change by an update.
revoke update on public.projects from anon, authenticated;
grant update (project_name, description, due_date) on public.projects to anon, authenticated;

drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects for update
  using (public.is_project_admin(id))
  with check (public.is_project_admin(id));

-- Admins can be removed by the owner and can leave, like members. The owner row only goes with the project.
drop policy if exists project_members_delete on public.project_members;
create policy project_members_delete on public.project_members for delete
  using (
    role in ('member', 'admin')
    and (public.is_project_owner(project_id) or user_id = public.requesting_user_id())
  );

-- Owner makes someone an admin or a member again. Members can't change roles (no update grant on role).
create or replace function public.set_member_role(p_project_id bigint, p_user_id text, p_role text)
returns public.project_members
language plpgsql security definer set search_path = public as $$
declare
  updated public.project_members;
begin
  if not public.is_project_owner(p_project_id) then
    raise exception 'Only the project owner can change roles' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'member') then
    raise exception 'Role must be admin or member' using errcode = '22023';
  end if;
  update public.project_members set role = p_role
  where project_id = p_project_id and user_id = p_user_id and role <> 'owner'
  returning * into updated;
  if not found then
    raise exception 'That person is not a member of this project' using errcode = 'P0002';
  end if;
  return updated;
end $$;

revoke execute on function public.set_member_role(bigint, text, text) from public, anon;
grant execute on function public.set_member_role(bigint, text, text) to authenticated;

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
