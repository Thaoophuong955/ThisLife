-- Chạy 1 lần trong Supabase → SQL Editor → New query → Run
-- Tạo kho dữ liệu chung cho app "Lịch của tôi" (Lịch + Tiền + This Life + My World)

create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  coll text not null,
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  server_at timestamptz not null default clock_timestamp(),
  primary key (user_id, coll, id)
);

create table if not exists public.kv (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  k text not null,
  v text,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  server_at timestamptz not null default clock_timestamp(),
  primary key (user_id, k)
);

create index if not exists docs_srv on public.docs (user_id, server_at);
create index if not exists kv_srv on public.kv (user_id, server_at);

-- server_at: mốc thời gian do máy chủ đặt, để các thiết bị biết có gì mới cần tải về
create or replace function public.life_touch() returns trigger language plpgsql as $$
begin new.server_at = clock_timestamp(); return new; end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs for each row execute function public.life_touch();
drop trigger if exists kv_touch on public.kv;
create trigger kv_touch before insert or update on public.kv for each row execute function public.life_touch();

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.kv to authenticated;

alter table public.docs enable row level security;
alter table public.kv enable row level security;

drop policy if exists "own docs" on public.docs;
create policy "own docs" on public.docs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own kv" on public.kv;
create policy "own kv" on public.kv for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Kho ảnh riêng tư (chỉ chủ tài khoản xem được)
insert into storage.buckets (id, name, public) values ('files', 'files', false)
  on conflict (id) do nothing;

drop policy if exists "own files read" on storage.objects;
create policy "own files read" on storage.objects for select
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own files write" on storage.objects;
create policy "own files write" on storage.objects for insert
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own files update" on storage.objects;
create policy "own files update" on storage.objects for update
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own files delete" on storage.objects;
create policy "own files delete" on storage.objects for delete
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
