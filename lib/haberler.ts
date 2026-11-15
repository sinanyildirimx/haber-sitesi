import "server-only";
import { gecerliKategori, type KategoriSlug } from "./kategoriler";
import { supabase } from "./supabase";

export type HaberDurumu = "taslak" | "yayinda" | "reddedildi";

export type Haber = {
  id: string;
  slug: string;
  baslik: string;
  ozet: string;
  paragraflar: string[];
  kategori: KategoriSlug;
  kaynakAdi: string;
  kaynakUrl: string;
  /** ISO tarih */
  tarih: string;
  durum: HaberDurumu;
  /** Kaynaktaki orijinal ana görsel (yoksa null — asla uydurma görsel konmaz) */
  gorselUrl: string | null;
  /** YouTube izleme linki ya da doğrudan mp4/webm (yoksa null) */
  videoUrl: string | null;
};

/** Ana sayfada yalnızca son bu kadar günde oluşturulmuş yayındaki haberler gösterilir. */
export const ANA_SAYFA_GUN = 7;

/* Supabase "haberler" tablosundaki satırın biçimi */
type Satir = {
  id: string;
  slug: string;
  baslik: string;
  ozet: string;
  makale: string;
  kategori: string;
  kaynak_adi: string;
  kaynak_url: string;
  durum: HaberDurumu;
  onay_tokeni: string;
  olusturulma_tarihi: string;
  gorsel_url: string | null;
  video_url: string | null;
};

/* onay_tokeni bilerek seçilmiyor: Gizli değer gereksiz yere sayfalara taşınmasın. */
const ALANLAR = "id, slug, baslik, ozet, makale, kategori, kaynak_adi, kaynak_url, durum, olusturulma_tarihi, gorsel_url, video_url";

const tablo = () => supabase().from("haberler");

/** Makale veritabanında tek metin olarak, paragraflar boş satırla ayrılmış şekilde saklanır. */
const paragraflaraBol = (makale: string) =>
  makale
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function haberle(s: Omit<Satir, "onay_tokeni">): Haber {
  return {
    id: s.id,
    slug: s.slug,
    baslik: s.baslik,
    ozet: s.ozet,
    paragraflar: paragraflaraBol(s.makale),
    kategori: gecerliKategori(s.kategori) ? s.kategori : "bilim",
    kaynakAdi: s.kaynak_adi,
    kaynakUrl: s.kaynak_url,
    tarih: s.olusturulma_tarihi,
    durum: s.durum,
    gorselUrl: s.gorsel_url ?? null,
    videoUrl: s.video_url ?? null,
  };
}

function hataKontrol(error: { message: string } | null): void {
  if (error) throw new Error(`Veritabanı hatası: ${error.message}`);
}

/** Ana sayfa: Onaylanmış (yayında) ve son 7 günde oluşturulmuş tüm haberler, en yeniden eskiye. */
export async function yayindakiHaberler(kategori?: KategoriSlug): Promise<Haber[]> {
  const sinir = new Date(Date.now() - ANA_SAYFA_GUN * 24 * 60 * 60 * 1000).toISOString();
  let sorgu = tablo().select(ALANLAR).eq("durum", "yayinda").gte("olusturulma_tarihi", sinir);
  if (kategori) sorgu = sorgu.eq("kategori", kategori);
  const { data, error } = await sorgu.order("olusturulma_tarihi", { ascending: false });
  hataKontrol(error);
  return (data ?? []).map(haberle);
}

/** Detay sayfası: Yalnızca yayındaki haberler herkese açıktır. */
export async function yayindakiHaberBySlug(slug: string): Promise<Haber | undefined> {
  const { data, error } = await tablo().select(ALANLAR).eq("slug", slug).eq("durum", "yayinda").maybeSingle();
  hataKontrol(error);
  return data ? haberle(data) : undefined;
}

/** Admin: Tüm haberler. */
export async function tumHaberler(): Promise<Haber[]> {
  const { data, error } = await tablo().select(ALANLAR).order("olusturulma_tarihi", { ascending: false });
  hataKontrol(error);
  return (data ?? []).map(haberle);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function haberById(id: string): Promise<Haber | undefined> {
  if (!UUID.test(id)) return undefined;
  const { data, error } = await tablo().select(ALANLAR).eq("id", id).maybeSingle();
  hataKontrol(error);
  return data ? haberle(data) : undefined;
}

export async function durumGuncelle(id: string, durum: HaberDurumu): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await tablo().update({ durum }).eq("id", id);
  hataKontrol(error);
}

