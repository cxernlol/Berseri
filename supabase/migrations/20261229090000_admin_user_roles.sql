alter table public.admin_users
  add column if not exists is_primary_admin boolean not null default false;

with first_admin as (
  select email
  from public.admin_users
  order by created_at asc, lower(email) asc
  limit 1
)
update public.admin_users a
set is_primary_admin = true
from first_admin
where a.email = first_admin.email
  and not exists (select 1 from public.admin_users where is_primary_admin);

create unique index if not exists admin_users_single_primary
  on public.admin_users (is_primary_admin)
  where is_primary_admin;
