-- Lutong Bahay — Private Single-Admin Analytics & App Settings Schema
-- Strictly locked to ONE Supabase Auth email: jaeda.iral@gmail.com
--
-- Security model:
-- 1. Public/anonymous players can ONLY INSERT anonymized telemetry events and
--    call clamped heartbeat RPCs. They can NEVER SELECT, UPDATE, or DELETE rows.
-- 2. Only auth.jwt() ->> 'email' = 'jaeda.iral@gmail.com' can read analytics,
--    call admin aggregation RPCs, or modify app_settings.
-- 3. app_settings is publicly readable (maintenance flag, banner, disabled dishes)
--    so the main game respects admin toggles safely.

-- ── Admin authorization helper ──────────────────────────────────────────────
create or replace function public.is_lutong_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(lower((select auth.jwt() ->> 'email')), '') = 'jaeda.iral@gmail.com';
$$;

revoke all on function public.is_lutong_admin() from public;
grant execute on function public.is_lutong_admin() to anon, authenticated;

-- ── 1. Anonymous game sessions ──────────────────────────────────────────────
create table if not exists public.game_sessions (
  id uuid primary key,
  visitor_id text not null check (char_length(visitor_id) between 6 and 64 and visitor_id ~ '^[a-zA-Z0-9._-]+$'),
  device_type text not null check (device_type in ('desktop', 'mobile', 'tablet')),
  viewport_w integer check (viewport_w is null or viewport_w between 100 and 10000),
  viewport_h integer check (viewport_h is null or viewport_h between 100 and 10000),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 120),
  entry_path text check (entry_path is null or char_length(entry_path) <= 120),
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 14400)
);

create index if not exists game_sessions_started_at_idx
  on public.game_sessions (started_at desc);
create index if not exists game_sessions_visitor_started_idx
  on public.game_sessions (visitor_id, started_at desc);
create index if not exists game_sessions_device_idx
  on public.game_sessions (device_type);

alter table public.game_sessions enable row level security;

revoke all on table public.game_sessions from anon, authenticated;
grant insert on table public.game_sessions to anon, authenticated;
grant select on table public.game_sessions to authenticated;

drop policy if exists "game_sessions_anon_insert" on public.game_sessions;
create policy "game_sessions_anon_insert"
  on public.game_sessions for insert to anon, authenticated
  with check (
    duration_seconds = 0
    and ended_at is null
    and char_length(visitor_id) between 6 and 64
  );

drop policy if exists "game_sessions_admin_select" on public.game_sessions;
create policy "game_sessions_admin_select"
  on public.game_sessions for select to authenticated
  using (public.is_lutong_admin());

-- ── 2. Anonymized gameplay telemetry events ─────────────────────────────────
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  visitor_id text not null check (char_length(visitor_id) between 6 and 64 and visitor_id ~ '^[a-zA-Z0-9._-]+$'),
  event_type text not null check (
    event_type in (
      'dish_created',
      'gift_link_created',
      'gift_link_opened',
      'reroll_triggered',
      'chop_action',
      'eating_completed'
    )
  ),
  dish_id text check (
    dish_id is null or dish_id in (
      'adobo', 'sinigang', 'leche-flan', 'halo-halo', 'bulalo', 'kare-kare',
      'lumpia', 'sisig', 'tinola', 'arroz-caldo', 'bicol-express', 'caldereta',
      'tapsilog', 'tortang-talong', 'pancit-canton', 'palabok', 'turon', 'buko-pandan'
    )
  ),
  dish_name text check (dish_name is null or char_length(dish_name) <= 64),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 0 and 7200),
  toppings_count integer check (toppings_count is null or toppings_count between 0 and 40),
  device_type text not null check (device_type in ('desktop', 'mobile', 'tablet')),
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_type_created_idx
  on public.analytics_events (event_type, created_at desc);
create index if not exists analytics_events_dish_created_idx
  on public.analytics_events (dish_id, created_at desc);
create index if not exists analytics_events_session_idx
  on public.analytics_events (session_id);
create index if not exists analytics_events_created_idx
  on public.analytics_events (created_at desc);

alter table public.analytics_events enable row level security;

revoke all on table public.analytics_events from anon, authenticated;
grant insert on table public.analytics_events to anon, authenticated;
grant select on table public.analytics_events to authenticated;

