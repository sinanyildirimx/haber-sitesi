export function okumaSuresi(paragraflar: string[]): number {
  const kelime = paragraflar.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(kelime / 200));
}

export function tarihBicimle(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  }).format(new Date(iso));
}
