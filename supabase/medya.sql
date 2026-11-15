-- Polomp: Haberlere görsel ve video alanları (boş bırakılabilir)
-- Supabase panelinde: SQL Editor -> New query -> bu dosyanın tamamını yapıştır -> Run
-- Tekrar çalıştırılırsa zarar vermez.

alter table public.haberler add column if not exists gorsel_url text;
alter table public.haberler add column if not exists video_url text;

-- Yalnızca güvenli (https) bağlantılar kabul edilir.
alter table public.haberler drop constraint if exists haberler_gorsel_url_https;
alter table public.haberler add constraint haberler_gorsel_url_https check (gorsel_url is null or gorsel_url like 'https://%');
alter table public.haberler drop constraint if exists haberler_video_url_https;
alter table public.haberler add constraint haberler_video_url_https check (video_url is null or video_url like 'https://%');

-- Supabase API'sinin yeni sütunları hemen görmesi için
notify pgrst, 'reload schema';
