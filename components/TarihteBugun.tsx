import { gunAyMetni, type TarihteBugun as Veri } from "@/lib/tarihteBugun";

/** Ana sayfadaki minimalist #tarihtebugün alanı: önem sırasına göre 1–4 olay. */
export default function TarihteBugun({ veri }: { veri: Veri }) {
  const tek = veri.olaylar.length === 1;
  return (
    <section aria-labelledby="tarihte-bugun" className="mb-8 rounded-2xl border border-zinc-800 bg-yuzey p-6 md:p-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="tarihte-bugun" className="text-sm font-bold tracking-wider text-red-500">
          #tarihtebugün
        </h2>
        <span className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
          {gunAyMetni(veri.tarih).toLocaleUpperCase("tr-TR")}
        </span>
      </div>
      <ol className={tek ? "" : "grid gap-x-8 gap-y-5 md:grid-cols-2"}>
        {veri.olaylar.map((o, i) => (
          <li key={`${o.yil}-${i}`} className="flex gap-4">
            <span className="w-14 shrink-0 text-lg leading-snug font-bold text-metin tabular-nums">
              {o.yil < 0 ? `MÖ ${-o.yil}` : o.yil}
            </span>
            <div className="min-w-0">
              <p className={`leading-snug font-bold text-metin ${tek ? "text-xl" : "text-[17px]"}`}>{o.baslik}</p>
              {o.aciklama && <p className="mt-1 text-[15px] leading-[1.5] text-zinc-400">{o.aciklama}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
