import Link from "next/link";
import { Check, Eye, LogOut, Pencil, RotateCcw, X } from "lucide-react";
import KategoriRozet from "@/components/KategoriRozet";
import { tumHaberler, type Haber, type HaberDurumu } from "@/lib/haberler";
import { tarihBicimle } from "@/lib/bicim";
import { girisYapildiMi } from "@/lib/oturum";
import GirisFormu from "./GirisFormu";
import SimdiYayinlaButonu from "./SimdiYayinlaButonu";
import { cikisYap, onayla, reddet, taslagaAl } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ikincil =
  "inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white";
const birincil =
  "inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-black transition hover:bg-zinc-200";
const tehlike =
  "inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400";

export default async function AdminSayfasi() {
  if (!(await girisYapildiMi())) return <GirisFormu />;

  const haberler = await tumHaberler();
  const grup = (d: HaberDurumu) => haberler.filter((h) => h.durum === d);
  const taslaklar = grup("taslak");
  const yayinda = grup("yayinda");
  const reddedilen = grup("reddedildi");

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-metin">Onay Paneli</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-zinc-500">
            <span>{taslaklar.length} bekleyen</span>
            <span className="size-1 rounded-full bg-zinc-700" />
            <span>{yayinda.length} yayında</span>
            <span className="size-1 rounded-full bg-zinc-700" />
            <span>{reddedilen.length} reddedilen</span>
          </p>
        </div>
        <div className="flex items-start gap-2">
          <SimdiYayinlaButonu className={birincil} />
          <form action={cikisYap}>
            <button className={ikincil}>
              <LogOut className="size-4" aria-hidden />
              Çıkış
            </button>
          </form>
        </div>
      </div>

      <Bolum baslik="Onay bekleyen taslaklar" bos="Bekleyen taslak yok.">
        {taslaklar.map((h) => (
          <Satir key={h.id} haber={h}>
            <form action={onayla}>
              <input type="hidden" name="id" value={h.id} />
              <button className={birincil}>
                <Check className="size-4" aria-hidden />
                Onayla ve Yayınla
              </button>
            </form>
            <Link href={`/admin/duzenle/${h.id}`} className={ikincil}>
              <Pencil className="size-4" aria-hidden />
              Düzenle
            </Link>
            <form action={reddet}>
              <input type="hidden" name="id" value={h.id} />
              <button className={tehlike}>
                <X className="size-4" aria-hidden />
                Reddet
              </button>
            </form>
          </Satir>
        ))}
      </Bolum>

      <Bolum baslik="Yayındaki haberler" bos="Henüz yayında haber yok.">
        {yayinda.map((h) => (
          <Satir key={h.id} haber={h}>
            <Link href={`/haber/${h.slug}`} target="_blank" className={ikincil}>
              <Eye className="size-4" aria-hidden />
              Görüntüle
            </Link>
            <Link href={`/admin/duzenle/${h.id}`} className={ikincil}>
              <Pencil className="size-4" aria-hidden />
              Düzenle
            </Link>
            <form action={taslagaAl}>
              <input type="hidden" name="id" value={h.id} />
              <button className={ikincil}>
                <RotateCcw className="size-4" aria-hidden />
                Yayından Kaldır
              </button>
            </form>
          </Satir>
        ))}
      </Bolum>

      {reddedilen.length > 0 && (
        <Bolum baslik="Reddedilenler" bos="">
          {reddedilen.map((h) => (
            <Satir key={h.id} haber={h} soluk>
              <form action={taslagaAl}>
                <input type="hidden" name="id" value={h.id} />
                <button className={ikincil}>
                  <RotateCcw className="size-4" aria-hidden />
                  Taslağa Geri Al
                </button>
              </form>
            </Satir>
          ))}
        </Bolum>
      )}
    </div>
  );
}

function Bolum({ baslik, bos, children }: { baslik: string; bos: string; children: React.ReactNode[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">{baslik}</h2>
      <div className="mt-3 space-y-3">
        {children.length === 0 ? (
          <p className="rounded-2xl border border-zinc-800/60 bg-zinc-900/30 p-6 text-center text-sm text-zinc-600">{bos}</p>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

function Satir({ haber, soluk = false, children }: { haber: Haber; soluk?: boolean; children: React.ReactNode }) {
  return (
    <article className={`rounded-2xl border border-white/10 bg-zinc-900/60 px-[18px] py-4 ${soluk ? "opacity-40" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-500">
        <KategoriRozet kategori={haber.kategori} />
        <span className="size-1 rounded-full bg-zinc-700" aria-hidden />
        <time dateTime={haber.tarih}>{tarihBicimle(haber.tarih)}</time>
        <span className="size-1 rounded-full bg-zinc-700" aria-hidden />
        <a href={haber.kaynakUrl} target="_blank" rel="noopener noreferrer" className="truncate hover:text-white hover:underline">
          {haber.kaynakAdi} ↗
        </a>
      </div>
      <h3 className="mt-2 text-[17px] leading-snug font-bold text-metin">{haber.baslik}</h3>
      <p className="mt-1.5 line-clamp-2 text-[15px] leading-[1.45] text-zinc-400">{haber.ozet}</p>
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </article>
  );
}
