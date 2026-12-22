-- Cleary JUCO Recruiting Home Base: private data and shared staff rows, in the Cleary PDP Supabase project.
-- Run once in Supabase > SQL Editor. Adds one table, one trigger and one private bucket; changes nothing else.
-- Uses public.is_coach() (profiles.role = 'coach'), created earlier by Juco-Stats/supabase/juco_scouting.sql.

create table public.juco_hub_rows (
  coll text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);
alter table public.juco_hub_rows enable row level security;
grant select, insert, update, delete on public.juco_hub_rows to authenticated;
create policy "juco hub coach all" on public.juco_hub_rows
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

create function public.juco_hub_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = coalesce(auth.uid(), new.updated_by); return new; end $$;
create trigger juco_hub_touch before insert or update on public.juco_hub_rows
  for each row execute function public.juco_hub_touch();

insert into storage.buckets (id, name, public) values ('juco-hub', 'juco-hub', false);
create policy "juco hub files coach" on storage.objects
  for all to authenticated
  using (bucket_id = 'juco-hub' and public.is_coach())
  with check (bucket_id = 'juco-hub' and public.is_coach());

select (select count(*) from public.profiles where role = 'coach') as coaches,
       (select relrowsecurity from pg_class where oid = 'public.juco_hub_rows'::regclass) as rls_on,
       (select public from storage.buckets where id = 'juco-hub') as bucket_public;
