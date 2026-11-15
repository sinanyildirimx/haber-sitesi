import "server-only";
import { geminiJson } from "./gemini";
import { haberEkle, sonEklenenler } from "./haberler";
import { gecerliKategori, KATEGORI_SLUGLARI, KATEGORILER, type KategoriSlug } from "./kategoriler";
import { KAYNAKLAR } from "./kaynaklar";
import { gorseliDogrula, kaynaklariTara, sayfayiIncele, type Aday } from "./rss";
import { slugla } from "./slug";

/*
 * Polomp AI Haber Derleme Ajanı
 * 1) RSS kaynaklarını tarar  2) yasaklı konuları ve son yayınlanan sitelerin haberlerini eler (rotasyon)
 * 3) en iyi haberi seçer  4) özgün Türkçe derleme yazar  5) doğrudan "yayinda" olarak kaydeder.
 * Onay maili şimdilik kapalı. Saatlik çalışır (GitHub Actions); gece yasağı app/api/ajan/route.ts içinde.
 */

export type AjanAyari = { gun: number; adet: number };

export type AjanRaporu = {
  taranacakKaynak: number;
  adaySayisi: number;
  rotasyondaBeklenen: string[];
  secilen: number;
  kaydedilen: { baslik: string; kategori: string; kaynak: string; gorsel: boolean; video: boolean }[];
  elenen: { baslik: string; neden: string }[];
  kaynakHatalari: string[];
  hatalar: string[];
  sureSn: number;
};

