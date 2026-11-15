import { KATEGORILER, type KategoriSlug } from "@/lib/kategoriler";

/** kantan.news tarzı: küçük, kalın, büyük harfli kategori etiketi */
export default function KategoriRozet({ kategori, soluk = false }: { kategori: KategoriSlug; soluk?: boolean }) {
  return (
    <span className={`text-xs font-bold uppercase tracking-wider ${soluk ? "text-zinc-400" : "text-red-500"}`}>
      {KATEGORILER[kategori].ad.toLocaleUpperCase("tr-TR")}
    </span>
  );
}
