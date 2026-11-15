"use client";

import { useState } from "react";
import { dogrudanVideoMu, youtubeGomme, youtubeKimligi } from "@/lib/medya";
import Gorsel from "./Gorsel";

/*
 * Haber detay sayfasının üstündeki medya alanı:
 * YouTube videosu → gömülü oynatıcı; doğrudan video (mp4/webm) → video oynatıcı;
 * video yoksa (ya da oynatılamazsa) ana görsel; hiçbiri yoksa hiçbir şey (sade tipografi).
 */
export default function HaberMedyasi({
  gorselUrl,
  videoUrl,
  baslik,
  kaynakAdi,
}: {
  gorselUrl: string | null;
  videoUrl: string | null;
  baslik: string;
  kaynakAdi: string;
}) {
  const [videoHatasi, setVideoHatasi] = useState(false);
  const ytId = youtubeKimligi(videoUrl);
  const not = <p className="mt-3 text-center text-xs text-zinc-500">{`Görsel: ${kaynakAdi}`}</p>;

  if (ytId) {
    return (
      <figure className="mx-auto max-w-3xl px-4 pt-10">
        <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
          <iframe
            src={youtubeGomme(ytId)}
            title={baslik}
            className="size-full"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <figcaption className="mt-3 text-center text-xs text-zinc-500">{`Video: ${kaynakAdi}`}</figcaption>
      </figure>
    );
  }

  if (videoUrl && dogrudanVideoMu(videoUrl) && !videoHatasi) {
    return (
      <figure className="mx-auto max-w-3xl px-4 pt-10">
        <video
          src={videoUrl}
          poster={gorselUrl ?? undefined}
          controls
          playsInline
          preload="metadata"
          onError={() => setVideoHatasi(true)}
          className="aspect-video w-full rounded-2xl border border-white/10 bg-black"
        />
        <figcaption className="mt-3 text-center text-xs text-zinc-500">{`Video: ${kaynakAdi}`}</figcaption>
      </figure>
    );
  }

  if (gorselUrl) {
    return (
      // Boşluk (mt-10) görselin kendisinde: Görsel yüklenemezse arkada boş alan da kalmaz.
      <figure className="mx-auto max-w-3xl px-4">
        <Gorsel src={gorselUrl} alt={baslik} className="mt-10 aspect-[16/9] rounded-2xl border border-white/10 bg-zinc-900">
          {not}
        </Gorsel>
      </figure>
    );
  }

  return null;
}
