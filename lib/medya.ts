/*
 * Görsel / video bağlantıları için ortak yardımcılar (hem sunucu hem arayüz kullanır).
 */

const YOUTUBE = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^"'\s<>]*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i;

/** Bağlantı bir YouTube videosuysa 11 karakterlik video kimliğini döndürür. */
export function youtubeKimligi(url: string | null | undefined): string | null {
  return url?.match(YOUTUBE)?.[1] ?? null;
}

export const youtubeIzle = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const youtubeGomme = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;

/** Tarayıcının doğrudan oynatabileceği video dosyası mı (mp4 / webm)? */
export function dogrudanVideoMu(url: string | null | undefined): boolean {
  return !!url && /^https:\/\/[^\s"'<>]+\.(?:mp4|webm)(?:[?#][^\s"'<>]*)?$/i.test(url);
}

/** Yalnızca https bağlantıları kabul edilir (http görseller güvenli sitede kırık görünür). */
export function guvenliUrl(deger: unknown): string | null {
  if (typeof deger !== "string" || !deger.trim()) return null;
  try {
    const u = new URL(deger.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Video bağlantısını standart biçime getirir: YouTube → watch linki, mp4/webm → olduğu gibi, diğerleri → null. */
export function videoyuNormallestir(url: string | null | undefined): string | null {
  const id = youtubeKimligi(url);
  if (id) return youtubeIzle(id);
  const g = guvenliUrl(url);
  return g && dogrudanVideoMu(g) ? g : null;
}
