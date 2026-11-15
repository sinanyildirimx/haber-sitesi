import Link from "next/link";
import { Suspense } from "react";
import KategoriFiltre from "./KategoriFiltre";

export default function Ust() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-zemin/95 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-[1400px] items-center gap-4 px-4">
        <Link href="/" className="mr-2 shrink-0 text-2xl font-bold tracking-tight text-metin transition hover:text-zinc-300">
          Polomp
        </Link>
        <Suspense fallback={<div className="flex-1" />}>
          <KategoriFiltre />
        </Suspense>
      </div>
    </header>
  );
}