drop policy if exists "analytics_events_anon_insert" on public.analytics_events;
create policy "analytics_events_anon_insert"
  on public.analytics_events for insert to anon, authenticated
  with check (char_length(visitor_id) between 6 and 64);

drop policy if exists "analytics_events_admin_select" on public.analytics_events;
create policy "analytics_events_admin_select"
  on public.analytics_events for select to authenticated
  using (public.is_lutong_admin());

-- ── 3. Publicly readable, admin-writable app settings ───────────────────────
create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  maintenance_mode boolean not null default false,
  announcement_banner text not null default '' check (char_length(announcement_banner) <= 240),
  disabled_dishes text[] not null default '{}'::text[],
  updated_at timestamptz not null default now(),
  updated_by text
);

insert into public.app_settings (id, maintenance_mode, announcement_banner, disabled_dishes)
values (1, false, '', '{}'::text[])
on conflict (id) do nothing;

alter table public.app_settings enable row level security;

revoke all on table public.app_settings from anon, authenticated;
grant select on table public.app_settings to anon, authenticated;
grant insert, update, delete on table public.app_settings to authenticated;

drop policy if exists "app_settings_public_select" on public.app_settings;
create policy "app_settings_public_select"
  on public.app_settings for select to anon, authenticated
  using (true);

drop policy if exists "app_settings_admin_insert" on public.app_settings;
create policy "app_settings_admin_insert"
  on public.app_settings for insert to authenticated
  with check (public.is_lutong_admin());

drop policy if exists "app_settings_admin_update" on public.app_settings;
create policy "app_settings_admin_update"
  on public.app_settings for update to authenticated
  using (public.is_lutong_admin())
  with check (public.is_lutong_admin());

drop policy if exists "app_settings_admin_delete" on public.app_settings;
create policy "app_settings_admin_delete"
  on public.app_settings for delete to authenticated
  using (public.is_lutong_admin());

