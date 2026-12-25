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

-- ---------------------------------------------------------------------------
-- Güvenli kayıt fonksiyonu (sync.js bunu çağırır: /rest/v1/rpc/diyetim_save_snapshot)
-- Başka cihazdan daha yeni bir kayıt varsa üzerine yazmaz (ok=false döner);
-- üzerine yazarken önceki bulut sürümünü geçmişe alır (son 20 sürüm tutulur).
-- NOT: Supabase projen bu fonksiyona zaten sahipse bu bölümü çalıştırmana gerek yok;
-- çalıştırırsan mevcut fonksiyonun yerine bu sürüm geçer.
-- ---------------------------------------------------------------------------
create table if not exists public.diyetim_cloud_history (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null,
  archived_at timestamptz not null default now()
);
alter table public.diyetim_cloud_history enable row level security;
drop policy if exists "Users can read own Diyetim history" on public.diyetim_cloud_history;
create policy "Users can read own Diyetim history"
  on public.diyetim_cloud_history for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.diyetim_save_snapshot(p_payload jsonb, p_expected_updated_at timestamptz)
returns table (ok boolean, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.diyetim_cloud%rowtype;
  now_ts timestamptz := clock_timestamp();
begin
  if uid is null then
    raise exception 'Oturum gerekli';
  end if;

  -- Kullanıcı bazında işlem kilidi: henüz satır yokken iki cihaz aynı anda ilk kaydı yaparsa biri bekler (benzersiz anahtar çakışması olmaz)
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  select * into cur from public.diyetim_cloud c where c.user_id = uid for update;

  if not found then
    insert into public.diyetim_cloud (user_id, payload, updated_at) values (uid, p_payload, now_ts);
    return query select true, now_ts;
    return;
  end if;

  -- Cihazın bildiği sürüm bulutla aynı değilse çakışma: yazma.
  if p_expected_updated_at is distinct from cur.updated_at then
    return query select false, cur.updated_at;
    return;
  end if;

  insert into public.diyetim_cloud_history (user_id, payload, updated_at) values (uid, cur.payload, cur.updated_at);
  delete from public.diyetim_cloud_history h
   where h.user_id = uid
     and h.id not in (select h2.id from public.diyetim_cloud_history h2 where h2.user_id = uid order by h2.id desc limit 20);

  update public.diyetim_cloud c set payload = p_payload, updated_at = now_ts where c.user_id = uid;
  return query select true, now_ts;
end;
$$;

revoke all on function public.diyetim_save_snapshot(jsonb, timestamptz) from public, anon;
grant execute on function public.diyetim_save_snapshot(jsonb, timestamptz) to authenticated;
