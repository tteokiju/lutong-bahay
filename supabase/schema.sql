-- lutong bahay — Supabase Postgres Schema (Run in Supabase SQL Editor)
-- Free tier supports persistent Email/Password Auth + RLS tables cleanly.

create table if not exists public.fridge_dishes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('saved', 'sent', 'received')),
  payload jsonb not null,
  thumbnail text,
  bites_taken integer not null default 0,
  saved_at timestamptz not null default now()
);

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

alter table public.fridge_dishes enable row level security;
alter table public.corkboard_notes enable row level security;

create policy "Users manage own fridge dishes"
  on public.fridge_dishes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own corkboard notes"
  on public.corkboard_notes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
