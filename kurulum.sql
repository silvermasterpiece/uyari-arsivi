-- ============================================================
--  SAMSUN 10. BÖLGE – UYARI VE RAPOR ARŞİVİ  |  Supabase kurulumu
--  Bu dosyanın tamamını Supabase > SQL Editor'e yapıştırıp RUN deyin.
-- ============================================================

-- >>> 1) TEK DEĞİŞTİRECEĞİNİZ YER <<<
-- Yükleme yapacak kullanıcının e-posta adresini aşağıya yazın
-- (Supabase > Authentication > Users'ta oluşturacağınız kullanıcıyla AYNI olmalı).
create or replace function public.yukleyen_mi()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'email') = 'yukleme@ornek.com', false)
$$;
-- ^^^ 'anilsilver06@gmail.com' yerine kendi e-postanızı yazın ^^^


-- 2) Kayıt tablosu
create table if not exists public.kayitlar (
  id             uuid primary key default gen_random_uuid(),
  tur            text not null check (tur in ('il','deniz','omgi','sabah','aksam','saatlik')),
  il             text,
  no             text,
  metin          text not null default '',
  tarih          timestamptz not null default now(),
  yukleme_zamani timestamptz not null default now(),
  pdf_yol        text not null
);

-- Aynı il/tür için aynı uyarı numarası ikinci kez girilemesin
create unique index if not exists kayitlar_no_benzersiz
  on public.kayitlar (tur, coalesce(il, ''), no) where no is not null;
-- OMGİ / Sabah / Akşam raporu günde bir tane olsun
create unique index if not exists kayitlar_gun_benzersiz
  on public.kayitlar (tur, ((tarih at time zone 'Europe/Istanbul')::date))
  where tur in ('omgi','sabah','aksam');
create index if not exists kayitlar_tarih_idx on public.kayitlar (tarih desc);

-- 3) Güvenlik: herkes OKUYABİLİR, yalnızca yetkili kullanıcı DEĞİŞTİREBİLİR
alter table public.kayitlar enable row level security;

drop policy if exists "herkes okuyabilir"   on public.kayitlar;
drop policy if exists "yetkili ekleyebilir" on public.kayitlar;
drop policy if exists "yetkili guncelleyebilir" on public.kayitlar;
drop policy if exists "yetkili silebilir"   on public.kayitlar;

create policy "herkes okuyabilir"       on public.kayitlar for select to anon, authenticated using (true);
create policy "yetkili ekleyebilir"     on public.kayitlar for insert to authenticated with check (public.yukleyen_mi());
create policy "yetkili guncelleyebilir" on public.kayitlar for update to authenticated using (public.yukleyen_mi()) with check (public.yukleyen_mi());
create policy "yetkili silebilir"       on public.kayitlar for delete to authenticated using (public.yukleyen_mi());

-- 4) PDF deposu (herkese açık okuma, yalnızca yetkili yükleme)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pdf', 'pdf', true, 26214400, array['application/pdf'])
on conflict (id) do update
  set public = true, file_size_limit = 26214400, allowed_mime_types = array['application/pdf'];

drop policy if exists "pdf herkes okur"      on storage.objects;
drop policy if exists "pdf yetkili yukler"   on storage.objects;
drop policy if exists "pdf yetkili gunceller" on storage.objects;
drop policy if exists "pdf yetkili siler"    on storage.objects;

create policy "pdf herkes okur"       on storage.objects for select to anon, authenticated using (bucket_id = 'pdf');
create policy "pdf yetkili yukler"    on storage.objects for insert to authenticated with check (bucket_id = 'pdf' and public.yukleyen_mi());
create policy "pdf yetkili gunceller" on storage.objects for update to authenticated using (bucket_id = 'pdf' and public.yukleyen_mi());
create policy "pdf yetkili siler"     on storage.objects for delete to authenticated using (bucket_id = 'pdf' and public.yukleyen_mi());
