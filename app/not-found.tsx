import Link from "next/link";

export default function BulunamadiSayfasi() {
  return (
    <div className="flex flex-col items-center gap-4 py-32 text-center">
      <h1 className="text-3xl font-bold text-metin">Sayfa bulunamadı</h1>
      <p className="text-zinc-400">Bu haber kaldırılmış ya da henüz yayınlanmamış olabilir.</p>
      <Link href="/" className="text-sm text-metin underline">
        Ana sayfaya dön
      </Link>
    </div>
  );
}
