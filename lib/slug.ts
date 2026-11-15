/** Türkçe başlıktan URL'ye uygun, sonu kısa rastgele ekli slug üretir. */
export function slugla(metin: string): string {
  const harita: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
  const govde = metin
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşüâîû]/g, (h) => harita[h] ?? h)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
  return `${govde || "haber"}-${Math.random().toString(36).slice(2, 7)}`;
}
