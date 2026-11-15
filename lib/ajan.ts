import "server-only";
import { taslakBildirimiGonder } from "./eposta";
import { geminiJson } from "./gemini";
import { sonEklenenler, taslakEkle } from "./haberler";
import { gecerliKategori, KATEGORI_SLUGLARI, type KategoriSlug } from "./kategoriler";
import { KAYNAKLAR } from "./kaynaklar";
import { gorseliDogrula, kaynaklariTara, sayfayiIncele, type Aday } from "./rss";
import { slugla } from "./slug";

/*
 * Polomp AI Haber Derleme Ajanı
 * 1) RSS kaynaklarını tarar  2) yasaklı konuları eler ve en iyi haberleri seçer
 * 3) her biri için özgün Türkçe derleme yazar  4) "taslak" (onay bekliyor) olarak kaydeder
 * 5) tam metinli onay mailini gönderir. Hiçbir haber onaysız yayınlanmaz.
 */

export type AjanAyari = { gun: number; adet: number };

export type AjanRaporu = {
  taranacakKaynak: number;
  adaySayisi: number;
  secilen: number;
  kaydedilen: { baslik: string; kategori: string; kaynak: string; mail: boolean; gorsel: boolean; video: boolean }[];
  elenen: { baslik: string; neden: string }[];
  kaynakHatalari: string[];
  hatalar: string[];
  sureSn: number;
};

/* Yapay zekaya gitmeden önce bariz yasaklı konuları ucuzca ele (asıl eleme yapay zekada). */
const YASAKLI_KELIMELER =
  /(?<!\p{L})(cinayet|öldürül|öldürdü|bıçakla|tutuklan|tutuklama|gözaltı|iddianame|savcılık|magazin|dedikodu|boşan|murder|homicide|stabbing|shot dead|arrested|indicted|celebrity|gossip|divorce|rape\b)/iu;

const KAYNAK_BASINA_EN_FAZLA = 25;
const YAZIM_GRUBU = 5;
const SURE_SINIRI_MS = 230_000;

const EDITORYAL_KURALLAR = `
KESİN YASAKLAR — aşağıdaki konulara değen hiçbir haberi SEÇME / YAZMA:
- İç siyaset polemikleri, parti çekişmeleri, seçim kavgaları, siyasetçilerin birbirine yönelik açıklamaları
- Siyasi tutuklamalar, gözaltılar, davalar, mahkeme süreçleri ve her türlü adli vaka
- Cinayet, şiddet, savaş sahneleri, terör, kaza/felaket dramı odaklı haberler
- Magazin, ünlüler, dedikodu, özel hayat
- Kişisel veri içeren ya da sıradan bir bireyi teşhir eden haberler
- Reklam/ürün tanıtımı, indirim, fiyat ve kampanya haberleri, telefon/oyun söylentileri

UYGUN KONULAR — kalıcı bilgi değeri olan, okuru eğiten haberler:
- Bilim: yeni keşifler, araştırma sonuçları, sağlık bilimi, doğa ve iklim bilimi
- Teknoloji: önemli teknolojik gelişmeler, mühendislik, enerji, yarı iletkenler
- Yapay Zeka: yeni modeller, araştırmalar, yapay zekanın bilim ve topluma etkisi (polemik değil, bilgi)
- Tarih: arkeolojik keşifler, tarihî buluntular ve araştırmalar
- Küresel Gündem: iklim zirveleri (COP31 gibi), uzay görevleri, uluslararası bilim ve sağlık kararları, BM/WHO gibi kuruluşların küresel önemdeki kararları
`.trim();

const KATEGORI_ACIKLAMASI = `Kategori şu değerlerden biri olmalı: ${KATEGORI_SLUGLARI.join(", ")}`;

type Secim = { secilenler: { no: number; kategori: string }[] };
type Yazim = {
  haberler: {
    no: number;
    uygun: boolean;
    red_nedeni?: string;
    baslik?: string;
    ozet?: string;
    paragraflar?: string[];
    kategori?: string;
  }[];
};

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

function tarihTr(iso: string) {
  return new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" });
}

