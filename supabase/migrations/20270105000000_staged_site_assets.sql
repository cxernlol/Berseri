create table if not exists public.site_asset_uploads (
  path text primary key,
  created_at timestamptz not null default now()
);

create index if not exists site_asset_uploads_created_at_idx on public.site_asset_uploads (created_at);

alter table public.site_asset_uploads enable row level security;

revoke all on table public.site_asset_uploads from public, anon, authenticated;
grant select, insert, update, delete on table public.site_asset_uploads to service_role;
