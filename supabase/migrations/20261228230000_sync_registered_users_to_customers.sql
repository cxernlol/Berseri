alter table public.customers
  alter column phone drop not null,
  alter column phone_normalized drop not null;

with ranked_customers as (
  select id,
         first_value(id) over (partition by auth_user_id order by created_at, id) as canonical_id,
         row_number() over (partition by auth_user_id order by created_at, id) as position
  from public.customers
  where auth_user_id is not null
)
update public.orders o
set customer_id = ranked_customers.canonical_id
from ranked_customers
where o.customer_id = ranked_customers.id and ranked_customers.position > 1;

with ranked_customers as (
  select id, row_number() over (partition by auth_user_id order by created_at, id) as position
  from public.customers
  where auth_user_id is not null
)
delete from public.customers c
using ranked_customers
where c.id = ranked_customers.id and ranked_customers.position > 1;

create unique index if not exists customers_auth_user_id_unique
  on public.customers(auth_user_id) where auth_user_id is not null;

create or replace function public.sync_registered_user_customer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if new.email is null then
    return new;
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1)
  );

  update public.customers
  set full_name = v_name, email = new.email, updated_at = now()
  where auth_user_id = new.id;

  insert into public.customers (auth_user_id, full_name, phone, phone_normalized, email)
  values (new.id, v_name, null, null, new.email)
  on conflict (auth_user_id) where auth_user_id is not null do update
    set full_name = excluded.full_name, email = excluded.email, updated_at = now();

  return new;
end;
$$;

revoke all on function public.sync_registered_user_customer() from public, anon, authenticated;
drop trigger if exists sync_registered_user_customer on auth.users;
create trigger sync_registered_user_customer
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.sync_registered_user_customer();

insert into public.customers (auth_user_id, full_name, phone, phone_normalized, email)
select u.id,
       coalesce(nullif(trim(u.raw_user_meta_data ->> 'username'), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), nullif(trim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1)),
       null, null, u.email
from auth.users u
where u.email is not null
  and not exists (select 1 from public.customers c where c.auth_user_id = u.id);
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

  if p_user_id is not null then
    update public.customers
    set full_name = trim(p_customer_name),
        phone = trim(p_phone),
        phone_normalized = v_phone_normalized,
        email = coalesce(nullif(trim(coalesce(p_email, '')), ''), customers.email),
        updated_at = now()
    where auth_user_id = p_user_id
    returning id into v_customer_id;

    if v_customer_id is null then
      insert into public.customers (auth_user_id, full_name, phone, phone_normalized, email)
      values (p_user_id, trim(p_customer_name), trim(p_phone), v_phone_normalized, nullif(trim(coalesce(p_email, '')), ''))
      on conflict (phone_normalized) do update set
        full_name = excluded.full_name,
        phone = excluded.phone,
        email = coalesce(excluded.email, customers.email),
        auth_user_id = coalesce(customers.auth_user_id, excluded.auth_user_id),
        updated_at = now()
      returning id into v_customer_id;
    end if;
  end if;

  v_order_id := gen_random_uuid();
  v_order_number := 'KB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.orders (
    id, order_number, customer_id, user_id, customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot,
    payment_method, subtotal, discount_amount, total_amount, delivery_address, delivery_city, delivery_postal_code,
    delivery_date, delivery_time, notes
  ) values (
    v_order_id, v_order_number, v_customer_id, p_user_id, trim(p_customer_name), trim(p_phone), nullif(trim(coalesce(p_email, '')), ''),
    p_payment_method, v_subtotal, v_discount_amount, v_total, nullif(trim(coalesce(p_delivery_address, '')), ''),
    nullif(trim(coalesce(p_delivery_city, '')), ''), nullif(trim(coalesce(p_delivery_postal_code, '')), ''),
    p_delivery_date, nullif(trim(coalesce(p_delivery_time, '')), ''), nullif(trim(coalesce(p_notes, '')), '')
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
