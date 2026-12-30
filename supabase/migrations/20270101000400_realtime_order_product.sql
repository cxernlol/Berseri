do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'customers'
  ) then
    alter publication supabase_realtime add table public.customers;
    alter table public.customers replica identity full;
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

drop policy if exists "Store admins can read orders for realtime" on public.orders;
create policy "Store admins can read orders for realtime"
on public.orders for select to authenticated
using ((select public.is_current_user_store_admin()));

drop policy if exists "Store admins can read products for realtime" on public.products;
create policy "Store admins can read products for realtime"
on public.products for select to authenticated
using ((select public.is_current_user_store_admin()));

drop policy if exists "Store admins can read customers for realtime" on public.customers;
create policy "Store admins can read customers for realtime"
on public.customers for select to authenticated
using ((select public.is_current_user_store_admin()));

drop policy if exists "Store admins can read admin users for realtime" on public.admin_users;
create policy "Store admins can read admin users for realtime"
on public.admin_users for select to authenticated
using ((select public.is_current_user_store_admin()));