export async function haberGuncelle(
  id: string,
  alanlar: Pick<Haber, "baslik" | "ozet" | "paragraflar" | "kategori" | "kaynakAdi" | "kaynakUrl" | "gorselUrl" | "videoUrl">,
): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await tablo()
    .update({
      baslik: alanlar.baslik,
      ozet: alanlar.ozet,
      makale: alanlar.paragraflar.join("\n\n"),
      kategori: alanlar.kategori,
      kaynak_adi: alanlar.kaynakAdi,
      kaynak_url: alanlar.kaynakUrl,
      gorsel_url: alanlar.gorselUrl,
      video_url: alanlar.videoUrl,
    })
    .eq("id", id);
  hataKontrol(error);
}

/* ------------------------------------------------------------------ */
/* Mail ile tek tıkla onay                                             */
/* ------------------------------------------------------------------ */

export type OnayBilgisi = Haber & { onayTokeni: string };

/** En yeni taslağı onay tokeniyle birlikte döndürür (test maili için). */
export async function enYeniTaslak(): Promise<OnayBilgisi | undefined> {
  const { data, error } = await tablo()
    .select(`${ALANLAR}, onay_tokeni`)
    .eq("durum", "taslak")
    .order("olusturulma_tarihi", { ascending: false })
    .limit(1)
    .maybeSingle();
  hataKontrol(error);
  return data ? { ...haberle(data), onayTokeni: data.onay_tokeni } : undefined;
}

const TOKEN = /^[0-9a-f]{64}$/;

/** Token'a ait haberi bulur; token biçimsizse veritabanına hiç gidilmez. */
export async function haberByToken(token: string): Promise<Haber | undefined> {
  if (!TOKEN.test(token)) return undefined;
  const { data, error } = await tablo().select(ALANLAR).eq("onay_tokeni", token).maybeSingle();
  hataKontrol(error);
  return data ? haberle(data) : undefined;
}

/**
 * Token ile onay: Yalnızca "taslak" durumundaki haber yayına alınır.
 * Reddedilmiş bir haber mail linkiyle yanlışlıkla yayına giremez.
 */
export async function tokenIleYayinla(token: string): Promise<Haber | undefined> {
  if (!TOKEN.test(token)) return undefined;
  const { data, error } = await tablo()
    .update({ durum: "yayinda" })
    .eq("onay_tokeni", token)
    .eq("durum", "taslak")
    .select(ALANLAR)
    .maybeSingle();
  hataKontrol(error);
  return data ? haberle(data) : undefined;
}

/**
 * Ajanın aynı haberi ikinci kez önermemesi için: Son günlerde (durumu ne olursa olsun)
 * veritabanına girmiş haberlerin kaynak linkleri ve başlıkları.
 */
export async function sonEklenenler(
  gun: number,
): Promise<{ kaynakUrl: string; kaynakAdi: string; baslik: string; kategori: string; durum: HaberDurumu }[]> {
  const sinir = new Date(Date.now() - gun * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await tablo()
    .select("kaynak_url, kaynak_adi, baslik, kategori, durum")
    .gte("olusturulma_tarihi", sinir)
    .order("olusturulma_tarihi", { ascending: false })
    .limit(500);
  hataKontrol(error);
  return (data ?? []).map((s) => ({
    kaynakUrl: s.kaynak_url,
    kaynakAdi: s.kaynak_adi,
    baslik: s.baslik,
    kategori: s.kategori,
    durum: s.durum,
  }));
}

export type YeniTaslak = Pick<Haber, "baslik" | "ozet" | "paragraflar" | "kategori" | "kaynakAdi" | "kaynakUrl"> & {
  slug: string;
  gorselUrl?: string | null;
  videoUrl?: string | null;
};

/** Yeni taslak ekler (onay bekler). */
export const taslakEkle = (t: YeniTaslak) => haberEkle(t, "taslak");

/** Yeni haber ekler. onay_tokeni ve tarih veritabanı tarafından otomatik üretilir. */
export async function haberEkle(t: YeniTaslak, durum: HaberDurumu): Promise<OnayBilgisi> {
  const { data, error } = await tablo()
    .insert({
      slug: t.slug,
      baslik: t.baslik,
      ozet: t.ozet,
      makale: t.paragraflar.join("\n\n"),
      kategori: t.kategori,
      kaynak_adi: t.kaynakAdi,
      kaynak_url: t.kaynakUrl,
      gorsel_url: t.gorselUrl ?? null,
      video_url: t.videoUrl ?? null,
      durum,
    })
    .select(`${ALANLAR}, onay_tokeni`)
    .single();
  hataKontrol(error);
  return { ...haberle(data!), onayTokeni: data!.onay_tokeni };
}
