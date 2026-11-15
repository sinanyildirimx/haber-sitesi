import type { Metadata } from "next";
import { haberByToken } from "@/lib/haberler";
import OnayEkrani from "./OnayEkrani";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Haber Onayı",
  robots: { index: false, follow: false },
  // Gizli token adres çubuğunda olduğu için başka sitelere iletilmesin
  referrer: "no-referrer",
};

export default async function OnaySayfasi({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const haber = await haberByToken(token);

  return (
    <OnayEkrani
      token={token}
      baslik={haber?.baslik}
      baslangic={!haber ? "gecersiz" : haber.durum === "taslak" ? "bekliyor" : haber.durum}
      slug={haber?.slug}
    />
  );
}
