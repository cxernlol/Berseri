create table if not exists public.rate_limits (
  bucket text not null,
  subject text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  expires_at timestamptz not null,
  primary key (bucket, subject, window_start)
);

create index if not exists rate_limits_expires_at_idx on public.rate_limits (expires_at);

alter table public.rate_limits enable row level security;

revoke all on table public.rate_limits from public, anon, authenticated;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_subject text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket text := left(trim(coalesce(p_bucket, '')), 80);
  v_subject text := left(trim(coalesce(p_subject, '')), 200);
  v_window_start timestamptz;
  v_expires_at timestamptz;
  v_count integer;
begin
  if v_bucket = '' or v_subject = ''
    or p_limit is null or p_limit < 1 or p_limit > 100000
    or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'invalid rate limit arguments';
  end if;

  v_window_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_expires_at := v_window_start + make_interval(secs => p_window_seconds);

  insert into public.rate_limits as rl (bucket, subject, window_start, count, expires_at)
  values (v_bucket, v_subject, v_window_start, 1, v_expires_at)
  on conflict (bucket, subject, window_start)
  do update set count = rl.count + 1
  returning rl.count into v_count;

  if random() < 0.01 then
    delete from public.rate_limits where expires_at < now() - interval '1 hour';
  end if;

  allowed := v_count <= p_limit;
  remaining := greatest(p_limit - v_count, 0);
  retry_after := greatest(ceil(extract(epoch from (v_expires_at - now())))::integer, 1);
  return next;
end;
$$;

revoke all on function public.consume_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to service_role;
