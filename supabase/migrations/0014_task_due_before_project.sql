-- 0014_task_due_before_project.sql: a task can't be due after its project.
-- Idempotent. Run after 0002_tasks.sql.
-- Checked only when a task is created or its due date changes, so moving the project's due date earlier
-- doesn't lock existing tasks; they just have to be fixed the next time their date is edited.

create or replace function public.check_task_due_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare project_due date;
begin
  if new.due_date is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.due_date is not distinct from old.due_date then
    return new;
  end if;
  select due_date into project_due from public.projects where id = new.project_id;
  if project_due is not null and new.due_date > project_due then
    raise exception 'A task can''t be due after the project (due %)', to_char(project_due, 'DD Mon YYYY')
      using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists tasks_due_before_project on public.tasks;
create trigger tasks_due_before_project before insert or update of due_date on public.tasks
for each row execute function public.check_task_due_date();

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
