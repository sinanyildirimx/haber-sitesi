import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import type { Haber } from "@/lib/haberler";
import { okumaSuresi, tarihBicimle } from "@/lib/bicim";
import KategoriRozet from "./KategoriRozet";
import Gorsel from "./Gorsel";

/*
 * Sadelik kuralı: Görsel yalnızca haberin gerçek bir görseli varsa gösterilir.
 * Görseli olmayan haber, eskisi gibi sade metin kartıdır (boş çerçeve yok).
 */

const kartTemel =
  "group flex flex-col rounded-2xl border border-zinc-800 bg-yuzey no-underline transition-all duration-300 hover:border-zinc-700 hover:shadow-xl";

function Nokta() {
  return <span className="size-1 rounded-full bg-zinc-700" aria-hidden />;
}

function VideoEtiketi() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-300 uppercase">
      <Play className="size-2.5 fill-current" aria-hidden />
      Video
    </span>
  );
}

/** Büyük manşet kartı */
export function MansetKarti({ haber }: { haber: Haber }) {
  return (
    <Link href={`/haber/${haber.slug}`} className={`${kartTemel} h-full p-8 md:p-12`}>
      {haber.gorselUrl && (
        <Gorsel
          src={haber.gorselUrl}
          className="mb-8 aspect-[16/9] rounded-xl bg-zinc-900 transition-opacity group-hover:opacity-90"
        />
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-bold tracking-wider text-zinc-500 uppercase">
        <KategoriRozet kategori={haber.kategori} />
        <Nokta />
        <time dateTime={haber.tarih}>{tarihBicimle(haber.tarih)}</time>
        {haber.videoUrl && <VideoEtiketi />}
      </div>
      <h2 className="mb-6 text-3xl leading-tight font-bold text-metin md:text-4xl">{haber.baslik}</h2>
      <p className={`mb-8 text-lg leading-relaxed text-zinc-400 ${haber.gorselUrl ? "line-clamp-3" : "line-clamp-5"}`}>
        {haber.ozet}
      </p>
      <div className="mt-auto flex items-center justify-between">
        <span className="inline-flex items-center font-semibold text-metin transition-transform group-hover:translate-x-2">
          Devamını oku
          <ArrowRight className="ml-2 size-5" aria-hidden />
        </span>
        <span className="text-xs text-zinc-500">{okumaSuresi(haber.paragraflar)} dk okuma</span>
      </div>
    </Link>
  );
}

/** Manşetin yanındaki dikey küçük kart */
export function YanKart({ haber }: { haber: Haber }) {
  return (
    <Link href={`/haber/${haber.slug}`} className={`${kartTemel} flex-1 justify-end p-6`}>
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <KategoriRozet kategori={haber.kategori} soluk />
            {haber.videoUrl && <VideoEtiketi />}
          </div>
          <h3 className="line-clamp-2 text-lg leading-snug font-bold text-metin">{haber.baslik}</h3>
        </div>
        {haber.gorselUrl && (
          <Gorsel src={haber.gorselUrl} className="aspect-square w-20 shrink-0 rounded-lg bg-zinc-900" />
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-500">{haber.ozet}</p>
      <div className="mt-3 flex items-center gap-2 text-[10px] text-zinc-500">
        <time dateTime={haber.tarih}>{tarihBicimle(haber.tarih)}</time>
        <Nokta />
        <span>{okumaSuresi(haber.paragraflar)} dk</span>
      </div>
    </Link>
  );
}

/** Alt ızgaradaki standart kart */
export function GridKart({ haber }: { haber: Haber }) {
  return (
    <Link href={`/haber/${haber.slug}`} className={`${kartTemel} h-full p-5`}>
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <KategoriRozet kategori={haber.kategori} />
            {haber.videoUrl && <VideoEtiketi />}
          </div>
          <h3 className="mb-2 line-clamp-2 text-lg leading-snug font-bold text-metin">{haber.baslik}</h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-zinc-500">{haber.ozet}</p>
        </div>
        {haber.gorselUrl && (
          <Gorsel src={haber.gorselUrl} className="aspect-[4/3] w-24 shrink-0 rounded-lg bg-zinc-900 sm:w-28" />
        )}
      </div>
      <div className="mt-auto flex items-center gap-1.5 pt-3 text-[12px] text-zinc-600">
        <time dateTime={haber.tarih}>{tarihBicimle(haber.tarih)}</time>
        <Nokta />
        <span>{okumaSuresi(haber.paragraflar)} dk okuma</span>
      </div>
    </Link>
  );
}
