create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  changed_at timestamptz not null default now()
);

create index if not exists order_status_history_order_idx
  on public.order_status_history(order_id, changed_at);

insert into public.order_status_history(order_id, status, changed_at)
select id, status, created_at
from public.orders
where not exists (
  select 1 from public.order_status_history history
  where history.order_id = orders.id
);

alter table public.order_status_history enable row level security;
revoke all on public.order_status_history from public, anon, authenticated;
grant select on public.order_status_history to authenticated;

drop policy if exists "users can read own order status history" on public.order_status_history;
create policy "users can read own order status history"
on public.order_status_history for select to authenticated
using (
  exists (
    select 1 from public.orders
    where orders.id = order_status_history.order_id
      and orders.user_id = auth.uid()
  )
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

  insert into public.order_status_history(order_id, status, changed_at)
    select p_order_id, v_order.status, v_order.created_at
    where not exists (
      select 1 from public.order_status_history history
      where history.order_id = p_order_id
    );
  insert into public.order_status_history(order_id, status)
    values (p_order_id, p_status);
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_order_status(uuid, text) to service_role;
