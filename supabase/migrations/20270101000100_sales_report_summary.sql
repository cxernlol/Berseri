create or replace function public.admin_sales_report_summary(p_from timestamptz, p_until timestamptz, p_payment text)
returns jsonb language sql stable security definer set search_path = public as $$
  with filtered as (
    select total_amount, status, payment_status from public.orders
    where (p_from is null or created_at >= p_from)
      and (p_until is null or created_at < p_until)
      and (p_payment = 'all' or
        (case when status = 'cancelled' and payment_status = 'unpaid' then 'failed' else payment_status end) = p_payment)
  )
  select jsonb_build_object(
    'count', count(*),
    'paidCount', count(*) filter (where payment_status = 'paid' and status <> 'cancelled'),
    'revenue', coalesce(sum(total_amount) filter (where payment_status = 'paid' and status <> 'cancelled'), 0)
  ) from filtered;
$$;
revoke all on function public.admin_sales_report_summary(timestamptz, timestamptz, text) from public, anon, authenticated;
grant execute on function public.admin_sales_report_summary(timestamptz, timestamptz, text) to service_role;
