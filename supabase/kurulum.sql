-- Polomp haber sitesi: Supabase kurulumu
-- Supabase panelinde: SQL Editor -> New query -> bu dosyanın tamamını yapıştır -> Run

create table if not exists public.haberler (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  baslik text not null,
  ozet text not null,
  makale text not null,
  kategori text not null check (kategori in ('tarih','bilim','teknoloji','yapay-zeka','oyun','otomobil','eglence')),
  kaynak_adi text not null,
  kaynak_url text not null,
  durum text not null default 'yayinda' check (durum in ('taslak','yayinda','reddedildi')),
  onay_tokeni text not null unique
    default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  olusturulma_tarihi timestamptz not null default now(),
  gorsel_url text check (gorsel_url is null or gorsel_url like 'https://%'),
  video_url text check (video_url is null or video_url like 'https://%')
);

create index if not exists haberler_durum_tarih_idx on public.haberler (durum, olusturulma_tarihi desc);

-- Güvenlik: Tabloya dışarıdan doğrudan erişim tamamen kapalı.
-- Site yalnızca sunucudaki gizli anahtarla (secret key) erişir.
alter table public.haberler enable row level security;

-- #tarihtebugün tablosu ve sonraki güncellemeler: supabase/guncelleme-2026-11.sql
