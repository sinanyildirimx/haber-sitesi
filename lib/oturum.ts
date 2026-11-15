import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const OTURUM_CEREZI = "polomp_admin";

function gizliAnahtar(): string {
  const anahtar = process.env.OTURUM_GIZLI_ANAHTAR;
  if (!anahtar) throw new Error("OTURUM_GIZLI_ANAHTAR tanımlı değil (.env.local).");
  return anahtar;
}

function esitMi(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Çerezde saklanan imza: şifre değişince eski oturumlar da geçersiz olur. */
export function oturumImzasi(): string {
  return createHmac("sha256", gizliAnahtar())
    .update(`admin:${process.env.ADMIN_SIFRE ?? ""}`)
    .digest("hex");
}

export function sifreDogruMu(sifre: string): boolean {
  const beklenen = process.env.ADMIN_SIFRE;
  if (!beklenen) return false;
  return esitMi(sifre, beklenen);
}

export async function girisYapildiMi(): Promise<boolean> {
  const deger = (await cookies()).get(OTURUM_CEREZI)?.value;
  return !!deger && esitMi(deger, oturumImzasi());
}
