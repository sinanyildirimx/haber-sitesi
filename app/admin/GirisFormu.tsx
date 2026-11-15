"use client";

import { useActionState } from "react";
import { Lock } from "lucide-react";
import { girisYap, type GirisDurumu } from "./actions";

export default function GirisFormu() {
  const [durum, eylem, bekliyor] = useActionState<GirisDurumu, FormData>(girisYap, {});

  return (
    <div className="mx-auto max-w-sm pt-16">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-yuzey-2 p-6">
        <div className="flex items-center gap-2">
          <Lock className="size-4 text-zinc-500" aria-hidden />
          <h1 className="text-base font-bold text-metin">Onay Paneli</h1>
        </div>
        <p className="mt-1 text-xs text-zinc-500">Devam etmek için yönetici şifresini girin.</p>

        <form action={eylem} className="mt-5 space-y-3">
          <label className="block">
            <span className="sr-only">Şifre</span>
            <input
              type="password"
              name="sifre"
              required
              autoFocus
              autoComplete="current-password"
              placeholder="Şifre"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-metin placeholder:text-zinc-600 outline-none focus:border-zinc-600"
            />
          </label>
          {durum.hata && (
            <p role="alert" className="text-xs text-red-400">
              {durum.hata}
            </p>
          )}
          <button
            type="submit"
            disabled={bekliyor}
            className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-60"
          >
            {bekliyor ? "Kontrol ediliyor…" : "Giriş Yap"}
          </button>
        </form>
      </div>
    </div>
  );
}