-- ── 4. Safe session start & clamped heartbeat RPCs (anon cannot SELECT/UPDATE) ──
create or replace function public.log_session_start(
  p_session_id uuid,
  p_visitor_id text,
  p_device_type text,
  p_viewport_w integer default null,
  p_viewport_h integer default null,
  p_referrer_host text default null,
  p_entry_path text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_session_id is null or p_visitor_id is null or char_length(p_visitor_id) not between 6 and 64 then
    return;
  end if;
  if p_visitor_id !~ '^[a-zA-Z0-9._-]+$' then
    return;
  end if;

  insert into public.game_sessions (
    id,
    visitor_id,
    device_type,
    viewport_w,
    viewport_h,
    referrer_host,
    entry_path,
    duration_seconds
  ) values (
    p_session_id,
    p_visitor_id,
    case when p_device_type in ('desktop', 'mobile', 'tablet') then p_device_type else 'desktop' end,
    case when p_viewport_w is null then null else greatest(100, least(p_viewport_w, 10000)) end,
    case when p_viewport_h is null then null else greatest(100, least(p_viewport_h, 10000)) end,
    left(nullif(trim(coalesce(p_referrer_host, '')), ''), 120),
    left(nullif(trim(coalesce(p_entry_path, '')), ''), 120),
    0
  )
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.log_session_start(uuid, text, text, integer, integer, text, text) from public;
grant execute on function public.log_session_start(uuid, text, text, integer, integer, text, text) to anon, authenticated;

create or replace function public.log_session_heartbeat(
  p_session_id uuid,
  p_visitor_id text,
  p_delta_seconds integer,
  p_ended boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_delta integer;
  v_max_elapsed integer;
begin
  if p_session_id is null or p_visitor_id is null or char_length(p_visitor_id) < 6 then
    return;
  end if;

  v_delta := greatest(0, least(coalesce(p_delta_seconds, 0), 60));

  update public.game_sessions gs
  set
    duration_seconds = least(
      14400,
      greatest(
        gs.duration_seconds,
        least(
          gs.duration_seconds + v_delta,
          greatest(0, floor(extract(epoch from (now() - gs.started_at)))::integer + 5)
        )
      )
    ),
    last_seen_at = now(),
    ended_at = case when p_ended then now() else gs.ended_at end
  where gs.id = p_session_id
    and gs.visitor_id = p_visitor_id;
end;
$$;

revoke all on function public.log_session_heartbeat(uuid, text, integer, boolean) from public;
grant execute on function public.log_session_heartbeat(uuid, text, integer, boolean) to anon, authenticated;

-- ── 5. Safe sanitized event insert RPC (validates session ownership) ────────
create or replace function public.log_analytics_event(
  p_session_id uuid,
  p_visitor_id text,
  p_event_type text,
  p_device_type text,
  p_dish_id text default null,
  p_dish_name text default null,
  p_duration_seconds integer default null,
  p_toppings_count integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid_session boolean;
begin
  if p_session_id is null or p_visitor_id is null or char_length(p_visitor_id) < 6 then
    return;
  end if;

  select exists(
    select 1 from public.game_sessions
    where id = p_session_id and visitor_id = p_visitor_id
  ) into v_valid_session;

  if not v_valid_session then
    return;
  end if;

  insert into public.analytics_events (
    session_id,
    visitor_id,
    event_type,
    dish_id,
    dish_name,
    duration_seconds,
    toppings_count,
    device_type
  ) values (
    p_session_id,
    p_visitor_id,
    p_event_type,
    case when p_dish_id in (
      'adobo', 'sinigang', 'leche-flan', 'halo-halo', 'bulalo', 'kare-kare',
      'lumpia', 'sisig', 'tinola', 'arroz-caldo', 'bicol-express', 'caldereta',
      'tapsilog', 'tortang-talong', 'pancit-canton', 'palabok', 'turon', 'buko-pandan'
    ) then p_dish_id else null end,
    left(nullif(trim(coalesce(p_dish_name, '')), ''), 64),
    case when p_duration_seconds is null then null else greatest(0, least(p_duration_seconds, 7200)) end,
    case when p_toppings_count is null then null else greatest(0, least(p_toppings_count, 40)) end,
    case when p_device_type in ('desktop', 'mobile', 'tablet') then p_device_type else 'desktop' end
  );
end;
$$;

revoke all on function public.log_analytics_event(uuid, text, text, text, text, text, integer, integer) from public;
grant execute on function public.log_analytics_event(uuid, text, text, text, text, text, integer, integer) to anon, authenticated;

-- ── 6. Admin-only aggregation views (RLS via security_invoker) ──────────────
create or replace view public.admin_dish_ranking
with (security_invoker = true) as
select
  dish_id,
  coalesce(max(dish_name), dish_id) as dish_name,
  count(*)::integer as made_count,
  round(avg(duration_seconds) filter (where duration_seconds is not null and duration_seconds > 0))::integer as avg_duration_seconds,
  round(avg(toppings_count) filter (where toppings_count is not null), 1) as avg_toppings
from public.analytics_events
where event_type = 'dish_created' and dish_id is not null
group by dish_id
order by made_count desc, dish_id asc;

revoke all on public.admin_dish_ranking from anon, public;
grant select on public.admin_dish_ranking to authenticated;

-- ── 7. Admin-only fast dashboard stats RPC ──────────────────────────────────
create or replace function public.get_admin_dashboard_stats(p_range_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days integer;
  v_since timestamptz;
  v_result jsonb;
begin
  -- Strict database-level single-email enforcement
  if not public.is_lutong_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  v_days := greatest(7, least(coalesce(p_range_days, 30), 90));
  v_since := date_trunc('day', now()) - ((v_days - 1) || ' days')::interval;

  with session_stats as (
    select
      count(distinct visitor_id)::integer as unique_visitors_total,
      count(distinct visitor_id) filter (where started_at >= date_trunc('day', now()))::integer as unique_visitors_today,
      count(distinct visitor_id) filter (where started_at >= now() - interval '7 days')::integer as unique_visitors_7d,
      count(distinct visitor_id) filter (where started_at >= now() - interval '30 days')::integer as unique_visitors_30d,
      count(distinct visitor_id) filter (where started_at >= v_since)::integer as unique_visitors_range,
      count(*)::integer as total_sessions,
      coalesce(sum(duration_seconds), 0)::bigint as total_time_seconds,
      coalesce(round(avg(duration_seconds) filter (where duration_seconds > 0)), 0)::integer as avg_session_seconds
    from public.game_sessions
  ),
  per_user_time as (
    select coalesce(round(avg(user_total)), 0)::integer as avg_time_per_user_seconds
    from (
      select visitor_id, sum(duration_seconds) as user_total
      from public.game_sessions
      group by visitor_id
      having sum(duration_seconds) > 0
    ) t
  ),
  event_totals as (
    select
      count(*) filter (where event_type = 'dish_created')::integer as total_dishes_made,
      count(*) filter (where event_type = 'dish_created' and created_at >= v_since)::integer as dishes_in_range,
      count(*) filter (where event_type = 'dish_created' and created_at >= now() - interval '7 days')::integer as dishes_7d,
      count(*) filter (where event_type = 'dish_created' and created_at >= date_trunc('day', now()))::integer as dishes_today,
      count(*) filter (where event_type = 'gift_link_created')::integer as gift_links_created,
      count(*) filter (where event_type = 'gift_link_opened')::integer as gift_links_opened,
      count(*) filter (where event_type = 'reroll_triggered')::integer as rerolls_count,
      count(*) filter (where event_type = 'chop_action')::integer as chops_count,
      count(*) filter (where event_type = 'eating_completed')::integer as eating_completed_count
    from public.analytics_events
  ),
  ranking as (
    select
      row_number() over (order by count(*) desc, dish_id asc)::integer as rank,
      dish_id,
      coalesce(max(dish_name), dish_id) as dish_name,
      count(*)::integer as count,
      round(100.0 * count(*) / nullif(sum(count(*)) over (), 0), 1) as pct_share,
      coalesce(round(avg(duration_seconds) filter (where duration_seconds is not null and duration_seconds > 0)), 0)::integer as avg_duration_seconds,
      coalesce(round(avg(toppings_count) filter (where toppings_count is not null), 1), 0) as avg_toppings
    from public.analytics_events
    where event_type = 'dish_created' and dish_id is not null
    group by dish_id
    order by count(*) desc, dish_id asc
  ),
  days as (
    select generate_series(
      date_trunc('day', v_since),
      date_trunc('day', now()),
      interval '1 day'
    ) as day
  ),
  daily as (
    select
      to_char(d.day, 'YYYY-MM-DD') as day,
      coalesce((select count(distinct gs.visitor_id)::integer from public.game_sessions gs where gs.started_at >= d.day and gs.started_at < d.day + interval '1 day'), 0) as visitors,
      coalesce((select count(*)::integer from public.analytics_events ae where ae.event_type = 'dish_created' and ae.created_at >= d.day and ae.created_at < d.day + interval '1 day'), 0) as dishes
    from days d
    order by d.day asc
  ),
  devices as (
    select
      device_type,
      count(*)::integer as sessions,
      count(distinct visitor_id)::integer as visitors
    from public.game_sessions
    where started_at >= v_since
    group by device_type
  ),
  hours as (
    select generate_series(0, 23) as hour
  ),
  peak as (
    select
      h.hour,
      coalesce((select count(*)::integer from public.game_sessions gs where gs.started_at >= v_since and extract(hour from gs.started_at at time zone 'Asia/Manila')::integer = h.hour), 0) as sessions
    from hours h
    order by h.hour asc
  ),
  recent as (
    select
      ae.id,
      ae.event_type,
      ae.dish_id,
      ae.dish_name,
      ae.duration_seconds,
      ae.toppings_count,
      ae.device_type,
      ae.created_at,
      left(ae.visitor_id, 10) as visitor_tag
    from public.analytics_events ae
    order by ae.created_at desc
    limit 30
  )
  select jsonb_build_object(
    'range_days', v_days,
    'sessions', (select to_jsonb(session_stats) from session_stats),
    'avg_time_per_user_seconds', (select avg_time_per_user_seconds from per_user_time),
    'events', (select to_jsonb(event_totals) from event_totals),
    'dish_ranking', coalesce((select jsonb_agg(to_jsonb(ranking)) from ranking), '[]'::jsonb),
    'daily_series', coalesce((select jsonb_agg(to_jsonb(daily)) from daily), '[]'::jsonb),
    'device_breakdown', coalesce((select jsonb_agg(to_jsonb(devices)) from devices), '[]'::jsonb),
    'peak_hours', coalesce((select jsonb_agg(to_jsonb(peak)) from peak), '[]'::jsonb),
    'recent_activity', coalesce((select jsonb_agg(to_jsonb(recent)) from recent), '[]'::jsonb),
    'shared_links_total', (select count(*)::integer from public.shared_dishes),
    'shared_links_eaten', (select count(*)::integer from public.shared_dishes where eaten = true),
    'generated_at', now()
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_admin_dashboard_stats(integer) from anon, public;
grant execute on function public.get_admin_dashboard_stats(integer) to authenticated;
