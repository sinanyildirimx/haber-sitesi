import "server-only";
import { geminiJson } from "./gemini";
import { supabase } from "./supabase";

/*
 * #tarihtebugün: Her gün için (gün/ay) dünya ve Türkiye tarihindeki en önemli olaylar.
 * Yapay zeka önem sırasına göre 1–4 olay seçer; o gün gerçekten önemli tek olay varsa yalnızca onu döndürür.
 * Sonuç Supabase "tarihte_bugun" tablosuna günün tarihiyle kaydedilir ve gün boyunca oradan okunur.
 */

export type TarihOlayi = { yil: number; baslik: string; aciklama: string; kapsam: "dunya" | "turkiye" };
export type TarihteBugun = { tarih: string; olaylar: TarihOlayi[] };

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

const tablo = () => supabase().from("tarihte_bugun");

/** Türkiye saatine göre bugünün tarihi: "2026-11-15" */
export function bugunIstanbul(simdi = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(simdi);
}

export function gunAyMetni(tarih: string): string {
  const [, ay, gun] = tarih.split("-").map(Number);
  return `${gun} ${AYLAR[ay - 1]}`;
}

function temizle(ham: unknown): TarihOlayi[] {
  const liste = Array.isArray(ham) ? ham : [];
  const buYil = new Date().getFullYear();
  return liste
    .map((o) => ({
      yil: Number(o?.yil),
      baslik: String(o?.baslik ?? "").trim(),
      aciklama: String(o?.aciklama ?? "").trim(),
      kapsam: o?.kapsam === "turkiye" ? ("turkiye" as const) : ("dunya" as const),
    }))
    .filter((o) => Number.isInteger(o.yil) && o.yil !== 0 && o.yil < buYil && o.baslik)
    .slice(0, 4);
}

export async function tarihteBugunGetir(tarih = bugunIstanbul()): Promise<TarihteBugun | undefined> {
  const { data, error } = await tablo().select("tarih, olaylar").eq("tarih", tarih).maybeSingle();
  if (error) throw new Error(`Veritabanı hatası: ${error.message}`);
  if (!data) return undefined;
  const olaylar = temizle(data.olaylar);
  return olaylar.length ? { tarih: data.tarih, olaylar } : undefined;
}

async function uret(tarih: string): Promise<TarihOlayi[]> {
  const gunAy = gunAyMetni(tarih);
  const sistem = `Sen titiz bir tarihçi ve Polomp adlı Türkçe haber sitesinin "#tarihtebugün" editörüsün.
Görevin: ${gunAy} tarihinde (herhangi bir yılda) dünya tarihinde ve Türkiye tarihinde gerçekleşmiş olayları
ÖNEM SIRASINA göre analiz edip yalnızca GERÇEKTEN ÇOK ÖNEMLİ olanları seçmek.

KURALLAR:
- En önemliden başlayarak sırala. En fazla 4 olay.
- DİNAMİK SAYI: Yalnızca tarihe yön vermiş, geniş kitlelerce bilinen, ders kitaplarına girmiş olayları al.
  O gün böyle yalnızca 1 olay varsa SADECE 1 olay döndür; listeyi sıradan/küçük olaylarla ASLA doldurma.
- Türkiye tarihi (Osmanlı dahil) ve dünya tarihi birlikte değerlendirilir; Türkiye için çok önemli bir olay varsa mutlaka dahil et.
- Doğruluk her şeyden önemli: Olayın tam olarak ${gunAy} tarihinde gerçekleştiğinden KESİN emin değilsen dahil etme.
  Tarih tartışmalıysa ya da takvim farkı (Rumi/Julyen) nedeniyle belirsizse dahil etme. Uydurma bilgi YASAK.
- Siyasi polemik ve güncel siyaset içerme; tarihî olayları tarafsız ve bilgilendirici anlat.
- baslik: kısa, yalın Türkçe başlık (en fazla ~80 karakter). aciklama: olayın neden önemli olduğunu anlatan tek cümle (en fazla ~200 karakter).
- kapsam: "turkiye" (Türkiye/Osmanlı tarihi) ya da "dunya".

Yanıtı yalnızca şu JSON biçiminde ver:
{"olaylar":[{"yil":1923,"baslik":"...","aciklama":"...","kapsam":"turkiye"}]}`;

  const sonuc = await geminiJson<{ olaylar: unknown }>(sistem, `Tarih: ${gunAy}`);
  return temizle(sonuc.olaylar);
}

/** Bugünün kaydı yoksa (ya da yenile=true ise) yapay zekayla üretip kaydeder. */
export async function tarihteBugunuHazirla({ tarih = bugunIstanbul(), yenile = false } = {}): Promise<
  TarihteBugun & { yeni: boolean }
> {
  if (!yenile) {
    const mevcut = await tarihteBugunGetir(tarih);
    if (mevcut) return { ...mevcut, yeni: false };
  }
  const olaylar = await uret(tarih);
  if (olaylar.length === 0) throw new Error("Yapay zeka #tarihtebugün için olay döndürmedi.");
  const { error } = await tablo().upsert({ tarih, olaylar, olusturulma_tarihi: new Date().toISOString() }, { onConflict: "tarih" });
  if (error) throw new Error(`Veritabanı hatası: ${error.message}`);
  return { tarih, olaylar, yeni: true };
}
