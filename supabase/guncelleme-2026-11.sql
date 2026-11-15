-- Polomp güncellemesi (Kasım 2026): yeni kategoriler + #tarihtebugün tablosu
-- Supabase panelinde: SQL Editor -> New query -> bu dosyanın tamamını yapıştır -> Run
-- Tekrar çalıştırılırsa zarar vermez.

-- 1) Kategoriler: Tarih, Bilim, Teknoloji, Yapay Zeka, Oyun, Otomobil, Eğlence
--    Kaldırılan "Küresel Gündem" haberleri Bilim'e taşınır.
alter table public.haberler drop constraint if exists haberler_kategori_check;
update public.haberler set kategori = 'bilim' where kategori = 'kuresel-gundem';
alter table public.haberler add constraint haberler_kategori_check
  check (kategori in ('tarih','bilim','teknoloji','yapay-zeka','oyun','otomobil','eglence'));

-- Haberler artık doğrudan yayına giriyor
alter table public.haberler alter column durum set default 'yayinda';

-- Kaynak rotasyonu ve son haber sorguları için
create index if not exists haberler_tarih_idx on public.haberler (olusturulma_tarihi desc);

-- 2) #tarihtebugün: Her gün için önem sırasına göre 1-4 tarihî olay
create table if not exists public.tarihte_bugun (
  tarih date primary key,
  olaylar jsonb not null default '[]'::jsonb,
  olusturulma_tarihi timestamptz not null default now()
);

-- Güvenlik: Dışarıdan doğrudan erişim kapalı; site yalnızca sunucudaki gizli anahtarla erişir.
alter table public.tarihte_bugun enable row level security;

-- Supabase API'sinin değişiklikleri hemen görmesi için
notify pgrst, 'reload schema';
