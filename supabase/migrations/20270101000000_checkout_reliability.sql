-- New online orders expire even when payment creation never completes.
-- Correct the existing delete RPC and keep its product lock shared with checkout.
create or replace function public.admin_delete_product(p_product_id text)
returns text language plpgsql security definer set search_path = public as $$
declare v_product public.products%rowtype;
begin
  select * into v_product from public.products where id = p_product_id for update;
  if not found then return null; end if;
  if exists (
    select 1 from public.order_items item join public.orders customer_order on customer_order.id = item.order_id
    where item.product_id = p_product_id and customer_order.status in ('pending_confirmation', 'confirmed', 'preparing')
  ) then raise exception 'Produk masih digunakan pesanan aktif.'; end if;
  delete from public.products where id = p_product_id;
  return coalesce(v_product.image_url, '');
end;
$$;
revoke all on function public.admin_delete_product(text) from public, anon, authenticated;
grant execute on function public.admin_delete_product(text) to service_role;

create or replace function public.set_online_order_expiry()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.payment_method = 'cod' then raise exception 'Metode pembayaran tidak valid'; end if;
  new.payment_expires_at := now() + interval '2 hours';
  return new;
end;
$$;
drop trigger if exists set_online_order_expiry on public.orders;
create trigger set_online_order_expiry before insert on public.orders
for each row execute function public.set_online_order_expiry();

create table if not exists public.checkout_attempts (
  id uuid primary key,
  user_id uuid,
  order_id uuid not null references public.orders(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.checkout_attempts enable row level security;
revoke all on public.checkout_attempts from public, anon, authenticated;
grant all on public.checkout_attempts to service_role;

create or replace function public.create_store_order_once(
  p_attempt_id uuid, p_user_id uuid, p_customer_name text, p_phone text, p_email text,
  p_delivery_address text, p_delivery_city text, p_delivery_postal_code text,
  p_delivery_date date, p_delivery_time text, p_payment_method text, p_notes text,
  p_discount_code text, p_items jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_attempt public.checkout_attempts%rowtype;
  v_result jsonb;
  v_order public.orders%rowtype;
begin
  if p_attempt_id is null then raise exception 'Permintaan tidak valid'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_attempt_id::text, 0));
  select * into v_attempt from public.checkout_attempts where id = p_attempt_id;
  if found then
    if v_attempt.user_id is distinct from p_user_id then raise exception 'Permintaan tidak valid'; end if;
    select * into strict v_order from public.orders where id = v_attempt.order_id;
    return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number,
      'subtotal', v_order.subtotal, 'discount_amount', v_order.discount_amount,
      'total_amount', v_order.total_amount, 'status', v_order.status,
      'payment_status', v_order.payment_status);
  end if;
  v_result := public.create_store_order(p_user_id, p_customer_name, p_phone, p_email,
    p_delivery_address, p_delivery_city, p_delivery_postal_code, p_delivery_date,
    p_delivery_time, p_payment_method, p_notes, p_discount_code, p_items);
  insert into public.checkout_attempts(id, user_id, order_id)
    values (p_attempt_id, p_user_id, (v_result->>'id')::uuid);
  return v_result;
end;
$$;
revoke all on function public.create_store_order_once(uuid, uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_store_order_once(uuid, uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) to service_role;

alter table public.orders add column if not exists payment_checked_at timestamptz;
create index if not exists orders_payment_reconcile_idx on public.orders(payment_expires_at)
  where payment_status in ('unpaid', 'failed');

create or replace function public.admin_apply_midtrans_payment_status(p_order_id uuid, p_payment_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if p_payment_status not in ('paid', 'failed') then
    raise exception 'Status pembayaran Midtrans tidak valid';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;

  -- Locking the order serializes duplicate and out-of-order notifications.
  if p_payment_status = 'paid' and v_order.status = 'cancelled' and v_order.payment_status in ('unpaid', 'failed') then
    -- Keep the cancellation and released stock; the shop must review/refund the payment.
    update public.orders set payment_status = 'paid', updated_at = now() where id = p_order_id;
  elsif p_payment_status = 'paid' and v_order.payment_status = 'unpaid' and v_order.status <> 'cancelled' then
    update public.orders set payment_status = 'paid', updated_at = now() where id = p_order_id;
    if v_order.status = 'pending_confirmation' then
      perform public.admin_update_order_status(p_order_id, 'confirmed');
    end if;
  elsif p_payment_status = 'failed' and v_order.payment_status = 'unpaid' then
    if v_order.status in ('pending_confirmation', 'confirmed') then
      perform public.admin_update_order_status(p_order_id, 'cancelled');
    end if;
    update public.orders set payment_status = 'failed', updated_at = now() where id = p_order_id;
  end if;
end;
$$;


revoke all on function public.admin_apply_midtrans_payment_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_apply_midtrans_payment_status(uuid, text) to service_role;

-- Cancelled orders need a manual refund review, not a normal confirmation email.
create or replace function public.queue_paid_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if new.payment_status <> 'paid' or old.payment_status = 'paid' or new.status = 'cancelled' then return new; end if;
  select coalesce(nullif(trim(new.customer_email_snapshot), ''), nullif(trim(u.email), ''))
    into v_email
    from (select 1) as anchor
    left join auth.users u on u.id = new.user_id;
  if v_email is not null and length(v_email) <= 254 and v_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    insert into public.invoice_emails (order_id, recipient)
      values (new.id, v_email) on conflict (order_id) do nothing;
  end if;
  return new;
end;
$$;
