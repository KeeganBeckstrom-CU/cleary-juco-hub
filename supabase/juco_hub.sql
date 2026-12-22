-- Cleary JUCO Recruiting Home Base: private data and shared staff rows, in the Cleary PDP Supabase project.
-- Run once in Supabase > SQL Editor. Safe to run again. Only accounts with profiles.role = 'coach' can read or write.

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'coach');
$$;

-- staff rows: board stages, notes, contacts, evals, roster plan, JUCO coaches
create table if not exists public.juco_hub_rows (
  coll text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);
alter table public.juco_hub_rows enable row level security;
revoke all on public.juco_hub_rows from anon;
grant select, insert, update, delete on public.juco_hub_rows to authenticated;
drop policy if exists "juco hub coach all" on public.juco_hub_rows;
create policy "juco hub coach all" on public.juco_hub_rows
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

create or replace function public.juco_hub_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;
drop trigger if exists juco_hub_touch on public.juco_hub_rows;
create trigger juco_hub_touch before insert or update on public.juco_hub_rows
  for each row execute function public.juco_hub_touch();

-- player files: a private bucket
insert into storage.buckets (id, name, public) values ('juco-hub', 'juco-hub', false)
  on conflict (id) do update set public = false;
drop policy if exists "juco hub files coach" on storage.objects;
create policy "juco hub files coach" on storage.objects
  for all to authenticated
  using (bucket_id = 'juco-hub' and public.is_coach())
  with check (bucket_id = 'juco-hub' and public.is_coach());
