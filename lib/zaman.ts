import { timingSafeEqual } from "node:crypto";

/** Otomatik yayın bu saatler arasında (Türkiye saati) KAPALIDIR: 00:00 – 06:59. */
export const GECE_BASLANGIC = 0;
export const GECE_BITIS = 7;

/** Türkiye saatine (Europe/Istanbul) göre şu anki saat (0–23). */
export function istanbulSaati(simdi = new Date()): number {
  const saat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", hourCycle: "h23" }).format(simdi);
  return Number(saat);
}

export function geceYasagindaMi(simdi = new Date()): boolean {
  const s = istanbulSaati(simdi);
  return s >= GECE_BASLANGIC && s < GECE_BITIS;
}

/** "Authorization: Bearer <CRON_SECRET>" kontrolü (zamanlamaya karşı güvenli karşılaştırma). */
export function cronYetkiliMi(istek: Request): boolean {
  const beklenen = process.env.CRON_SECRET;
  const gelen = istek.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!beklenen || !gelen) return false;
  const a = Buffer.from(gelen);
  const b = Buffer.from(beklenen);
  return a.length === b.length && timingSafeEqual(a, b);
}
