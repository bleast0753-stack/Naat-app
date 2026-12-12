-- Run this in Supabase Dashboard > SQL Editor.
-- Public naats are readable by everyone; private naats are visible only to their owner.
create table if not exists public.naats (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null check (char_length(owner_name) between 1 and 60),
  title text not null check (char_length(title) between 1 and 100),
  lyrics text not null check (octet_length(lyrics) <= 1048576),
  singers text[] not null default '{}',
  writer text not null default '',
  details text not null default '',
  visibility text not null check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists naats_public_created_idx
  on public.naats (created_at desc) where visibility = 'public';
create index if not exists naats_owner_created_idx
  on public.naats (owner_id, created_at desc);

alter table public.naats enable row level security;
drop policy if exists "Anyone can read public naats and owners their own" on public.naats;
create policy "Anyone can read public naats and owners their own"
  on public.naats for select using (visibility = 'public' or owner_id = auth.uid());
drop policy if exists "Owners can add naats" on public.naats;
create policy "Owners can add naats" on public.naats for insert
  with check (owner_id = auth.uid());
drop policy if exists "Owners can edit naats" on public.naats;
create policy "Owners can edit naats" on public.naats for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owners can delete naats" on public.naats;
create policy "Owners can delete naats" on public.naats for delete
  using (owner_id = auth.uid());

grant select, insert, update, delete on public.naats to authenticated;
grant select on public.naats to anon;

-- The app uses Supabase password auth with a username-derived, non-deliverable address
-- (accounts.noor.invalid) internally. For this email-free login model, turn OFF
-- Confirm email in Authentication > Sign In / Providers > Email. Users cannot reset
-- passwords without an email; never store passwords in the app.
-- Project URL and publishable key are in supabase-config.js. Never use service_role here.
