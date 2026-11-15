import { GridKart, MansetKarti, YanKart } from "@/components/HaberKarti";
import TarihteBugun from "@/components/TarihteBugun";
import { yayindakiHaberler } from "@/lib/haberler";
import { gecerliKategori } from "@/lib/kategoriler";
import { tarihteBugunGetir } from "@/lib/tarihteBugun";

export const dynamic = "force-dynamic";

export default async function AnaSayfa({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const { kategori } = await searchParams;
  const secili = gecerliKategori(kategori) ? kategori : undefined;
  const [haberler, tarihte] = await Promise.all([
    yayindakiHaberler(secili),
    // #tarihtebugün yalnızca "Tümü" görünümünde; bir sorun olursa sayfa yine açılır.
    secili ? undefined : tarihteBugunGetir().catch((e) => (console.error(e), undefined)),
  ]);
  const tarihteKutusu = tarihte ? <TarihteBugun veri={tarihte} /> : null;

  if (haberler.length === 0) {
    return (
      <>
        {tarihteKutusu}
        <div className="rounded-2xl border border-zinc-800 bg-yuzey py-20 text-center">
          <p className="font-bold text-metin">
            {secili ? "Bu kategoride son 7 günde yayınlanmış haber yok." : "Son 7 günde yayınlanmış haber yok."}
          </p>
          <p className="mt-2 text-sm text-zinc-500">Yakında yeni içerikler eklenecek.</p>
        </div>
      </>
    );
  }

  const [manset, ...digerleri] = haberler;
  const yan = digerleri.slice(0, 2);
  const alt = digerleri.slice(2);

  return (
    <>
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={yan.length > 0 ? "lg:col-span-2" : "lg:col-span-3"}>
          <MansetKarti haber={manset} />
        </div>
        {yan.length > 0 && (
          <div className="flex flex-col gap-6 lg:col-span-1">
            {yan.map((h) => (
              <YanKart key={h.id} haber={h} />
            ))}
          </div>
        )}
      </div>

      {tarihteKutusu}

      {alt.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {alt.map((h) => (
            <GridKart key={h.id} haber={h} />
          ))}
        </div>
      )}
    </>
  );
}
