insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_current_user_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_current_user_store_admin() from public, anon;
grant execute on function public.is_current_user_store_admin() to authenticated;

drop policy if exists "Store admins can read product images" on storage.objects;
create policy "Store admins can read product images" on storage.objects
for select to authenticated
using (bucket_id = 'product-images' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can upload product images" on storage.objects;
create policy "Store admins can upload product images" on storage.objects
for insert to authenticated
with check (bucket_id = 'product-images' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can update product images" on storage.objects;
create policy "Store admins can update product images" on storage.objects
for update to authenticated
using (bucket_id = 'product-images' and (select public.is_current_user_store_admin()))
with check (bucket_id = 'product-images' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can delete product images" on storage.objects;
create policy "Store admins can delete product images" on storage.objects
for delete to authenticated
using (bucket_id = 'product-images' and (select public.is_current_user_store_admin()));
