-- 0018_multi_assignees.sql: a task can be assigned to several members (tasks.assignee_ids).
-- Idempotent. Run after 0017_subtask_rename.sql.
-- tasks.assignee_id stays (unused) so an older deploy keeps loading; nothing reads or writes it any more.

alter table public.tasks add column if not exists assignee_ids text[] not null default '{}';

-- Copy the old single assignee across (skips rows already migrated).
update public.tasks set assignee_ids = array[assignee_id]
where assignee_id is not null and cardinality(assignee_ids) = 0;

comment on column public.tasks.assignee_id is 'Deprecated by 0018: use assignee_ids.';
create index if not exists tasks_assignee_ids_idx on public.tasks using gin (assignee_ids);

------------------------------------------------------------------------------------------------------------
-- Every assignee must belong to the project. Nulls and duplicates are dropped; the order is kept.
------------------------------------------------------------------------------------------------------------
create or replace function public.check_task_assignees() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.assignee_ids := coalesce((
    select array_agg(a order by first_pos)
    from (select a, min(pos) as first_pos
          from unnest(new.assignee_ids) with ordinality as u(a, pos)
          where a is not null
          group by a) d
  ), '{}');
  if cardinality(new.assignee_ids) > 50 then
    raise exception 'A task can have at most 50 assignees' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.assignee_ids) a
    where not exists (select 1 from public.project_members m where m.project_id = new.project_id and m.user_id = a)
  ) then
    raise exception 'assignee must be a project member' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists tasks_check_assignee on public.tasks;  -- the single-assignee check from 0002
drop trigger if exists tasks_check_assignees on public.tasks;
create trigger tasks_check_assignees before insert or update of assignee_ids on public.tasks
for each row execute function public.check_task_assignees();

-- When someone leaves or is removed, take them off that project's tasks.
create or replace function public.unassign_removed_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.tasks set assignee_ids = array_remove(assignee_ids, old.user_id)
  where project_id = old.project_id and old.user_id = any (assignee_ids);
  return old;
end $$;

------------------------------------------------------------------------------------------------------------
-- task_assigned: each newly added assignee, except the person making the change
------------------------------------------------------------------------------------------------------------
create or replace function public.notify_task_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, project_id, task_id, type, message)
  select a, new.project_id, new.id, 'task_assigned',
         public.actor_name(new.project_id) || ' assigned you "' || new.title || '"'
  from unnest(new.assignee_ids) a
  where a is distinct from public.requesting_user_id()
    and (tg_op = 'INSERT' or not (a = any (old.assignee_ids)));
  return new;
end $$;

drop trigger if exists tasks_notify_assigned on public.tasks;
create trigger tasks_notify_assigned after insert or update of assignee_ids on public.tasks
for each row execute function public.notify_task_assigned();

-- comment_added: the task's creator and every assignee, never the commenter
create or replace function public.notify_comment_added() returns trigger
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = new.task_id;
  insert into public.notifications (user_id, project_id, task_id, type, message)
  select distinct r, t.project_id, t.id, 'comment_added', new.user_name || ' commented on "' || t.title || '"'
  from unnest(array[t.created_by] || t.assignee_ids) r
  where r is not null and r is distinct from new.user_id;
  return new;
end $$;

------------------------------------------------------------------------------------------------------------
-- Daily reminders (same as 0005, but every assignee gets the task reminder; the creator if nobody is assigned)
------------------------------------------------------------------------------------------------------------
create or replace function public.create_due_reminders(
  p_today date default (now() at time zone 'Australia/Sydney')::date
) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with candidates as (
    select u.user_id, t.project_id, t.id as task_id,
           case when t.due_date < p_today then 'task_overdue' else 'task_due_soon' end as type,
           case when t.due_date < p_today then '"' || t.title || '" is overdue'
                when t.due_date = p_today then '"' || t.title || '" is due today'
                else '"' || t.title || '" is due tomorrow' end as message
    from public.tasks t
    cross join lateral unnest(
      case when cardinality(t.assignee_ids) > 0 then t.assignee_ids else array[t.created_by] end
    ) as u(user_id)
    where t.status <> 'done' and t.due_date is not null and t.due_date <= p_today + 1
    union all
    -- projects due within 2 days: every member
    select m.user_id, p.id, null::bigint, 'project_due_soon',
           '"' || coalesce(p.project_name, 'Your project') || '" is due ' ||
           case p.due_date - p_today when 0 then 'today' when 1 then 'tomorrow' else 'in 2 days' end
    from public.projects p
    join public.project_members m on m.project_id = p.id
    where p.due_date between p_today and p_today + 2
  )
  insert into public.notifications (user_id, project_id, task_id, type, message, dedupe_key)
  select user_id, project_id, task_id, type, message,
         type || ':' || coalesce(task_id, project_id) || ':' || user_id || ':' || p_today
  from candidates
  on conflict (dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.create_due_reminders(date) from public, anon, authenticated;
grant execute on function public.create_due_reminders(date) to service_role;

------------------------------------------------------------------------------------------------------------
-- Only the task's creator changes what it says, now including who it is assigned to (was assignee_id in 0015).
------------------------------------------------------------------------------------------------------------
create or replace function public.check_task_update() returns trigger
language plpgsql as $$
begin
  if (new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.priority is distinct from old.priority
      or new.due_date is distinct from old.due_date
      or new.assignee_ids is distinct from old.assignee_ids)
     and old.created_by is distinct from public.requesting_user_id()
     and public.requesting_user_id() is not null  -- admin / SQL editor sessions are not restricted
     and pg_trigger_depth() = 1                   -- updates made by other triggers (e.g. unassigning a removed member)
  then
    raise exception 'Only the person who created this task can edit it' using errcode = '42501';
  end if;
  return new;
end $$;

revoke update on public.tasks from anon, authenticated;
grant update (title, description, status, priority, due_date, assignee_ids, position) on public.tasks to anon, authenticated;

notify pgrst, 'reload schema';
