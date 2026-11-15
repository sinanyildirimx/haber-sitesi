"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { tokenIleOnayla } from "../actions";

type Durum = "bekliyor" | "yayinda" | "reddedildi" | "gecersiz" | "hata";

/*
 * Onay, sayfa açıldığında tarayıcıda otomatik tetiklenir (tek dokunuş yeterli).
 * Bunun bilinçli bir sebebi var: Bazı mail güvenlik tarayıcıları linkleri
 * kendiliğinden ziyaret eder; JavaScript çalıştırmadıkları için yanlışlıkla onay veremezler.
 */
export default function OnayEkrani({
  token,
  baslik,
  baslangic,
  slug: ilkSlug,
}: {
  token: string;
  baslik?: string;
  baslangic: Durum;
  slug?: string;
}) {
  const [durum, setDurum] = useState<Durum>(baslangic);
  const [hata, setHata] = useState<string>();
  const [slug, setSlug] = useState(ilkSlug);
  const gonderildi = useRef(false);

  useEffect(() => {
    if (baslangic !== "bekliyor" || gonderildi.current) return;
    gonderildi.current = true;
    tokenIleOnayla(token)
      .then((s) => {
        if (s.tamam) {
          setSlug(s.slug);
          setDurum("yayinda");
        } else {
          setHata(s.hata);
          setDurum("hata");
        }
      })
      .catch(() => {
        setHata("Bağlantı kurulamadı. İnternetinizi kontrol edip sayfayı yenileyin.");
        setDurum("hata");
      });
  }, [baslangic, token]);

  const icerik = {
    bekliyor: { ikon: <Loader2 className="size-10 animate-spin text-zinc-500" />, baslik: "Yayına alınıyor…", aciklama: baslik },
    yayinda: { ikon: <CheckCircle2 className="size-10 text-emerald-400" />, baslik: "Haber Yayına Alındı", aciklama: baslik },
    reddedildi: {
      ikon: <XCircle className="size-10 text-red-400" />,
      baslik: "Haber yayına alınamadı",
      aciklama: "Bu haber reddedilmiş. Yayına almak için önce panelden taslağa geri alın.",
    },
    gecersiz: {
      ikon: <XCircle className="size-10 text-red-400" />,
      baslik: "Geçersiz bağlantı",
      aciklama: "Bu onay bağlantısı geçersiz ya da haber silinmiş.",
    },
    hata: { ikon: <XCircle className="size-10 text-red-400" />, baslik: "Haber yayına alınamadı", aciklama: hata },
  }[durum];

  return (
    <div className="mx-auto max-w-sm pt-16">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-yuzey-2 p-8 text-center">
        <span aria-hidden>{icerik.ikon}</span>
        <h1 role="status" className="text-2xl font-bold tracking-tight text-metin">
          {icerik.baslik}
        </h1>
        {icerik.aciklama && <p className="text-sm leading-relaxed text-zinc-400">{icerik.aciklama}</p>}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {durum === "yayinda" && slug && (
            <Link
              href={`/haber/${slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Haberi Görüntüle
            </Link>
          )}
          {durum !== "bekliyor" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
            >
              Onay Paneli
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
