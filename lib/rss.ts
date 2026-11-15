import type { Kaynak } from "./kaynaklar";
import { guvenliUrl, videoyuNormallestir, youtubeIzle } from "./medya";

/*
 * Bağımlılıksız, basit RSS / Atom okuyucu, makale metni ve medya (görsel/video) çıkarıcı.
 * Amaç mükemmel ayrıştırma değil; başlık, link, tarih, kısa açıklama ve ana görseli güvenilir biçimde almak.
 */

export type Aday = {
  kaynakAdi: string;
  alan: string;
  baslik: string;
  link: string;
  /** ISO tarih */
  tarih: string;
  aciklama: string;
  /** RSS'teki medya alanından gelen görsel / video (varsa) */
  rssGorsel: string | null;
  rssVideo: string | null;
};

const TARAYICI = "Mozilla/5.0 (compatible; PolompHaberAjani/1.0; +https://haber-sitesi-six.vercel.app)";

const VARLIKLAR: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};

const varlikCoz = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (t, ad) => VARLIKLAR[ad.toLowerCase()] ?? t);

export function metneCevir(html: string): string {
  return varlikCoz(
    html
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function etiket(blok: string, ...adlar: string[]): string {
  for (const ad of adlar) {
    const m = blok.match(new RegExp(`<${ad}(?:\\s[^>]*)?>([\\s\\S]*?)</${ad}>`, "i"));
    if (m) return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
  }
  return "";
}

/** <tag a="1" b='2'> içindeki öznitelikleri sözlük olarak döndürür. */
function oznitelikler(etiketMetni: string): Record<string, string> {
  const o: Record<string, string> = {};
  for (const m of etiketMetni.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    o[m[1].toLowerCase()] = varlikCoz(m[2] ?? m[3] ?? "");
  }
  return o;
}

function atomLink(blok: string): string {
  const linkler = [...blok.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]);
  const uygun = linkler.find((a) => !/rel=["'](?!alternate)/i.test(a)) ?? linkler[0];
  return uygun?.match(/href=["']([^"']+)["']/i)?.[1] ?? "";
}

/** RSS öğesindeki media:content / media:thumbnail / enclosure alanlarından görsel ve video. */
function rssMedya(blok: string): { gorsel: string | null; video: string | null } {
  let gorsel: string | null = null;
  let video: string | null = null;
  for (const m of blok.matchAll(/<(media:content|media:thumbnail|enclosure)\b([^>]*)\/?>/gi)) {
    const a = oznitelikler(m[2]);
    const url = a.url ?? a.href;
    const tur = `${a.type ?? ""} ${a.medium ?? ""}`.toLowerCase();
    if (!url) continue;
    if (!video && /video/.test(tur)) video = videoyuNormallestir(url);
    else if (!gorsel && (/image/.test(tur) || m[1].toLowerCase() === "media:thumbnail" || /\.(jpe?g|png|webp)(\?|$)/i.test(url)))
      gorsel = guvenliUrl(url);
  }
  return { gorsel, video };
}

export function ayristir(xml: string, kaynak: Kaynak): Aday[] {
  const bloklar = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]);
  const sonuc: Aday[] = [];
  for (const b of bloklar) {
    const baslik = metneCevir(etiket(b, "title"));
    let link = metneCevir(etiket(b, "link")) || atomLink(b) || metneCevir(etiket(b, "guid"));
    link = link.trim();
    const tarihHam = etiket(b, "pubDate", "published", "updated", "dc:date");
    const tarih = new Date(metneCevir(tarihHam));
    const aciklama = metneCevir(etiket(b, "description", "summary", "content:encoded", "content")).slice(0, 500);
    if (!baslik || !/^https?:\/\//i.test(link) || Number.isNaN(tarih.getTime())) continue;
    const medya = rssMedya(b);
    sonuc.push({
      kaynakAdi: kaynak.ad,
      alan: kaynak.alan,
      baslik,
      link,
      tarih: tarih.toISOString(),
      aciklama,
      rssGorsel: medya.gorsel,
      rssVideo: medya.video,
    });
  }
  return sonuc;
}

async function getir(url: string, zamanAsimiMs: number): Promise<string> {
  const yanit = await fetch(url, {
    headers: { "User-Agent": TARAYICI, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*" },
    signal: AbortSignal.timeout(zamanAsimiMs),
    redirect: "follow",
  });
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
  return yanit.text();
}

export type TaramaSonucu = { adaylar: Aday[]; hatalar: string[] };

/** Tüm kaynakları paralel tarar; çalışmayan kaynaklar atlanır ve raporlanır. */
export async function kaynaklariTara(kaynaklar: Kaynak[], sinir: Date): Promise<TaramaSonucu> {
  const sonuclar = await Promise.allSettled(
    kaynaklar.map(async (k) => ayristir(await getir(k.url, 15_000), k)),
  );
  const adaylar: Aday[] = [];
  const hatalar: string[] = [];
  sonuclar.forEach((s, i) => {
    if (s.status === "fulfilled") {
      if (s.value.length === 0) hatalar.push(`${kaynaklar[i].ad}: haber bulunamadı`);
      adaylar.push(...s.value.filter((a) => new Date(a.tarih) >= sinir && new Date(a.tarih) <= new Date(Date.now() + 36e5)));
    } else {
      hatalar.push(`${kaynaklar[i].ad}: ${s.reason instanceof Error ? s.reason.message : String(s.reason)}`);
    }
  });
  // Aynı link birden çok akışta geçebilir.
  const gorulen = new Set<string>();
  return {
    adaylar: adaylar.filter((a) => (gorulen.has(a.link) ? false : (gorulen.add(a.link), true))),
    hatalar,
  };
}

/* ------------------------------------------------------------------ */
/* Makale sayfası: metin + görsel + video                              */
/* ------------------------------------------------------------------ */

const paragraflar = (html: string) =>
  [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => metneCevir(m[1])).filter((p) => p.length > 60);

/**
 * Sayfadaki ana metin bloğunu bulur. Bir sayfada birden çok <article> olabilir
 * (ör. "ilgili haberler" kutuları); en çok metin içeren seçilir.
 */
function anaBlok(html: string): { blok: string; metin: string } {
  const makaleler = [...html.matchAll(/<article\b[\s\S]*?<\/article>/gi)].map((m) => m[0]);
  let enIyi = { blok: html, metin: "" };
  for (const blok of makaleler) {
    const metin = paragraflar(blok).join("\n");
    if (metin.length > enIyi.metin.length) enIyi = { blok, metin };
  }
  if (enIyi.metin.length < 600) {
    const tum = paragraflar(html).join("\n");
    if (tum.length > enIyi.metin.length) enIyi = { blok: html, metin: tum };
  }
  return enIyi;
}

/** Jina Reader (ücretsiz): Sayfayı sunucu tarafında okuyup düz metin döndürür. Doğrudan okuma başarısızsa yedek. */
async function jinaMetni(url: string): Promise<string> {
  try {
    const yanit = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: "text/plain", "X-Return-Format": "text" },
      signal: AbortSignal.timeout(25_000),
    });
    if (!yanit.ok) return "";
    // Menü / navigasyon satırlarını at; yalnızca cümle gibi görünen uzun satırları tut.
    return (await yanit.text())
      .split(/\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 80 && /[.!?…"”]$/.test(s))
      .join("\n");
  } catch {
    return "";
  }
}

const meta = (html: string) =>
  [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => oznitelikler(m[0]));

function metaDegeri(etiketler: Record<string, string>[], ...adlar: string[]): string | null {
  for (const ad of adlar) {
    const e = etiketler.find((t) => (t.property ?? t.name ?? "").toLowerCase() === ad && t.content);
    if (e) return e.content;
  }
  return null;
}

function mutlak(url: string | null, taban: string): string | null {
  if (!url) return null;
  try {
    return new URL(url, taban).toString();
  } catch {
    return null;
  }
}

/** Sayfa içindeki video: YouTube gömme/linkleri (yalnızca ana metin bloğunda), og:video, <video> etiketi. */
function videoBul(blok: string, etiketler: Record<string, string>[], taban: string): string | null {
  const iframe = [...blok.matchAll(/<iframe\b[^>]*>/gi)]
    .map((m) => oznitelikler(m[0]))
    .map((a) => videoyuNormallestir(mutlak(a.src ?? a["data-src"] ?? null, taban)))
    .find(Boolean);
  if (iframe) return iframe;

  // Yalnızca gerçekten gömülü oynatıcılar sayılır; metin içindeki sıradan YouTube linkleri
  // (ör. bülten yazılarındaki ilgisiz "şuna da bakın" linkleri) habere ait video değildir.
  const lite = blok.match(/<lite-youtube\b[^>]*\bvideoid=["']([\w-]{11})["']/i);
  if (lite) return youtubeIzle(lite[1]);

  const og = videoyuNormallestir(
    mutlak(metaDegeri(etiketler, "og:video:secure_url", "og:video:url", "og:video", "twitter:player"), taban),
  );
  if (og) return og;

  for (const m of blok.matchAll(/<(?:video|source)\b[^>]*>/gi)) {
    const a = oznitelikler(m[0]);
    const v = videoyuNormallestir(mutlak(a.src ?? null, taban));
    if (v) return v;
  }
  return null;
}

export type SayfaIcerigi = {
  metin: string;
  /** og:image / twitter:image adayı (henüz doğrulanmamış) */
  gorsel: string | null;
  video: string | null;
  jinaKullanildi: boolean;
};

/**
 * Haber sayfasını okur: ana metin (yapay zeka bundan derleme yazar; metin olduğu gibi yayınlanmaz),
 * ana görsel adayı ve gömülü video.
 */
export async function sayfayiIncele(url: string, enFazla = 9000): Promise<SayfaIcerigi> {
  let html = "";
  for (let deneme = 1; deneme <= 2 && !html; deneme++) {
    try {
      html = await getir(url, 12_000);
    } catch (e) {
      // Erişim engeli (403/404 vb.) kalıcıdır; yalnızca ağ hatası / zaman aşımında bir kez daha dene.
      if (e instanceof Error && /^HTTP [1-4]/.test(e.message)) break;
      if (deneme === 1) await new Promise((r) => setTimeout(r, 1_500));
    }
  }
  /* html boşsa doğrudan okunamadı: metin için Jina'ya düşülecek */

  const { blok, metin: dogrudan } = html ? anaBlok(html) : { blok: "", metin: "" };
  const etiketler = html ? meta(html) : [];
  const gorsel = guvenliUrl(mutlak(metaDegeri(etiketler, "og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"), url));
  const video = html ? videoBul(blok, etiketler, url) : null;

  let metin = dogrudan;
  let jinaKullanildi = false;
  if (metin.length < 600) {
    const yedek = await jinaMetni(url);
    if (yedek.length > metin.length) {
      metin = yedek;
      jinaKullanildi = true;
    }
  }
  return { metin: metin.slice(0, enFazla), gorsel, video, jinaKullanildi };
}

/* ------------------------------------------------------------------ */
/* Görsel doğrulama: logo / genel site görseli / kırık link eleme       */
/* ------------------------------------------------------------------ */

const LOGO_BENZERI =
  /(logo|favicon|apple-touch|sprite|placeholder|default[-_]?(?:image|img|og|share|thumb)|fallback|blank|spacer|avatar|icon[-_.]|\/icons?\/|site[-_]?image|og[-_]default|share[-_]default|no[-_]?image)/i;

const dosyaAdi = (u: string) => {
  try {
    return new URL(u).pathname.split("/").pop()?.toLowerCase() ?? "";
  } catch {
    return "";
  }
};

/**
 * Aynı siteden FARKLI bir haberin görseli — bir site her habere aynı "genel paylaşım görseli"ni
 * (logo, kapak) koyuyorsa iki farklı haberin görseli aynı çıkar; bu durumda görsel habere ait değildir.
 */
const kardesGorselleri = new Map<string, Promise<string | null>>();
export function kardesGorseli(kardesUrl: string): Promise<string | null> {
  if (!kardesGorselleri.has(kardesUrl)) {
    kardesGorselleri.set(
      kardesUrl,
      getir(kardesUrl, 10_000)
        .then((h) => mutlak(metaDegeri(meta(h), "og:image:secure_url", "og:image", "twitter:image"), kardesUrl))
        .catch(() => null),
    );
  }
  return kardesGorselleri.get(kardesUrl)!;
}

/**
 * Görsel gerçekten bu habere mi ait ve açılıyor mu?
 * Logo / ikon / sitenin genel paylaşım görseli / küçük veya kırık dosya ise null döner.
 * Böylece sitede asla rastgele görsel ya da kırık resim görünmez.
 */
export async function gorseliDogrula(gorsel: string | null, kardesUrl?: string): Promise<string | null> {
  if (!gorsel) return null;
  if (LOGO_BENZERI.test(gorsel) || /\.(svg|ico)(\?|$)/i.test(gorsel)) return null;

  if (kardesUrl) {
    const kardes = await kardesGorseli(kardesUrl);
    if (kardes && (kardes === gorsel || dosyaAdi(kardes) === dosyaAdi(gorsel))) return null;
  }

  for (let deneme = 1; deneme <= 2; deneme++) {
    const sonuc = await gorselIstegi(gorsel);
    if (sonuc !== "tekrar") return sonuc;
    await new Promise((r) => setTimeout(r, 1_500));
  }
  return null;
}

/** Görsel adresini yoklar. Geçici sorunlarda (ağ hatası, 429, 5xx) "tekrar" döner. */
async function gorselIstegi(gorsel: string): Promise<string | null | "tekrar"> {
  try {
    const yanit = await fetch(gorsel, {
      headers: { "User-Agent": TARAYICI, Range: "bytes=0-0" },
      signal: AbortSignal.timeout(10_000),
      redirect: "follow",
    });
    await yanit.body?.cancel();
    if (yanit.status === 429 || yanit.status >= 500) return "tekrar";
    if (!yanit.ok) return null;
    if (!(yanit.headers.get("content-type") ?? "").toLowerCase().startsWith("image/")) return null;
    if ((yanit.headers.get("content-type") ?? "").includes("svg")) return null;
    // Range destekleniyorsa toplam boyut Content-Range'de, yoksa Content-Length'te.
    const toplam = Number(yanit.headers.get("content-range")?.split("/")[1] ?? yanit.headers.get("content-length") ?? NaN);
    if (Number.isFinite(toplam) && toplam < 8_000) return null; // ikon/logo boyutunda
    return gorsel;
  } catch {
    return "tekrar"; // zaman aşımı / bağlantı hatası
  }
}
