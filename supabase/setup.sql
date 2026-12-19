-- Run once in Supabase: SQL Editor > New query > paste > Run
create table if not exists locations (
  id text primary key,
  user_id uuid not null default auth.uid(),
  name text not null,
  u bigint not null default 0
);
create table if not exists items (
  id text primary key,
  user_id uuid not null default auth.uid(),
  loc text, cat text, color text, brand text, gender text, label text,
  path text, ts bigint,
  u bigint not null default 0
);
alter table locations enable row level security;
alter table items enable row level security;

drop policy if exists "own locations" on locations;
create policy "own locations" on locations for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own items" on items;
create policy "own items" on items for all using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;

drop policy if exists "own photos select" on storage.objects;
create policy "own photos select" on storage.objects for select using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own photos insert" on storage.objects;
create policy "own photos insert" on storage.objects for insert with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own photos update" on storage.objects;
create policy "own photos update" on storage.objects for update using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own photos delete" on storage.objects;
create policy "own photos delete" on storage.objects for delete using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
