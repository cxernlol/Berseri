create or replace function public.escape_like(value text)
returns text
language sql
immutable
set search_path = public
as $$
  select replace(replace(replace(coalesce(value, ''), '\', '\\'), '%', '\%'), '_', '\_');
$$;

create or replace function public.normalize_catalog_search(value text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  result text := lower(coalesce(value, ''));
  alias record;
begin
  result := replace(result, 'bouquet mawar rossa romantis', 'romantis merah mawar buket');
  result := replace(result, 'romantic red rose bouquet', 'romantis merah mawar buket');
  result := replace(result, 'buket tulip pastel dreamy', 'impian pastel tulip buket');
  result := replace(result, 'dreamy pastel tulip bouquet', 'impian pastel tulip buket');
  result := replace(result, 'bouquet sunflower ceria', 'ceria bunga matahari buket');
  result := replace(result, 'cheerful sunflower bouquet', 'ceria bunga matahari buket');
  result := replace(result, 'buket mawar putih duka', 'putih mawar duka buket');
  result := replace(result, 'white rose sympathy bouquet', 'putih mawar duka buket');
  result := replace(result, 'bouquet mix pastel romantis', 'romantis campuran pastel buket');
  result := replace(result, 'romantic pastel mix bouquet', 'romantis campuran pastel buket');
  for alias in
    select * from (values
      ('bouquet', 'buket'), ('flower', 'bunga'), ('flowers', 'bunga'),
      ('rose', 'mawar'), ('roses', 'mawar'), ('rossa', 'mawar'),
      ('sunflower', 'bunga matahari'), ('romantic', 'romantis'),
      ('cheerful', 'ceria'), ('dreamy', 'impian'), ('white', 'putih'),
      ('red', 'merah'), ('mix', 'campuran')
    ) as aliases(source, target)
  loop
    result := regexp_replace(result, '\m' || alias.source || '\M', alias.target, 'g');
  end loop;
  return regexp_replace(result, '[^a-z0-9]+', ' ', 'g');
end;
$$;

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
  with normalized as (
    select normalize_catalog_search(p_query) as query,
           lower(trim(coalesce(p_query, ''))) as raw_query
  ),
  terms as (
    select term
    from normalized, regexp_split_to_table(query, '\s+') term
    where term <> ''
  ),
  filtered as (
    select p.*
    from public.products p, normalized n
    where p.is_active
      and (p_category = 'Semua' or p.categories @> array[p_category])
      and (p_min_price is null or p.price >= p_min_price)
      and (p_max_price is null or p.price <= p_max_price)
      and (
        nullif(trim(p_query), '') is null
        or (
          n.query <> ''
          and (select bool_and(
            normalize_catalog_search(p.name) like '%' || term || '%'
            or normalize_catalog_search(p.slug) like '%' || term || '%'
            or normalize_catalog_search(p.description) like '%' || term || '%'
            or normalize_catalog_search(p.flower_meaning) like '%' || term || '%'
            or normalize_catalog_search(p.label) like '%' || term || '%'
            or normalize_catalog_search(coalesce(p.categories::text, '')) like '%' || term || '%'
            or normalize_catalog_search(coalesce(p.package_contents::text, '')) like '%' || term || '%'
            or normalize_catalog_search(coalesce(p.customization_options::text, '')) like '%' || term || '%'
            or normalize_catalog_search(coalesce(p.reviews::text, '')) like '%' || term || '%'
          ) from terms)
          or lower(p.name) like '%' || escape_like(n.raw_query) || '%' escape '\'
          or lower(p.slug) like '%' || escape_like(n.raw_query) || '%' escape '\'
        )
      )
  ),
  ranked as (
    select f.*,
      case
        when normalize_catalog_search(f.name) = (select query from normalized) then 0
        when normalize_catalog_search(f.name) like (select query from normalized) || '%' then 1
        when normalize_catalog_search(f.slug) = (select query from normalized) then 2
        when normalize_catalog_search(f.slug) like (select query from normalized) || '%' then 3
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
  from (
    select * from sorted
    limit least(greatest(1, p_limit), 48)
    offset least(greatest(0, p_offset), 100000)
  ) sorted;
$$;

revoke all on function public.escape_like(text) from public, anon, authenticated;
grant execute on function public.escape_like(text) to anon, authenticated;
revoke all on function public.normalize_catalog_search(text) from public, anon, authenticated;
grant execute on function public.normalize_catalog_search(text) to anon, authenticated;
revoke all on function public.search_products_ranked(text, text, numeric, numeric, text, integer, integer) from public, anon, authenticated;
grant execute on function public.search_products_ranked(text, text, numeric, numeric, text, integer, integer) to anon, authenticated;

drop index if exists public.products_slug_idx;
create index if not exists products_name_normalized_trgm_idx
  on public.products using gin(normalize_catalog_search(name) gin_trgm_ops);
create index if not exists products_slug_normalized_trgm_idx
  on public.products using gin(normalize_catalog_search(slug) gin_trgm_ops);
