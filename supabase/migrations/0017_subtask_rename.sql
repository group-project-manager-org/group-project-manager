-- 0017_subtask_rename.sql: only the task's creator can rename its subtasks.
-- Anyone in the project can still add, tick and (per the UI) remove them. Idempotent. Run after 0002_tasks.sql.

create or replace function public.check_subtask_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.title is distinct from old.title
     and public.requesting_user_id() is not null  -- admin / SQL editor sessions are not restricted
     and not exists (
       select 1 from public.tasks t where t.id = old.task_id and t.created_by = public.requesting_user_id()
     )
  then
    raise exception 'Only the person who created this task can rename its subtasks' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists subtasks_check_update on public.subtasks;
create trigger subtasks_check_update before update on public.subtasks
for each row execute function public.check_subtask_update();

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
