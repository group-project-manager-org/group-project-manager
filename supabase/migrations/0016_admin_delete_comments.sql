-- 0016_admin_delete_comments.sql: the project's owner and admins can delete anyone's comment.
-- Idempotent. Run after 0011_admins_anon_polls_folder_rename.sql.

drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete
  using (
    user_id = public.requesting_user_id()
    or exists (select 1 from public.tasks t where t.id = task_id and public.is_project_admin(t.project_id))
  );

-- Make the API (PostgREST) see the changes straight away.
notify pgrst, 'reload schema';
