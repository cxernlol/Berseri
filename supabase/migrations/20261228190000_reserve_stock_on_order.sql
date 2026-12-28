create or replace function public.create_store_order(
  p_user_id uuid,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_delivery_address text,
  p_delivery_city text,
  p_delivery_postal_code text,
  p_delivery_date date,
  p_delivery_time text,
  p_payment_method text,
  p_notes text,
  p_discount_code text,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_phone_normalized text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_subtotal integer := 0;
  v_discount_percentage integer := 0;
  v_discount_amount integer := 0;
  v_total integer;
begin
  if length(trim(coalesce(p_customer_name, ''))) not between 2 and 120 then
    raise exception 'Nama pelanggan tidak valid';
  end if;
  v_phone_normalized := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(v_phone_normalized) < 8 or length(v_phone_normalized) > 20 then
    raise exception 'Nomor WhatsApp tidak valid';
  end if;
  if p_email is not null and length(trim(p_email)) > 254 then
    raise exception 'Email terlalu panjang';
  end if;
  if p_payment_method not in ('transfer_bank', 'qris', 'cod', 'kartu_kredit') then
    raise exception 'Metode pembayaran tidak valid';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Daftar produk tidak valid';
  end if;
  if p_discount_code is not null then
    v_discount_percentage := case upper(trim(p_discount_code))
      when 'KEMBANG10' then 10
      when 'WISUDA20' then 20
      when 'NEWUSER' then 15
      else null
    end;
    if v_discount_percentage is null then
      raise exception 'Kode diskon tidak valid';
    end if;
  end if;

  -- Lock and reserve in product-id order to avoid overselling and lock-order
  -- deadlocks when concurrent checkouts contain several tracked products.
  for v_item in
    select value from jsonb_array_elements(p_items) order by value->>'product_id'
  loop
    if coalesce(v_item->>'quantity', '') !~ '^[1-9][0-9]{0,2}$' then
      raise exception 'Jumlah produk tidak valid';
    end if;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity > 99 then raise exception 'Jumlah produk melebihi batas'; end if;
    select * into v_product
      from public.products
      where id = v_item->>'product_id' and is_active
      for update;
    if not found then raise exception 'Produk tidak ditemukan atau sudah nonaktif'; end if;
    if v_product.stock_tracked then
      if v_product.stock_quantity < v_quantity then
        raise exception 'Stok produk % tidak mencukupi', v_product.name;
      end if;
      update public.products
        set stock_quantity = stock_quantity - v_quantity, updated_at = now()
        where id = v_product.id;
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_quantity);
  end loop;

  v_discount_amount := round(v_subtotal * v_discount_percentage / 100.0)::integer;
  v_total := greatest(0, v_subtotal - v_discount_amount);

  insert into public.customers (auth_user_id, full_name, phone, phone_normalized, email)
  values (p_user_id, trim(p_customer_name), trim(p_phone), v_phone_normalized, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone_normalized) do update set
    full_name = excluded.full_name,
    phone = excluded.phone,
    email = coalesce(excluded.email, customers.email),
    auth_user_id = coalesce(excluded.auth_user_id, customers.auth_user_id),
    updated_at = now()
  returning id into v_customer_id;

  v_order_id := gen_random_uuid();
  v_order_number := 'KB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.orders (
    id, order_number, customer_id, user_id, payment_method, subtotal, discount_amount, total_amount,
    delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes
  ) values (
    v_order_id, v_order_number, v_customer_id, p_user_id, p_payment_method, v_subtotal, v_discount_amount, v_total,
    nullif(trim(coalesce(p_delivery_address, '')), ''), nullif(trim(coalesce(p_delivery_city, '')), ''),
    nullif(trim(coalesce(p_delivery_postal_code, '')), ''), p_delivery_date,
    nullif(trim(coalesce(p_delivery_time, '')), ''), nullif(trim(coalesce(p_notes, '')), '')
  );

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product from public.products where id = v_item->>'product_id' and is_active;
    insert into public.order_items (
      order_id, product_id, product_name, product_slug, product_image_url,
      unit_price, quantity, line_total, customizations, note, stock_reserved
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.slug, v_product.image_url,
      v_product.price, v_quantity, v_product.price * v_quantity,
      case when jsonb_typeof(v_item->'customizations') = 'object' then v_item->'customizations' else '{}'::jsonb end,
      nullif(trim(coalesce(v_item->>'note', '')), ''), v_product.stock_tracked
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_amount', v_discount_amount,
    'total_amount', v_total,
    'status', 'pending_confirmation',
    'payment_status', 'unpaid'
  );
end;
$$;

revoke all on function public.create_store_order(uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_store_order(uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) to service_role;

create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_product public.products%rowtype;
begin
  if p_status not in ('pending_confirmation', 'confirmed', 'preparing', 'completed', 'cancelled') then
    raise exception 'Status pesanan tidak valid';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if v_order.status = p_status then return; end if;
  if v_order.status in ('completed', 'cancelled') then raise exception 'Pesanan sudah berakhir'; end if;
  if (v_order.status = 'pending_confirmation' and p_status not in ('confirmed', 'cancelled'))
    or (v_order.status = 'confirmed' and p_status not in ('preparing', 'cancelled'))
    or (v_order.status = 'preparing' and p_status not in ('completed', 'cancelled')) then
    raise exception 'Perubahan status pesanan tidak valid';
  end if;

  -- New orders reserve tracked stock during checkout. Reserve here only for
  -- older order items that were created before this migration.
  if p_status = 'confirmed' then
    for v_item in select * from public.order_items where order_id = p_order_id and not stock_reserved order by id for update
    loop
      if v_item.product_id is null then raise exception 'Produk pesanan tidak tersedia'; end if;
      select * into v_product from public.products where id = v_item.product_id for update;
      if v_product.stock_tracked then
        update public.products
          set stock_quantity = stock_quantity - v_item.quantity, updated_at = now()
          where id = v_product.id and stock_quantity >= v_item.quantity;
        if not found then raise exception 'Stok % tidak mencukupi', v_product.name; end if;
        update public.order_items set stock_reserved = true where id = v_item.id;
      end if;
    end loop;
  elsif p_status = 'cancelled' then
    for v_item in select * from public.order_items where order_id = p_order_id and stock_reserved order by id for update
    loop
      update public.products set stock_quantity = stock_quantity + v_item.quantity, updated_at = now()
        where id = v_item.product_id;
      update public.order_items set stock_reserved = false where id = v_item.id;
    end loop;
  end if;

  update public.orders
  set status = p_status,
      payment_status = case
        when p_status = 'cancelled' and payment_status = 'unpaid' then 'failed'
        else payment_status
      end,
      updated_at = now()
  where id = p_order_id;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_order_status(uuid, text) to service_role;

alter table public.orders
  add column if not exists payment_expires_at timestamptz;

alter table public.orders
  drop constraint if exists orders_payment_status_check;
alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('unpaid', 'paid', 'refunded', 'failed'));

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
  if p_payment_status = 'paid' and v_order.payment_status = 'unpaid' and v_order.status <> 'cancelled' then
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
