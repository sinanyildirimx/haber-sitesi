import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { haberById } from "@/lib/haberler";
import { girisYapildiMi } from "@/lib/oturum";
import DuzenleFormu from "./DuzenleFormu";

export const dynamic = "force-dynamic";

export default async function DuzenleSayfasi({ params }: { params: Promise<{ id: string }> }) {
  if (!(await girisYapildiMi())) redirect("/admin");

  const haber = await haberById((await params).id);
  if (!haber) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition hover:text-white">
        <ArrowLeft className="size-4" aria-hidden />
        Panele dön
      </Link>
      <h1 className="mt-6 text-3xl font-bold tracking-tight text-metin">Haberi Düzenle</h1>
      <p className="mt-2 text-sm text-zinc-500">Değişiklikler kaydedilir; haberin yayın durumu değişmez.</p>
      <DuzenleFormu haber={haber} />
    </div>
  );
}
