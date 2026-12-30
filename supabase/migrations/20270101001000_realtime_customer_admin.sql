do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'customers'
  ) then
    alter publication supabase_realtime add table public.customers;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'admin_users'
  ) then
    alter publication supabase_realtime add table public.admin_users;
  end if;
end;
$$;

drop policy if exists "Store admins can read customers for realtime" on public.customers;
create policy "Store admins can read customers for realtime"
on public.customers for select to authenticated
using ((select public.is_current_user_store_admin()));

drop policy if exists "Store admins can read admin users for realtime" on public.admin_users;
create policy "Store admins can read admin users for realtime"
on public.admin_users for select to authenticated
using ((select public.is_current_user_store_admin()));
