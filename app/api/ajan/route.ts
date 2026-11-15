import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { haberAjaniniCalistir } from "@/lib/ajan";

/*
 * AI Haber Derleme Ajanı — Vercel Cron her gün bu adresi çağırır (vercel.json).
 * Vercel, CRON_SECRET ortam değişkeni tanımlıysa isteğe otomatik olarak
 * "Authorization: Bearer <CRON_SECRET>" ekler; anahtarı bilmeyen kimse ajanı çalıştıramaz.
 *
 * Rutin çalışma:       GET /api/ajan                 → son 24 saat, en fazla 5 haber
 * Tek seferlik tarama: GET /api/ajan?gun=7&adet=15   → son 7 gün, en fazla 15 haber
 */

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function yetkiliMi(istek: Request): boolean {
  const beklenen = process.env.CRON_SECRET;
  const gelen = istek.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!beklenen || !gelen) return false;
  const a = Buffer.from(gelen);
  const b = Buffer.from(beklenen);
  return a.length === b.length && timingSafeEqual(a, b);
}

const sinirla = (deger: string | null, varsayilan: number, enFazla: number) => {
  const n = Number(deger);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, enFazla) : varsayilan;
};

export async function GET(istek: Request) {
  if (!yetkiliMi(istek)) return NextResponse.json({ hata: "Yetkisiz" }, { status: 401 });

  const p = new URL(istek.url).searchParams;
  const gun = sinirla(p.get("gun"), 1, 7);
  const adet = sinirla(p.get("adet"), 5, 15);

  try {
    const rapor = await haberAjaniniCalistir({ gun, adet });
    console.log("Haber ajanı raporu:", JSON.stringify(rapor));
    return NextResponse.json({ gun, adet, ...rapor });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
