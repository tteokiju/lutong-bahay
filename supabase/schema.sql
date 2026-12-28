-- lutong bahay — Hardened Supabase Postgres Schema (Applied via migration)
-- Free tier supports persistent Email/Password Auth + RLS-protected tables.

create table if not exists public.fridge_dishes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('saved', 'sent', 'received')),
  payload jsonb not null,
  thumbnail text,
  bites_taken integer not null default 0,
  saved_at timestamptz not null default now()
);

create index if not exists fridge_dishes_user_saved_idx
  on public.fridge_dishes (user_id, saved_at desc);

create table if not exists public.corkboard_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  dish_id text not null,
  sender_name text not null,
  recipient_name text not null,
  letter_text text not null,
  doodle jsonb not null default '[]'::jsonb,
  stamp_id text not null default 'sampaguita',
  created_at timestamptz not null default now()
);

create index if not exists corkboard_notes_user_created_idx
  on public.corkboard_notes (user_id, created_at desc);

alter table public.fridge_dishes enable row level security;
alter table public.corkboard_notes enable row level security;

grant select, insert, update, delete on table public.fridge_dishes to authenticated;
grant select, insert, update, delete on table public.corkboard_notes to authenticated;

create policy "fridge_select_own"
  on public.fridge_dishes for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "fridge_insert_own"
  on public.fridge_dishes for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "fridge_update_own"
  on public.fridge_dishes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "fridge_delete_own"
  on public.fridge_dishes for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "corkboard_select_own"
  on public.corkboard_notes for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "corkboard_insert_own"
  on public.corkboard_notes for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "corkboard_update_own"
  on public.corkboard_notes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "corkboard_delete_own"
  on public.corkboard_notes for delete to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-zA-Z0-9._-]{2,24}$')
);

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username));

alter table public.profiles enable row level security;
grant select on table public.profiles to anon, authenticated;
grant insert, update on table public.profiles to authenticated;

create policy "profiles_select_all"
  on public.profiles for select to anon, authenticated using (true);
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create table if not exists public.shared_dishes (
  share_id text primary key,
  creator_user_id uuid references auth.users(id) on delete set null,
  creator_client_id text not null default '',
  eaten boolean not null default false,
  eaten_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists shared_dishes_creator_idx
  on public.shared_dishes (creator_user_id);

alter table public.shared_dishes enable row level security;
grant select, insert, update on table public.shared_dishes to anon, authenticated;

create policy "shared_dishes_select_all"
  on public.shared_dishes for select to anon, authenticated using (true);
create policy "shared_dishes_insert_any"
  on public.shared_dishes for insert to anon, authenticated
  with check (creator_user_id is null or creator_user_id = (select auth.uid()));
create policy "shared_dishes_mark_eaten"
  on public.shared_dishes for update to anon, authenticated
  using (eaten = false and (creator_user_id is null or (select auth.uid()) is null or (select auth.uid()) <> creator_user_id))
  with check (eaten = true);
