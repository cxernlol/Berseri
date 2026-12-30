create extension if not exists pg_trgm;

create index if not exists orders_number_trgm_idx
  on public.orders using gin(order_number gin_trgm_ops);

create index if not exists orders_status_created_idx
  on public.orders(status, created_at desc);

create index if not exists orders_payment_created_idx
  on public.orders(payment_status, created_at desc);

create index if not exists orders_name_trgm_idx
  on public.orders using gin(customer_name_snapshot gin_trgm_ops);

create index if not exists orders_phone_trgm_idx
  on public.orders using gin(customer_phone_snapshot gin_trgm_ops);

create index if not exists orders_email_trgm_idx
  on public.orders using gin(customer_email_snapshot gin_trgm_ops);