async function sec(adaylar: Aday[], oncekiler: string[], adet: number): Promise<Secim["secilenler"]> {
  const liste = adaylar
    .map((a, i) => `[${i}] (${a.kaynakAdi} · ${tarihTr(a.tarih)}) ${a.baslik} — ${a.aciklama.slice(0, 220)}`)
    .join("\n");

  const sistem = `Sen Polomp adlı Türkçe bilim, teknoloji ve kültür haber sitesinin kıdemli editörüsün.
Görevin, sana verilen RSS haber adayları listesinden okura en değerli, en ilgi çekici ve güvenilir haberleri seçmek.

${EDITORYAL_KURALLAR}

SEÇİM İLKELERİ:
- En fazla ${adet} haber seç. Yeterince iyi aday yoksa daha az seç; kalitesiz haberle sayıyı doldurma.
- Aynı olayı anlatan birden fazla adaydan yalnızca en kapsamlı olanı seç.
- "Daha önce yayımlananlar" listesindeki konularla aynı olan haberleri seçme.
- Kategorilerde çeşitlilik sağlamaya çalış (hepsi aynı alandan olmasın), ama kaliteden ödün verme.
- Önemli, kalıcı ve eğitici gelişmeleri; dar teknik makaleler, ürün incelemeleri ve rutin duyurulara tercih et.
- ${KATEGORI_ACIKLAMASI}

Yanıtı yalnızca şu JSON biçiminde ver:
{"secilenler":[{"no":<aday numarası>,"kategori":"<kategori>"}]}`;

  const istem = `Daha önce yayımlananlar / önerilenler (tekrar etme):
${oncekiler.length ? oncekiler.map((b) => `- ${b}`).join("\n") : "(yok)"}

ADAYLAR:
${liste}`;

  const sonuc = await geminiJson<Secim>(sistem, istem);
  const gorulen = new Set<number>();
  return (sonuc.secilenler ?? [])
    .filter((s) => Number.isInteger(s.no) && s.no >= 0 && s.no < adaylar.length && !gorulen.has(s.no) && (gorulen.add(s.no), true))
    .slice(0, adet);
}

async function yaz(grup: { no: number; aday: Aday; kategori: string; metin: string }[]): Promise<Yazim["haberler"]> {
  const sistem = `Sen Polomp adlı Türkçe bilim, teknoloji ve kültür haber sitesinin yazarısın.
Sana verilen kaynak haberlerden, Türkçe okur için özgün DERLEME makaleler yazıyorsun.

${EDITORYAL_KURALLAR}

YAZIM KURALLARI:
- Telif: Kaynak metni ASLA birebir kopyalama ya da cümle cümle çevirme. Bilgiyi anla, kendi cümlelerinle, kendi kurgunla yeniden anlat. Uzun alıntı yapma.
- Başlık: Merak uyandıran ama clickbait OLMAYAN, dürüst ve bilgilendirici bir Türkçe başlık (en fazla ~90 karakter). "Şok", "inanamayacaksınız", "bakın ne oldu" gibi kalıplar YASAK. Başlıkta abartı veya yanıltma olmasın.
- Özet: Haberin özünü veren, okuru içeri çeken 1-2 cümlelik giriş (en fazla ~280 karakter).
- Makale: TAM OLARAK 3 ya da 4 paragraf. Akıcı, eğitici, sade bir Türkçe. Teknik kavramları kısaca açıkla, konunun neden önemli olduğunu ve arka planını anlat. Her paragraf 3-6 cümle.
- Yalnızca kaynakta yer alan ya da genel kabul görmüş bilgileri kullan; uydurma rakam, isim, tarih veya alıntı EKLEME. Kaynakta belirsiz olan şeyleri kesinmiş gibi yazma.
- Kişisel veri (sıradan bireylerin isimleri, adresleri vb.) kullanma.
- Kaynak metin incelendiğinde haber yasaklı bir konuya giriyorsa ya da derleme yazmaya yetecek bilgi yoksa: "uygun": false yap ve "red_nedeni" yaz.
- ${KATEGORI_ACIKLAMASI}

Yanıtı yalnızca şu JSON biçiminde ver (her haber için bir öğe):
{"haberler":[{"no":<numara>,"uygun":true,"baslik":"...","ozet":"...","paragraflar":["...","...","..."],"kategori":"..."}]}
Uygun değilse: {"no":<numara>,"uygun":false,"red_nedeni":"..."}`;

  const istem = grup
    .map(
      (g) => `=== HABER no=${g.no} ===
Kaynak: ${g.aday.kaynakAdi} (${g.aday.alan})
Önerilen kategori: ${g.kategori}
Orijinal başlık: ${g.aday.baslik}
RSS özeti: ${g.aday.aciklama}
Kaynak metin:
${g.metin || "(sayfa metni alınamadı; yalnızca RSS özetini kullan — bilgi yetersizse uygun:false yap)"}`,
    )
    .join("\n\n");

  const sonuc = await geminiJson<Yazim>(sistem, istem);
  return sonuc.haberler ?? [];
}

