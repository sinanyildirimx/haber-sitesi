import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { taslakEkle } from "@/lib/haberler";
import { ONAY_MAILI_ACIK, taslakBildirimiGonder } from "@/lib/eposta";
import { gecerliKategori } from "@/lib/kategoriler";
import { slugla } from "@/lib/slug";
import { guvenliUrl, videoyuNormallestir } from "@/lib/medya";

/*
 * Yeni taslak haber ekleme kapısı (haber üreten otomasyon / bot buraya gönderir).
 * Taslak veritabanına yazılır ve onay maili otomatik gönderilir.
 *
 * POST /api/taslak
 * Authorization: Bearer <TASLAK_API_ANAHTARI>
 * { "baslik", "ozet", "makale", "kategori", "kaynak_adi", "kaynak_url", "slug"? }
 */

function yetkiliMi(istek: Request): boolean {
  const beklenen = process.env.TASLAK_API_ANAHTARI;
  const gelen = istek.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!beklenen || !gelen) return false;
  const a = Buffer.from(gelen);
  const b = Buffer.from(beklenen);
  return a.length === b.length && timingSafeEqual(a, b);
}

const metin = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function POST(istek: Request) {
  if (!yetkiliMi(istek)) return NextResponse.json({ hata: "Yetkisiz" }, { status: 401 });

  let govde: Record<string, unknown>;
  try {
    govde = await istek.json();
  } catch {
    return NextResponse.json({ hata: "Geçersiz JSON" }, { status: 400 });
  }

  const baslik = metin(govde.baslik);
  const ozet = metin(govde.ozet);
  const kategori = govde.kategori;
  const kaynakAdi = metin(govde.kaynak_adi);
  const kaynakUrl = metin(govde.kaynak_url);
  const paragraflar = metin(govde.makale)
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (!baslik || !ozet || !kaynakAdi || paragraflar.length === 0)
    return NextResponse.json({ hata: "baslik, ozet, makale ve kaynak_adi zorunlu" }, { status: 400 });
  if (!gecerliKategori(kategori)) return NextResponse.json({ hata: "Geçersiz kategori" }, { status: 400 });
  try {
    const u = new URL(kaynakUrl);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
  } catch {
    return NextResponse.json({ hata: "kaynak_url geçerli bir http(s) adresi olmalı" }, { status: 400 });
  }

  const slug = metin(govde.slug) ? slugla(metin(govde.slug)).replace(/-[a-z0-9]{5}$/, "") : slugla(baslik);

  let haber;
  try {
    haber = await taslakEkle({
      slug,
      baslik,
      ozet,
      paragraflar,
      kategori,
      kaynakAdi,
      kaynakUrl,
      gorselUrl: guvenliUrl(govde.gorsel_url),
      videoUrl: videoyuNormallestir(typeof govde.video_url === "string" ? govde.video_url : null),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: "Taslak kaydedilemedi (slug zaten kullanılıyor olabilir)" }, { status: 500 });
  }

  // Mail gönderilemese bile taslak kaybolmaz; panelden görülebilir.
  // Onay maili şimdilik kapalı (lib/eposta.ts → ONAY_MAILI_ACIK).
  let mail = ONAY_MAILI_ACIK;
  if (mail) {
    try {
      await taslakBildirimiGonder(haber);
    } catch (e) {
      console.error(e);
      mail = false;
    }
  }

  return NextResponse.json({ id: haber.id, slug: haber.slug, mailGonderildi: mail }, { status: 201 });
}
