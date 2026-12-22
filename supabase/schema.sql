-- Diyetim: kişisel bulut yedekleme tablosu
-- Supabase Dashboard > SQL Editor içinde bir kez çalıştır.
create table if not exists public.diyetim_cloud (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.diyetim_cloud enable row level security;

-- Kullanıcı yalnızca kendi yedeğini okuyabilir.
drop policy if exists "Users can read own Diyetim backup" on public.diyetim_cloud;
create policy "Users can read own Diyetim backup"
  on public.diyetim_cloud for select
  to authenticated
  using (auth.uid() = user_id);

-- Kullanıcı yalnızca kendi satırını ekleyebilir.
drop policy if exists "Users can insert own Diyetim backup" on public.diyetim_cloud;
create policy "Users can insert own Diyetim backup"
  on public.diyetim_cloud for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Kullanıcı yalnızca kendi satırını güncelleyebilir.
drop policy if exists "Users can update own Diyetim backup" on public.diyetim_cloud;
create policy "Users can update own Diyetim backup"
  on public.diyetim_cloud for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Delete policy bilerek eklenmedi; uygulamanın normal akışında silme gerekmiyor.