export async function haberAjaniniCalistir({ gun, adet }: AjanAyari): Promise<AjanRaporu> {
  const baslangic = Date.now();
  const rapor: AjanRaporu = {
    taranacakKaynak: KAYNAKLAR.length,
    adaySayisi: 0,
    secilen: 0,
    kaydedilen: [],
    elenen: [],
    kaynakHatalari: [],
    hatalar: [],
    sureSn: 0,
  };
  const bitir = () => ((rapor.sureSn = Math.round((Date.now() - baslangic) / 1000)), rapor);

  // 1) Tara
  const sinir = new Date(Date.now() - gun * 24 * 60 * 60 * 1000);
  const [{ adaylar: hepsi, hatalar }, oncekiler] = await Promise.all([
    kaynaklariTara(KAYNAKLAR, sinir),
    sonEklenenler(30),
  ]);
  rapor.kaynakHatalari = hatalar;

  // 2) Ön eleme: daha önce işlenmiş linkler, bariz yasaklı başlıklar, kaynak başına üst sınır
  const islenmis = new Set(oncekiler.map((o) => o.kaynakUrl));
  const kaynakSayaci = new Map<string, number>();
  const adaylar = hepsi
    .filter((a) => !islenmis.has(a.link))
    .filter((a) => !YASAKLI_KELIMELER.test(`${a.baslik} ${a.aciklama.slice(0, 200)}`))
    .sort((a, b) => b.tarih.localeCompare(a.tarih))
    .filter((a) => {
      const n = (kaynakSayaci.get(a.kaynakAdi) ?? 0) + 1;
      kaynakSayaci.set(a.kaynakAdi, n);
      return n <= KAYNAK_BASINA_EN_FAZLA;
    });
  rapor.adaySayisi = adaylar.length;
  if (adaylar.length === 0) return bitir();

  // 3) Seç
  const secimler = await sec(adaylar, oncekiler.slice(0, 150).map((o) => o.baslik), adet);
  rapor.secilen = secimler.length;
  if (secimler.length === 0) return bitir();

  // 4) Kaynak sayfalarını paralel oku: metin + orijinal ana görsel + gömülü video
  const hazir = await Promise.all(
    secimler.map(async (s) => {
      const aday = adaylar[s.no];
      const sayfa = await sayfayiIncele(aday.link);
      // Aynı kaynaktan başka bir haber: Site her habere aynı genel görseli koyuyorsa yakalamak için.
      const kardes = hepsi.find((a) => a.kaynakAdi === aday.kaynakAdi && a.link !== aday.link)?.link;
      const gorsel =
        (await gorseliDogrula(sayfa.gorsel, kardes)) ?? (await gorseliDogrula(aday.rssGorsel, kardes));
      return {
        no: s.no,
        aday,
        kategori: gecerliKategori(s.kategori) ? s.kategori : "bilim",
        metin: sayfa.metin,
        gorsel,
        video: sayfa.video ?? aday.rssVideo,
      };
    }),
  );
  // Aynı görsel birden çok farklı haberde çıktıysa habere özgü değildir (genel kapak/logo): kullanma.
  const gorselSayisi = new Map<string, number>();
  for (const h of hazir) if (h.gorsel) gorselSayisi.set(h.gorsel, (gorselSayisi.get(h.gorsel) ?? 0) + 1);
  for (const h of hazir) if (h.gorsel && gorselSayisi.get(h.gorsel)! > 1) h.gorsel = null;

  // 5) Gruplar halinde yaz → kaydet → mail
  for (let i = 0; i < hazir.length; i += YAZIM_GRUBU) {
    if (Date.now() - baslangic > SURE_SINIRI_MS) {
      rapor.hatalar.push(`Süre sınırına yaklaşıldı; ${hazir.length - i} haber bu çalıştırmada yazılmadı.`);
      break;
    }
    const grup = hazir.slice(i, i + YAZIM_GRUBU);
    let yazilar: Yazim["haberler"];
    try {
      yazilar = await yaz(grup);
    } catch (e) {
      rapor.hatalar.push(`Yazım hatası: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }

    for (const g of grup) {
      const y = yazilar.find((x) => x.no === g.no);
      if (!y || !y.uygun) {
        rapor.elenen.push({ baslik: g.aday.baslik, neden: y?.red_nedeni || "Yapay zeka yanıt vermedi" });
        continue;
      }
      const paragraflar = (y.paragraflar ?? []).map((p) => String(p).trim()).filter(Boolean);
      const baslik = String(y.baslik ?? "").trim();
      const ozet = String(y.ozet ?? "").trim();
      if (!baslik || !ozet || paragraflar.length < 3) {
        rapor.elenen.push({ baslik: g.aday.baslik, neden: "Eksik/kısa metin üretildi" });
        continue;
      }
      const kategori: KategoriSlug = gecerliKategori(y.kategori) ? y.kategori : (g.kategori as KategoriSlug);

      try {
        const haber = await taslakEkle({
          slug: slugla(baslik),
          baslik,
          ozet,
          paragraflar: paragraflar.slice(0, 5),
          kategori,
          kaynakAdi: g.aday.kaynakAdi,
          kaynakUrl: g.aday.link,
          gorselUrl: g.gorsel,
          videoUrl: g.video,
        });
        let mail = true;
        try {
          await taslakBildirimiGonder(haber);
        } catch (e) {
          mail = false;
          rapor.hatalar.push(`Mail gönderilemedi (${baslik}): ${e instanceof Error ? e.message : String(e)}`);
        }
        rapor.kaydedilen.push({ baslik, kategori, kaynak: g.aday.kaynakAdi, mail, gorsel: !!g.gorsel, video: !!g.video });
        await bekle(700); // Resend ücretsiz plan: saniyede en fazla 2 istek
      } catch (e) {
        rapor.hatalar.push(`Kaydedilemedi (${baslik}): ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  return bitir();
}
