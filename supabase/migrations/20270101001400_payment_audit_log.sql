create table if not exists public.payment_status_audit_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  admin_email text not null,
  previous_status text not null,
  next_status text not null,
  reason text not null check (length(trim(reason)) between 3 and 300),
  created_at timestamptz not null default now()
);

alter table public.payment_status_audit_logs enable row level security;

create index if not exists payment_status_audit_logs_order_idx
  on public.payment_status_audit_logs (order_id, created_at desc);

drop function if exists public.admin_update_payment_status(uuid, text);

create or replace function public.admin_update_payment_status(
  p_order_id uuid,
  p_status text,
  p_admin_email text,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_admin text := nullif(trim(coalesce(p_admin_email, '')), '');
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if p_status not in ('unpaid', 'paid') then raise exception 'Status pembayaran tidak valid'; end if;
  if v_admin is null then raise exception 'Email admin wajib diisi'; end if;
  if v_reason is null or length(v_reason) < 3 or length(v_reason) > 300 then
    raise exception 'Alasan perubahan status wajib diisi (3-300 karakter)';
  end if;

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

  insert into public.payment_status_audit_logs (order_id, admin_email, previous_status, next_status, reason)
  values (p_order_id, v_admin, v_order.payment_status, p_status, v_reason);
end;
$$;

revoke all on function public.admin_update_payment_status(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_payment_status(uuid, text, text, text) to service_role;
