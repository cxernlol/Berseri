-- Notes (public read)
create table if not exists notes (
  id bigint primary key generated always as identity,
  title text not null
);

insert into notes (title)
select v from (values
  ('Today I created a Supabase project.'),
  ('I added some data and queried it from Next.js.'),
  ('It was awesome!')
) as t(v)
where not exists (select 1 from notes);

alter table notes enable row level security;

drop policy if exists "public can read notes" on public.notes;
create policy "public can read notes"
on public.notes
for select to anon
using (true);

-- Admin users (master key). RLS on with no policies: only the service role can read/write.
create table if not exists admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table admin_users enable row level security;

-- Login history (users can access only their own events).
create table if not exists public.user_logins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('email', 'google')),
  logged_in_at timestamptz not null default now()
);

alter table public.user_logins enable row level security;

drop policy if exists "users can read own login history" on public.user_logins;
create policy "users can read own login history"
on public.user_logins for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "users can record own login" on public.user_logins;
create policy "users can record own login"
on public.user_logins for insert to authenticated
with check (auth.uid() = user_id and logged_in_at = now());

revoke all on public.user_logins from public, anon, authenticated;
grant select, insert on public.user_logins to authenticated;