/* Yapay zekaya gitmeden önce bariz yasaklı konuları ucuzca ele (asıl eleme yapay zekada). */
const YASAKLI_KELIMELER =
  /(?<!\p{L})(cinayet|öldürül|öldürdü|bıçakla|silahlı saldırı|tutuklan|tutuklama|gözaltı|iddianame|savcılık|mahkeme|davası|dolandırıcı|sahtekâr|sahtekar|vurgun|aldatıl|magazin|dedikodu|boşan|milletvekili|cumhurbaşkanı|muhalefet|inanamayacaksınız|bakın ne|murder|homicide|stabbing|shot dead|arrested|indicted|lawsuit|sued\b|scam|fraud|celebrity|gossip|divorce|rape\b|senator|congress|parliament|white house|you won'?t believe)/iu;

/** Bir kaynaktan yapay zekaya en fazla bu kadar aday gider (liste dengeli kalsın). */
const KAYNAK_BASINA_EN_FAZLA = 6;
/** Son bu kadar yayında kullanılan siteler bu çalıştırmada aday olamaz (kaynak rotasyonu). */
const ROTASYON_PENCERESI = 4;
/** Seçilen haber yazımda elenirse sıradaki yedeklerle denenir. */
const YEDEK_SAYISI = 3;
const SURE_SINIRI_MS = 230_000;

const EDITORYAL_KURALLAR = `
YALNIZCA ŞU 7 KATEGORİ: Tarih, Bilim, Teknoloji, Yapay Zeka, Oyun, Otomobil, Eğlence (sinema, dizi, müzik, kültür-sanat).
Bu alanlara girmeyen hiçbir haberi SEÇME / YAZMA.

KESİN YASAKLAR — aşağıdakilere en ufak biçimde değen haberi SEÇME / YAZMA:
- Siyaset: siyasi haberler, siyaset polemikleri, parti/seçim/hükümet tartışmaları, siyasetçilerin açıklamaları, savaş ve diplomatik krizler
- Cinayet, şiddet, terör, saldırı, kaza/felaket dramı
- Adli olaylar: tutuklama, gözaltı, dava, mahkeme, soruşturma, suç haberleri
- Dolandırıcılık, aldatma, sahtekârlık, vurgun tarzı haberler
- Magazin, ünlülerin özel hayatı, ilişkiler, dedikodu
- Clickbait: abartılı, yanıltıcı, merak tuzağı başlıklar ve içi boş haberler
- Kişisel veri içeren ya da sıradan bir bireyi teşhir eden haberler
- Reklam/ürün tanıtımı, indirim, fiyat ve kampanya haberleri, doğrulanmamış söylentiler

KATEGORİ REHBERİ:
- tarih: arkeolojik keşifler, tarihî buluntular, tarih araştırmaları
- bilim: keşifler, araştırma sonuçları, uzay, sağlık bilimi, doğa ve iklim bilimi
- teknoloji: önemli teknolojik gelişmeler, donanım, yazılım, mühendislik, enerji
- yapay-zeka: yeni modeller, araştırmalar, yapay zekanın bilim ve topluma etkisi (polemik değil, bilgi)
- oyun: önemli oyun duyuruları, çıkışlar, oyun endüstrisi ve kültürü
- otomobil: yeni modeller, elektrikli araçlar, otomotiv teknolojisi
- eglence: sinema, dizi, müzik, kitap, kültür-sanat etkinlikleri ve eserleri (ünlülerin özel hayatı DEĞİL)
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

const IKILI_UZANTILAR = /^(com|net|org|gov|edu|gen|bel|k12|av|co|ac)\.(tr|uk|jp|au)$/;

/** Rotasyon için sitenin kök alan adı: "tr.motor1.com" → "motor1.com", "www.aa.com.tr" → "aa.com.tr". */
export function siteAlani(url: string): string {
  try {
    const parcalar = new URL(url).hostname.toLowerCase().replace(/^www\./, "").split(".");
    const son2 = parcalar.slice(-2).join(".");
    return IKILI_UZANTILAR.test(son2) ? parcalar.slice(-3).join(".") : son2;
  } catch {
    return url;
  }
}

function tarihTr(iso: string) {
  return new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" });
}

async function sec(
  adaylar: Aday[],
  oncekiler: string[],
  sonKategoriler: string[],
  adet: number,
): Promise<Secim["secilenler"]> {
  const liste = adaylar
    .map((a, i) => `[${i}] (${a.kaynakAdi} · ${tarihTr(a.tarih)}) ${a.baslik} — ${a.aciklama.slice(0, 200)}`)
    .join("\n");

  const sistem = `Sen Polomp adlı Türkçe tarih, bilim, teknoloji, oyun, otomobil ve eğlence haber sitesinin kıdemli editörüsün.
Görevin, sana verilen RSS haber adayları listesinden okura en değerli, en ilgi çekici ve güvenilir haberleri seçmek.

${EDITORYAL_KURALLAR}

SEÇİM İLKELERİ:
- En fazla ${adet} haber seç ve EN İYİDEN BAŞLAYARAK sırala (ilk seçilen yayınlanacak, diğerleri yedektir).
  Yeterince iyi aday yoksa daha az seç; kalitesiz haberle sayıyı doldurma. Hiç uygun yoksa boş liste döndür.
- Aynı olayı anlatan birden fazla adaydan yalnızca en kapsamlı olanı seç.
- "Daha önce yayımlananlar" listesindeki konularla aynı olan haberleri seçme.
- Kategori çeşitliliği: Son yayınlanan haberlerin kategorileri: ${sonKategoriler.join(", ") || "(yok)"}.
  Eşit kalitede adaylar arasında bunlardan farklı bir kategoriyi tercih et.
- Kaynak çeşitliliği: Seçtiğin haberler farklı kaynaklardan olsun.
- Türkiye'deki okuru da ilgilendiren gelişmelere öncelik ver; Türkçe ve yabancı kaynakları dengeli kullan.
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

async function yaz(g: { no: number; aday: Aday; kategori: string; metin: string }): Promise<Yazim["haberler"][number] | undefined> {
  const sistem = `Sen Polomp adlı Türkçe tarih, bilim, teknoloji, oyun, otomobil ve eğlence haber sitesinin yazarısın.
Sana verilen kaynak haberden, Türkçe okur için özgün bir DERLEME makale yazıyorsun.

${EDITORYAL_KURALLAR}

YAZIM KURALLARI:
- Telif: Kaynak metni ASLA birebir kopyalama ya da cümle cümle çevirme. Bilgiyi anla, kendi cümlelerinle, kendi kurgunla yeniden anlat. Uzun alıntı yapma.
- Başlık: Merak uyandıran ama clickbait OLMAYAN, dürüst ve bilgilendirici bir Türkçe başlık (en fazla ~90 karakter). "Şok", "inanamayacaksınız", "bakın ne oldu" gibi kalıplar YASAK. Başlıkta abartı veya yanıltma olmasın.
- Özet: Haberin özünü veren, okuru içeri çeken 1-2 cümlelik giriş (en fazla ~280 karakter).
- Makale: TAM OLARAK 3 ya da 4 paragraf. Akıcı, eğitici, sade bir Türkçe. Teknik kavramları kısaca açıkla, konunun neden önemli olduğunu ve arka planını anlat. Her paragraf 3-6 cümle.
- Yalnızca kaynakta yer alan ya da genel kabul görmüş bilgileri kullan; uydurma rakam, isim, tarih veya alıntı EKLEME. Kaynakta belirsiz olan şeyleri kesinmiş gibi yazma.
- Kişisel veri (sıradan bireylerin isimleri, adresleri vb.) kullanma.
- Kaynak metin incelendiğinde haber yasaklı bir konuya giriyorsa, 7 kategoriden birine uymuyorsa ya da derleme yazmaya yetecek bilgi yoksa: "uygun": false yap ve "red_nedeni" yaz.
- ${KATEGORI_ACIKLAMASI}

Yanıtı yalnızca şu JSON biçiminde ver:
{"haberler":[{"no":<numara>,"uygun":true,"baslik":"...","ozet":"...","paragraflar":["...","...","..."],"kategori":"..."}]}
Uygun değilse: {"haberler":[{"no":<numara>,"uygun":false,"red_nedeni":"..."}]}`;

  const istem = `=== HABER no=${g.no} ===
Kaynak: ${g.aday.kaynakAdi} (${g.aday.alan})
Önerilen kategori: ${g.kategori}
Orijinal başlık: ${g.aday.baslik}
RSS özeti: ${g.aday.aciklama}
Kaynak metin:
${g.metin || "(sayfa metni alınamadı; yalnızca RSS özetini kullan — bilgi yetersizse uygun:false yap)"}`;

  const sonuc = await geminiJson<Yazim>(sistem, istem);
  return (sonuc.haberler ?? []).find((x) => x.no === g.no) ?? sonuc.haberler?.[0];
}

export async function haberAjaniniCalistir({ gun, adet }: AjanAyari): Promise<AjanRaporu> {
  const baslangic = Date.now();
  const rapor: AjanRaporu = {
    taranacakKaynak: KAYNAKLAR.length,
    adaySayisi: 0,
    rotasyondaBeklenen: [],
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

  // 2) Kaynak rotasyonu: Son yayınlanan haberlerin siteleri bu turda aday olamaz.
  const sonYayinlar = oncekiler.filter((o) => o.durum === "yayinda");
  const yasakliSiteler = (pencere: number) => new Set(sonYayinlar.slice(0, pencere).map((o) => siteAlani(o.kaynakUrl)));

  // 3) Ön eleme: daha önce işlenmiş linkler, bariz yasaklı başlıklar, kaynak başına üst sınır
  const islenmis = new Set(oncekiler.map((o) => o.kaynakUrl));
  const temiz = hepsi
    .filter((a) => !islenmis.has(a.link))
    .filter((a) => !YASAKLI_KELIMELER.test(`${a.baslik} ${a.aciklama.slice(0, 200)}`))
    .sort((a, b) => b.tarih.localeCompare(a.tarih));

  // Rotasyon penceresi çok dar bırakırsa pencere küçültülür; ama art arda aynı site (pencere=1) asla olmaz.
  let adaylar: Aday[] = [];
  for (let pencere = ROTASYON_PENCERESI; pencere >= 1; pencere--) {
    const yasak = yasakliSiteler(pencere);
    adaylar = temiz.filter((a) => !yasak.has(siteAlani(a.link)));
    rapor.rotasyondaBeklenen = [...yasak];
    if (adaylar.length >= 10 || pencere === 1) break;
  }
  const kaynakSayaci = new Map<string, number>();
  adaylar = adaylar.filter((a) => {
    const n = (kaynakSayaci.get(a.kaynakAdi) ?? 0) + 1;
    kaynakSayaci.set(a.kaynakAdi, n);
    return n <= KAYNAK_BASINA_EN_FAZLA;
  });
  rapor.adaySayisi = adaylar.length;
  if (adaylar.length === 0) return bitir();

  // 4) Seç (yayınlanacak sayı + yedekler, en iyiden sıralı)
  const sonKategoriler = sonYayinlar.slice(0, 5).map((o) => KATEGORILER[o.kategori as KategoriSlug]?.ad ?? o.kategori);
  const secimler = await sec(
    adaylar,
    oncekiler.slice(0, 150).map((o) => o.baslik),
    sonKategoriler,
    adet + YEDEK_SAYISI,
  );
  rapor.secilen = secimler.length;

  // 5) Sırayla: kaynak sayfasını oku → yaz → doğrudan yayına al. Hedef sayıya ulaşınca dur.
  const kullanilanSiteler = new Set<string>();
  for (const s of secimler) {
    if (rapor.kaydedilen.length >= adet) break;
    if (Date.now() - baslangic > SURE_SINIRI_MS) {
      rapor.hatalar.push("Süre sınırına yaklaşıldı; kalan haberler bu çalıştırmada yazılmadı.");
      break;
    }
    const aday = adaylar[s.no];
    const site = siteAlani(aday.link);
    if (kullanilanSiteler.has(site)) continue; // aynı çalıştırmada da aynı siteden ikinci haber yok

    const sayfa = await sayfayiIncele(aday.link);
    // Aynı kaynaktan başka bir haber: Site her habere aynı genel görseli koyuyorsa yakalamak için.
    const kardes = hepsi.find((a) => a.kaynakAdi === aday.kaynakAdi && a.link !== aday.link)?.link;
    const gorsel = (await gorseliDogrula(sayfa.gorsel, kardes)) ?? (await gorseliDogrula(aday.rssGorsel, kardes));
    const video = sayfa.video ?? aday.rssVideo;
    const onerilen = gecerliKategori(s.kategori) ? s.kategori : "bilim";

    let y: Awaited<ReturnType<typeof yaz>>;
    try {
      y = await yaz({ no: s.no, aday, kategori: onerilen, metin: sayfa.metin });
    } catch (e) {
      rapor.hatalar.push(`Yazım hatası: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    if (!y || !y.uygun) {
      rapor.elenen.push({ baslik: aday.baslik, neden: y?.red_nedeni || "Yapay zeka yanıt vermedi" });
      continue;
    }
    const paragraflar = (y.paragraflar ?? []).map((p) => String(p).trim()).filter(Boolean);
    const baslik = String(y.baslik ?? "").trim();
    const ozet = String(y.ozet ?? "").trim();
    if (!baslik || !ozet || paragraflar.length < 3) {
      rapor.elenen.push({ baslik: aday.baslik, neden: "Eksik/kısa metin üretildi" });
      continue;
    }
    if (YASAKLI_KELIMELER.test(`${baslik} ${ozet}`)) {
      rapor.elenen.push({ baslik, neden: "Yazılan metin yasaklı bir konuya değiyor" });
      continue;
    }
    const kategori: KategoriSlug = gecerliKategori(y.kategori) ? y.kategori : onerilen;

    try {
      await haberEkle(
        {
          slug: slugla(baslik),
          baslik,
          ozet,
          paragraflar: paragraflar.slice(0, 5),
          kategori,
          kaynakAdi: aday.kaynakAdi,
          kaynakUrl: aday.link,
          gorselUrl: gorsel,
          videoUrl: video,
        },
        "yayinda",
      );
      kullanilanSiteler.add(site);
      rapor.kaydedilen.push({ baslik, kategori, kaynak: aday.kaynakAdi, gorsel: !!gorsel, video: !!video });
    } catch (e) {
      rapor.hatalar.push(`Kaydedilemedi (${baslik}): ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return bitir();
}
