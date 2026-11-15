"use client";

import { useActionState } from "react";
import { Mail } from "lucide-react";
import { testMailiGonder, type TestMailDurumu } from "./actions";

export default function TestMailButonu({ className }: { className: string }) {
  const [durum, eylem, bekliyor] = useActionState<TestMailDurumu>(testMailiGonder, {});

  return (
    <form action={eylem} className="flex flex-col items-end gap-1.5">
      <button className={`${className} disabled:opacity-60`} disabled={bekliyor}>
        <Mail className="size-4" aria-hidden />
        {bekliyor ? "Gönderiliyor…" : "Test Maili Gönder"}
      </button>
      {(durum.mesaj || durum.hata) && (
        <p role="status" className={`max-w-xs text-right text-xs ${durum.hata ? "text-red-400" : "text-zinc-500"}`}>
          {durum.hata ?? durum.mesaj}
        </p>
      )}
    </form>
  );
}
