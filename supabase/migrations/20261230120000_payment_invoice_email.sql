create table if not exists public.invoice_emails (
  order_id uuid primary key references public.orders(id) on delete cascade,
  recipient text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  resend_id text,
  lease_until timestamptz,
  lease_token uuid,
  attempts integer not null default 0
);

alter table public.invoice_emails enable row level security;
revoke all on public.invoice_emails from anon, authenticated;
grant all on public.invoice_emails to service_role;

create or replace function public.queue_paid_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if new.payment_status <> 'paid' or old.payment_status = 'paid' then return new; end if;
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

drop trigger if exists queue_paid_invoice on public.orders;
create trigger queue_paid_invoice after update of payment_status on public.orders
  for each row execute function public.queue_paid_invoice();

create or replace function public.claim_invoice_email(p_order_id uuid, p_token uuid)
returns text
language sql
security definer
set search_path = public
as $$
  update public.invoice_emails
  set lease_token = p_token, lease_until = now() + interval '5 minutes', attempts = attempts + 1
  where order_id = p_order_id and sent_at is null
    and (lease_until is null or lease_until < now())
  returning recipient;
$$;
revoke all on function public.claim_invoice_email(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_invoice_email(uuid, uuid) to service_role;
revoke all on function public.queue_paid_invoice() from public, anon, authenticated;
