"use client";

import { useActionState } from "react";
import { Zap } from "lucide-react";
import { simdiYayinla, type YayinDurumu } from "./actions";

/** Ajanı elle tetikler: 1 haber bulur, yazar ve doğrudan yayınlar (gece yasağında da çalışır). */
export default function SimdiYayinlaButonu({ className }: { className: string }) {
  const [durum, eylem, bekliyor] = useActionState<YayinDurumu>(simdiYayinla, {});

  return (
    <form action={eylem} className="flex flex-col items-end gap-1.5">
      <button className={`${className} disabled:opacity-60`} disabled={bekliyor}>
        <Zap className="size-4" aria-hidden />
        {bekliyor ? "Hazırlanıyor… (1-2 dk)" : "Şimdi Haber Yayınla"}
      </button>
      {(durum.mesaj || durum.hata) && (
        <p role="status" className={`max-w-xs text-right text-xs ${durum.hata ? "text-red-400" : "text-zinc-500"}`}>
          {durum.hata ?? durum.mesaj}
        </p>
      )}
    </form>
  );
}
