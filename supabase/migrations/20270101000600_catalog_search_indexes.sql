create extension if not exists pg_trgm;

create index if not exists products_active_created_idx
  on public.products(is_active, created_at);

create index if not exists products_slug_idx
  on public.products(slug);

create index if not exists products_categories_idx
  on public.products using gin(categories);

create index if not exists products_price_idx
  on public.products(price);

create index if not exists products_name_trgm_idx
  on public.products using gin(name gin_trgm_ops);

create index if not exists products_slug_trgm_idx
  on public.products using gin(slug gin_trgm_ops);
