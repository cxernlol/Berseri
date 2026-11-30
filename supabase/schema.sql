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
