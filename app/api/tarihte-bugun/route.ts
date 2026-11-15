import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { tarihteBugunuHazirla } from "@/lib/tarihteBugun";
import { cronYetkiliMi } from "@/lib/zaman";

/*
 * #tarihtebugün — Vercel Cron her gece (Türkiye saatiyle ~00:05) bugünün olaylarını hazırlar (vercel.json).
 *   GET /api/tarihte-bugun            → bugünün kaydı yoksa üretir
 *   GET /api/tarihte-bugun?yenile=1   → bugünün kaydını yeniden üretir
 */

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(istek: Request) {
  if (!cronYetkiliMi(istek)) return NextResponse.json({ hata: "Yetkisiz" }, { status: 401 });
  const yenile = new URL(istek.url).searchParams.get("yenile") === "1";
  try {
    const sonuc = await tarihteBugunuHazirla({ yenile });
    if (sonuc.yeni) revalidatePath("/");
    return NextResponse.json(sonuc);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
