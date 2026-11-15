import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { haberAjaniniCalistir } from "@/lib/ajan";
import { tarihteBugunuHazirla } from "@/lib/tarihteBugun";
import { cronYetkiliMi, geceYasagindaMi, istanbulSaati } from "@/lib/zaman";

/*
 * AI Haber Derleme Ajanı — GitHub Actions her saat başı bu adresi çağırır (.github/workflows/saatlik-haber.yml).
 * İstek "Authorization: Bearer <CRON_SECRET>" taşımalı; anahtarı bilmeyen kimse ajanı çalıştıramaz.
 *
 * Saatlik çalışma:  GET /api/ajan                 → son 24 saatten 1 haber, doğrudan yayına
 * Elle çalıştırma:  GET /api/ajan?elle=1          → gece yasağında da çalışır
 * Toplu tarama:     GET /api/ajan?elle=1&gun=3&adet=3
 *
 * GECE YASAĞI: Türkiye saatiyle 00:00–06:59 arası otomatik yayın yapılmaz (elle=1 hariç).
 */

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const sinirla = (deger: string | null, varsayilan: number, enFazla: number) => {
  const n = Number(deger);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, enFazla) : varsayilan;
};

export async function GET(istek: Request) {
  if (!cronYetkiliMi(istek)) return NextResponse.json({ hata: "Yetkisiz" }, { status: 401 });

  const p = new URL(istek.url).searchParams;
  const elle = p.get("elle") === "1";
  if (!elle && geceYasagindaMi()) {
    return NextResponse.json({
      atlandi: true,
      neden: `Gece yasağı: Türkiye saatiyle ${istanbulSaati()}:xx — otomatik yayın 07:00–23:59 arası yapılır.`,
    });
  }

  const gun = sinirla(p.get("gun"), 1, 7);
  const adet = sinirla(p.get("adet"), 1, 5);

  try {
    const rapor = await haberAjaniniCalistir({ gun, adet });
    // #tarihtebugün bugünün kaydı yoksa hazırla (Vercel Cron gece yarısı da hazırlar; bu yedektir).
    let tarihteBugun: string;
    try {
      const t = await tarihteBugunuHazirla();
      tarihteBugun = t.yeni ? `üretildi (${t.olaylar.length} olay)` : "zaten hazır";
    } catch (e) {
      tarihteBugun = `hata: ${e instanceof Error ? e.message : String(e)}`;
    }
    if (rapor.kaydedilen.length) revalidatePath("/", "layout");
    console.log("Haber ajanı raporu:", JSON.stringify(rapor));
    return NextResponse.json({ elle, gun, adet, ...rapor, tarihteBugun });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
