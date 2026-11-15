"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { KATEGORILER, KATEGORI_SLUGLARI } from "@/lib/kategoriler";

const temel = "flex shrink-0 items-center rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all";
const aktif = "border-white bg-white text-black";
const pasif = "border-transparent text-zinc-400 hover:border-zinc-700 hover:bg-white/5 hover:text-metin";

export default function KategoriFiltre() {
  const yol = usePathname();
  const secili = useSearchParams().get("kategori");
  const anaSayfa = yol === "/";

  const ogeler = [
    { href: "/", ad: "Tümü", aktifMi: anaSayfa && !secili },
    ...KATEGORI_SLUGLARI.map((slug) => ({
      href: `/?kategori=${slug}`,
      ad: KATEGORILER[slug].ad,
      aktifMi: anaSayfa && secili === slug,
    })),
  ];

  return (
    <nav aria-label="Kategoriler" className="kaydirma-gizle min-w-0 flex-1 overflow-x-auto">
      <ul className="flex w-max items-center gap-0.5 md:mx-auto">
        {ogeler.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              scroll={false}
              className={`${temel} ${o.aktifMi ? aktif : pasif}`}
              aria-current={o.aktifMi ? "page" : undefined}
            >
              {o.ad}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
