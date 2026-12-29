create or replace function public.queue_paid_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if new.payment_status <> 'paid' or old.payment_status = 'paid' or new.status = 'cancelled' or new.user_id is null then
    return new;
  end if;
  select nullif(trim(u.email), '')
    into v_email
    from auth.users u
    where u.id = new.user_id;
  if v_email is not null and length(v_email) <= 254 and v_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    insert into public.invoice_emails (order_id, recipient)
      values (new.id, v_email) on conflict (order_id) do nothing;
  end if;
  return new;
end;
$$;

delete from public.invoice_emails queue
where queue.sent_at is null
  and exists (
    select 1 from public.orders o
    where o.id = queue.order_id and o.user_id is null
  );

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
  if p_status = 'confirmed' and v_order.status = 'pending_confirmation'
    and v_order.payment_method <> 'cod' and v_order.payment_status <> 'paid' then
    raise exception 'Pembayaran belum diterima';
  end if;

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

create or replace function public.admin_update_payment_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if p_status not in ('unpaid', 'paid') then raise exception 'Status pembayaran tidak valid'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if v_order.payment_status = p_status then return; end if;

  if p_status = 'paid' then
    if v_order.status = 'cancelled' or v_order.payment_status = 'refunded' then
      raise exception 'Status pembayaran tidak dapat diubah';
    end if;
    update public.orders set payment_status = 'paid', updated_at = now() where id = p_order_id;
    if v_order.status = 'pending_confirmation' then
      perform public.admin_update_order_status(p_order_id, 'confirmed');
    end if;
  else
    if v_order.payment_status = 'refunded'
      or (v_order.payment_status = 'paid' and v_order.status in ('confirmed', 'preparing', 'completed', 'cancelled')) then
      raise exception 'Status pembayaran tidak dapat diubah';
    end if;
    update public.orders set payment_status = 'unpaid', updated_at = now() where id = p_order_id;
  end if;
end;
$$;

revoke all on function public.admin_update_payment_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_payment_status(uuid, text) to service_role;
