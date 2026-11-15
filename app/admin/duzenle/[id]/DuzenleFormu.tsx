"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Save } from "lucide-react";
import type { Haber } from "@/lib/haberler";
import { KATEGORILER, KATEGORI_SLUGLARI } from "@/lib/kategoriler";
import Gorsel from "@/components/Gorsel";
import { kaydet, type DuzenleDurumu } from "../../actions";

const alan =
  "mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-metin placeholder:text-zinc-600 outline-none focus:border-zinc-600";
const etiket = "text-[11px] font-semibold tracking-wider text-zinc-500 uppercase";

export default function DuzenleFormu({ haber }: { haber: Haber }) {
  const [durum, eylem, bekliyor] = useActionState<DuzenleDurumu, FormData>(kaydet, {});

  return (
    <form action={eylem} className="mt-8 space-y-6">
      <input type="hidden" name="id" value={haber.id} />

      <label className="block">
        <span className={etiket}>Başlık</span>
        <input name="baslik" defaultValue={haber.baslik} required className={`${alan} font-bold`} />
      </label>

      <label className="block">
        <span className={etiket}>Kısa özet</span>
        <textarea name="ozet" defaultValue={haber.ozet} required rows={3} className={alan} />
      </label>

      <label className="block">
        <span className={etiket}>Kategori</span>
        <select name="kategori" defaultValue={haber.kategori} className={alan}>
          {KATEGORI_SLUGLARI.map((s) => (
            <option key={s} value={s}>
              {KATEGORILER[s].ad}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className={etiket}>Makale metni</span>
        <span className="ml-2 text-xs text-zinc-600">— paragrafları bir boş satırla ayırın</span>
        <textarea
          name="metin"
          defaultValue={haber.paragraflar.join("\n\n")}
          required
          rows={18}
          className={`${alan} leading-relaxed`}
        />
      </label>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className={etiket}>Kaynak adı</span>
          <input name="kaynakAdi" defaultValue={haber.kaynakAdi} required className={alan} />
        </label>
        <label className="block">
          <span className={etiket}>Kaynak bağlantısı</span>
          <input name="kaynakUrl" type="url" defaultValue={haber.kaynakUrl} required className={alan} />
        </label>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className={etiket}>Görsel bağlantısı</span>
          <span className="ml-2 text-xs text-zinc-600">— silmek için boşaltın</span>
          <input
            name="gorselUrl"
            type="url"
            defaultValue={haber.gorselUrl ?? ""}
            placeholder="https://… (boş = görselsiz)"
            className={alan}
          />
        </label>
        <label className="block">
          <span className={etiket}>Video bağlantısı</span>
          <span className="ml-2 text-xs text-zinc-600">— YouTube ya da .mp4</span>
          <input
            name="videoUrl"
            type="url"
            defaultValue={haber.videoUrl ?? ""}
            placeholder="https://www.youtube.com/watch?v=… (boş = videosuz)"
            className={alan}
          />
        </label>
      </div>
      {haber.gorselUrl && (
        <div className="max-w-xs">
          <Gorsel src={haber.gorselUrl} className="aspect-[16/9] rounded-xl border border-zinc-800 bg-zinc-900" />
        </div>
      )}

      {durum.hata && (
        <p role="alert" className="text-sm text-red-400">
          {durum.hata}
        </p>
      )}

      <div className="flex items-center gap-3 border-t border-white/[0.08] pt-6">
        <button
          type="submit"
          disabled={bekliyor}
          className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-60"
        >
          <Save className="size-4" aria-hidden />
          {bekliyor ? "Kaydediliyor…" : "Kaydet"}
        </button>
        <Link
          href="/admin"
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
        >
          Vazgeç
        </Link>
      </div>
    </form>
  );
}
