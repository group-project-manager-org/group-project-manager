-- 0012_edit_polls.sql: a poll's author can edit its question and options. Idempotent. Run after 0011.
-- Edits go through one function so the question and options change together, with the same rules as
-- creating a poll (2-6 distinct options). Removing an option deletes the votes on it (FK cascade).
-- `anonymous` stays fixed: nothing here changes it.

-- Clients never update these tables directly (there are no update policies either); edits use update_poll.
revoke update on public.polls from anon, authenticated;
revoke update on public.poll_options from anon, authenticated;

-- p_option_ids[i] is the existing option to keep (renamed to p_option_names[i]), or null for a new option.
-- Existing options not listed are deleted.
create or replace function public.update_poll(
  p_poll_id bigint,
  p_question text,
  p_option_ids bigint[],
  p_option_names text[]
) returns void
language plpgsql security definer set search_path = public as $$
declare
  q text := btrim(coalesce(p_question, ''));
  n int := coalesce(array_length(p_option_names, 1), 0);
begin
  if not exists (select 1 from public.polls where id = p_poll_id and user_id = public.requesting_user_id()) then
    raise exception 'Only the poll''s author can edit it' using errcode = '42501';
  end if;
  if q = '' or length(q) > 300 then
    raise exception 'The question must be 1-300 characters' using errcode = '22023';
  end if;
  if n < 2 or n > 6 or coalesce(array_length(p_option_ids, 1), 0) <> n then
    raise exception 'A poll needs 2 to 6 options' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_option_names) x where btrim(coalesce(x, '')) = '' or length(btrim(x)) > 120) then
    raise exception 'Options must be 1-120 characters' using errcode = '22023';
  end if;
  if (select count(distinct lower(btrim(x))) from unnest(p_option_names) x) <> n then
    raise exception 'Each option must be different' using errcode = '22023';
  end if;
  -- Every kept id must be an option of this poll, listed once.
  if (select count(*) from unnest(p_option_ids) i where i is not null)
     <> (select count(distinct o.id) from public.poll_options o where o.poll_id = p_poll_id and o.id = any (p_option_ids)) then
    raise exception 'That option is not part of this poll' using errcode = '22023';
  end if;

  update public.polls set question = q where id = p_poll_id;

  delete from public.poll_options
  where poll_id = p_poll_id and not (id = any (array_remove(p_option_ids, null)));

  update public.poll_options o set option_name = btrim(t.name)
  from unnest(p_option_ids, p_option_names) as t (id, name)
  where t.id is not null and o.id = t.id and o.poll_id = p_poll_id;

  insert into public.poll_options (poll_id, option_name)
  select p_poll_id, btrim(t.name)
  from unnest(p_option_ids, p_option_names) with ordinality as t (id, name, ord)
  where t.id is null
  order by t.ord;
end $$;

revoke execute on function public.update_poll(bigint, text, bigint[], text[]) from public, anon;
grant execute on function public.update_poll(bigint, text, bigint[], text[]) to authenticated;

notify pgrst, 'reload schema';
