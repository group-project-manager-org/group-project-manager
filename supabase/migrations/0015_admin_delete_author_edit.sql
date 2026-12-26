-- 0015_admin_delete_author_edit.sql: admins (and the owner) can delete anyone's tasks, notes, polls, files
-- and folders, but only the author can change what something says.
-- Idempotent. Run after 0011_admins_anon_polls_folder_rename.sql.

------------------------------------------------------------------------------------------------------------
-- Delete: the author, or the project's owner/admins (is_project_admin covers both)
------------------------------------------------------------------------------------------------------------
drop policy if exists tasks_delete on public.tasks;
create policy tasks_delete on public.tasks for delete
  using (created_by = public.requesting_user_id() or public.is_project_admin(project_id));

drop policy if exists notes_delete on public.notes;
create policy notes_delete on public.notes for delete
  using (user_id = public.requesting_user_id() or public.is_project_admin(project_id));

drop policy if exists polls_delete on public.polls;
create policy polls_delete on public.polls for delete
  using (user_id = public.requesting_user_id() or public.is_project_admin(project_id));

drop policy if exists files_delete on public.files;
create policy files_delete on public.files for delete
  using (user_id = public.requesting_user_id() or public.is_project_admin(project_id));

drop policy if exists project_files_delete on storage.objects;
create policy project_files_delete on storage.objects for delete
  using (
    bucket_id = 'project-files'
    and (owner_id = public.requesting_user_id() or public.is_project_admin(public.project_id_from_path(name)))
  );

drop policy if exists folders_delete on public.folders;
create policy folders_delete on public.folders for delete
  using (user_id = public.requesting_user_id() or public.is_project_admin(project_id));

------------------------------------------------------------------------------------------------------------
-- Edit: author only
------------------------------------------------------------------------------------------------------------
-- Renaming a folder was creator-or-owner; now creator only.
drop policy if exists folders_update on public.folders;
create policy folders_update on public.folders for update
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());

-- Tasks: any member still moves a task along (status, position), but only its creator changes what it says
-- (title, description, priority, due date, assignee). Same pattern as notes_check_update in 0003.
create or replace function public.check_task_update() returns trigger
language plpgsql as $$
begin
  if (new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.priority is distinct from old.priority
      or new.due_date is distinct from old.due_date
      or new.assignee_id is distinct from old.assignee_id)
     and old.created_by is distinct from public.requesting_user_id()
     and public.requesting_user_id() is not null  -- admin / SQL editor sessions are not restricted
     and pg_trigger_depth() = 1                   -- updates made by other triggers (e.g. unassigning a removed member)
  then
    raise exception 'Only the person who created this task can edit it' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists tasks_check_update on public.tasks;
create trigger tasks_check_update before update on public.tasks
for each row execute function public.check_task_update();

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
