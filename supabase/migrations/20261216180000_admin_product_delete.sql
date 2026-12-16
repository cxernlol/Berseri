create or replace function public.admin_delete_product(p_product_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products%rowtype;
begin
  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then return null; end if;

  if exists (
    select 1
    from public.order_items as item
    join public.orders as customer_order on customer_order.id = item.order_id
    where item.product_id = p_product_id
      and customer_order.status in ('pending_confirmation', 'confirmed', 'preparing')
  ) then
    raise exception 'Produk masih digunakan pesanan aktif.';
  end if;

  delete from public.products where id = p_product.id;
  return v_product.image_url;
end;
$$;

revoke all on function public.admin_delete_product(text) from public, anon, authenticated;
grant execute on function public.admin_delete_product(text) to service_role;
