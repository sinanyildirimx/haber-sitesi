"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Dış kaynaktan gelen haber görseli.
 * - Görsel ancak gerçekten yüklendiğinde yumuşakça görünür (yarım/boş kutu görünmez).
 * - Yüklenemezse bileşen tamamen kaybolur: Kırık resim simgesi ya da boş çerçeve asla kalmaz.
 */
export default function Gorsel({
  src,
  alt = "",
  className = "",
  children,
}: {
  src: string;
  alt?: string;
  /** Kapsayıcının boyut/oran/köşe sınıfları */
  className?: string;
  /** Görselin altına eklenecek içerik (ör. kaynak notu); görsel yoksa o da gösterilmez */
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [durum, setDurum] = useState<"bekliyor" | "hazir" | "hata">("bekliyor");

  // Sunucuda çizilen görsel, sayfa etkileşimli olmadan önce yüklenmiş ya da hata vermiş olabilir.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) setDurum(img.naturalWidth > 0 ? "hazir" : "hata");
  }, []);

  if (durum === "hata") return null;

  return (
    <>
      <div className={`overflow-hidden ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Haber görselleri birçok farklı siteden geliyor */}
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setDurum("hazir")}
          onError={() => setDurum("hata")}
          className={`size-full object-cover transition-opacity duration-500 ${durum === "hazir" ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      {children}
    </>
  );
}
