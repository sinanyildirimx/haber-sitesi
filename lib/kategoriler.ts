export const KATEGORI_SLUGLARI = ["tarih", "bilim", "teknoloji", "yapay-zeka", "oyun", "otomobil", "eglence"] as const;

export type KategoriSlug = (typeof KATEGORI_SLUGLARI)[number];

export const KATEGORILER: Record<KategoriSlug, { slug: KategoriSlug; ad: string }> = {
  tarih: { slug: "tarih", ad: "Tarih" },
  bilim: { slug: "bilim", ad: "Bilim" },
  teknoloji: { slug: "teknoloji", ad: "Teknoloji" },
  "yapay-zeka": { slug: "yapay-zeka", ad: "Yapay Zeka" },
  oyun: { slug: "oyun", ad: "Oyun" },
  otomobil: { slug: "otomobil", ad: "Otomobil" },
  eglence: { slug: "eglence", ad: "Eğlence" },
};

export function gecerliKategori(deger: unknown): deger is KategoriSlug {
  return typeof deger === "string" && (KATEGORI_SLUGLARI as readonly string[]).includes(deger);
}
