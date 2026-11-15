export const KATEGORI_SLUGLARI = ["bilim", "teknoloji", "yapay-zeka", "tarih", "kuresel-gundem"] as const;

export type KategoriSlug = (typeof KATEGORI_SLUGLARI)[number];

export const KATEGORILER: Record<KategoriSlug, { slug: KategoriSlug; ad: string }> = {
  bilim: { slug: "bilim", ad: "Bilim" },
  teknoloji: { slug: "teknoloji", ad: "Teknoloji" },
  "yapay-zeka": { slug: "yapay-zeka", ad: "Yapay Zeka" },
  tarih: { slug: "tarih", ad: "Tarih" },
  "kuresel-gundem": { slug: "kuresel-gundem", ad: "Küresel Gündem" },
};

export function gecerliKategori(deger: unknown): deger is KategoriSlug {
  return typeof deger === "string" && (KATEGORI_SLUGLARI as readonly string[]).includes(deger);
}
