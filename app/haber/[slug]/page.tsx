import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, ExternalLink, Sparkles } from "lucide-react";
import { yayindakiHaberBySlug } from "@/lib/haberler";
import { KATEGORILER } from "@/lib/kategoriler";
import { okumaSuresi, tarihBicimle } from "@/lib/bicim";
import HaberMedyasi from "@/components/HaberMedyasi";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const haber = await yayindakiHaberBySlug((await params).slug);
  if (!haber) return { title: "Haber bulunamadı" };
  return {
    title: haber.baslik,
    description: haber.ozet,
    openGraph: haber.gorselUrl ? { images: [haber.gorselUrl] } : undefined,
  };
}

function Ayrac() {
  return <span className="h-3 w-px bg-zinc-800" aria-hidden />;
}

export default async function HaberDetay({ params }: Props) {
  const haber = await yayindakiHaberBySlug((await params).slug);
  if (!haber) notFound();

  return (
    <article className="-mx-4 -mt-8 selection:bg-white selection:text-zinc-950">
      <header className="border-b border-white/5 px-4 pt-16 pb-10">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-6 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-bold tracking-wider text-red-400 uppercase">
              <span className="size-2 rounded-full bg-red-500" aria-hidden />
              {KATEGORILER[haber.kategori].ad.toLocaleUpperCase("tr-TR")}
            </span>
          </div>
          <h1 className="mb-4 text-3xl leading-tight font-bold tracking-tight text-metin md:text-5xl">{haber.baslik}</h1>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm tracking-wider text-zinc-400 uppercase">
            <span className="flex items-center gap-2">
              <Calendar className="size-4" aria-hidden />
              <time dateTime={haber.tarih}>{tarihBicimle(haber.tarih)}</time>
            </span>
            <Ayrac />
            <span className="flex items-center gap-2">
              <Clock className="size-4" aria-hidden />
              {okumaSuresi(haber.paragraflar)} dk
            </span>
            <Ayrac />
            <span className="flex items-center gap-2">
              <Sparkles className="size-4" aria-hidden />
              YZ derlemesi
            </span>
          </div>
        </div>
      </header>

      <HaberMedyasi
        gorselUrl={haber.gorselUrl}
        videoUrl={haber.videoUrl}
        baslik={haber.baslik}
        kaynakAdi={haber.kaynakAdi}
      />

      <div className="mx-auto max-w-4xl px-4 pt-12 pb-8">
        <div className="mx-auto max-w-2xl">
          <p className="mb-8 text-xl leading-relaxed font-medium text-metin">{haber.ozet}</p>
          <div className="space-y-6 text-xl leading-[1.8] text-zinc-400">
            {haber.paragraflar.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-white/10 bg-zinc-900/60 p-6 text-center">
            <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">Kaynak</p>
            <p className="mt-1 font-bold text-metin">{haber.kaynakAdi}</p>
            <a
              href={haber.kaynakUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg border border-white bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Haberin Orijinal Kaynağına Git
              <ExternalLink className="size-4" aria-hidden />
            </a>
          </div>

          <div className="mt-10 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Tüm haberler
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
