create or replace function public.search_products_ranked(
  p_query text,
  p_category text default 'Semua',
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_sort text default 'terlaris',
  p_limit integer default 24,
  p_offset integer default 0
) returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with filtered as (
    select p.*
    from public.products p
    where p.is_active
      and (p_category = 'Semua' or p.categories @> array[p_category])
      and (p_min_price is null or p.price >= p_min_price)
      and (p_max_price is null or p.price <= p_max_price)
      and (nullif(trim(p_query), '') is null or p.name ilike '%' || trim(p_query) || '%' or p.slug ilike '%' || trim(p_query) || '%')
  ),
  ranked as (
    select f.*,
      case
        when lower(f.name) = lower(trim(p_query)) then 0
        when lower(f.name) like lower(trim(p_query)) || '%' then 1
        when lower(f.slug) = lower(trim(p_query)) then 2
        when lower(f.slug) like lower(trim(p_query)) || '%' then 3
        else 4
      end as rank
    from filtered f
  ),
  sorted as (
    select *
    from ranked
    order by
      rank asc,
      case when p_sort = 'termurah' then price end asc,
      case when p_sort = 'termahal' then price end desc,
      case when p_sort = 'rating' then rating end desc,
      case when p_sort = 'terlaris' then review_count end desc,
      created_at asc,
      id asc
  )
  select jsonb_build_object(
    'count', (select count(*) from filtered),
    'products', coalesce(jsonb_agg(to_jsonb(sorted) - 'created_at' - 'is_active') filter (where sorted.id is not null), '[]'::jsonb)
  )
  from (select * from sorted limit greatest(1, p_limit) offset greatest(0, p_offset)) sorted;
$$;

revoke all on function public.search_products_ranked(text, text, numeric, numeric, text, integer, integer) from public, anon, authenticated;
grant execute on function public.search_products_ranked(text, text, numeric, numeric, text, integer, integer) to anon, authenticated;
