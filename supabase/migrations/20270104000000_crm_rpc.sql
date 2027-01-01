drop function if exists public.admin_get_guest_crm_orders(text, integer, integer);

create or replace function public.admin_get_guest_crm_orders(
  p_guest_key text,
  p_page integer default 1,
  p_page_size integer default 50
)
returns table (
  order_number text,
  status text,
  payment_status text,
  total_amount numeric,
  created_at timestamptz,
  total_count bigint
)
language sql
security definer
set search_path = public
as $$
  with matching as (
    select o.id, o.order_number, o.status, o.payment_status, o.total_amount, o.created_at
    from public.orders o
    where o.customer_id is null
      and (
        case
          when regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g') <> ''
            then regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g')
          else lower(trim(coalesce(o.customer_email_snapshot, '')))
        end
      ) = (
        case
          when coalesce(p_guest_key, '') like '%@%'
            then lower(trim(coalesce(p_guest_key, '')))
          else regexp_replace(coalesce(p_guest_key, ''), '\D', '', 'g')
        end
      )
  ),
  paged as (
    select m.*, count(*) over() as total_count
    from matching m
    order by m.created_at desc, m.id desc
    limit least(greatest(coalesce(p_page_size, 50), 1), 50)
    offset greatest((greatest(coalesce(p_page, 1), 1) - 1) * least(greatest(coalesce(p_page_size, 50), 1), 50), 0)
  )
  select p.order_number, p.status, p.payment_status, p.total_amount, p.created_at, p.total_count
  from paged p;
$$;

create or replace function public.admin_get_customer_crm_totals()
returns table (
  customer_id uuid,
  total_spent numeric,
  last_order_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    o.customer_id,
    coalesce(sum(o.total_amount) filter (where o.payment_status = 'paid' and o.status <> 'cancelled'), 0),
    max(o.created_at)
  from public.orders o
  where o.customer_id is not null
  group by o.customer_id;
$$;

create or replace function public.admin_get_guest_crm_totals()
returns table (
  phone_key text,
  name text,
  email text,
  phone text,
  created_at timestamptz,
  last_order_at timestamptz,
  order_count bigint,
  total_spent numeric
)
language sql
security definer
set search_path = public
as $$
  with normalized as (
    select
      case
        when regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g') <> ''
          then regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g')
        else lower(trim(coalesce(o.customer_email_snapshot, '')))
      end as phone_key,
      o.customer_name_snapshot as name,
      o.customer_email_snapshot as email,
      o.customer_phone_snapshot as phone,
      o.total_amount,
      o.status,
      o.payment_status,
      o.created_at
    from public.orders o
    where o.customer_id is null
  ),
  grouped as (
    select
      n.phone_key,
      (array_agg(n.name order by n.created_at desc) filter (where n.name is not null))[1] as name,
      (array_agg(n.email order by n.created_at desc) filter (where n.email is not null))[1] as email,
      (array_agg(n.phone order by n.created_at desc) filter (where n.phone is not null))[1] as phone,
      min(n.created_at) as created_at,
      max(n.created_at) as last_order_at,
      count(*) as order_count,
      coalesce(sum(n.total_amount) filter (where n.payment_status = 'paid' and n.status <> 'cancelled'), 0) as total_spent
    from normalized n
    where n.phone_key <> ''
    group by n.phone_key
  )
  select g.phone_key, g.name, g.email, g.phone, g.created_at, g.last_order_at, g.order_count, g.total_spent
  from grouped g;
$$;

create or replace function public.admin_get_guest_crm_count(p_guest_key text)
returns bigint
language sql
security definer
set search_path = public
as $$
  select count(*)
  from public.orders o
  where o.customer_id is null
    and (
      case
        when regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g') <> ''
          then regexp_replace(coalesce(o.customer_phone_snapshot, ''), '\D', '', 'g')
        else lower(trim(coalesce(o.customer_email_snapshot, '')))
      end
    ) = (
      case
        when coalesce(p_guest_key, '') like '%@%'
          then lower(trim(coalesce(p_guest_key, '')))
        else regexp_replace(coalesce(p_guest_key, ''), '\D', '', 'g')
      end
    );
$$;

revoke all on function public.admin_get_guest_crm_orders(text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_get_customer_crm_totals() from public, anon, authenticated;
revoke all on function public.admin_get_guest_crm_totals() from public, anon, authenticated;
revoke all on function public.admin_get_guest_crm_count(text) from public, anon, authenticated;
grant execute on function public.admin_get_guest_crm_orders(text, integer, integer) to service_role;
grant execute on function public.admin_get_customer_crm_totals() to service_role;
grant execute on function public.admin_get_guest_crm_totals() to service_role;
grant execute on function public.admin_get_guest_crm_count(text) to service_role;
