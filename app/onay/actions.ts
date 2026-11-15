"use server";

import { revalidatePath } from "next/cache";
import { haberByToken, tokenIleYayinla } from "@/lib/haberler";

export type TokenOnaySonucu = { tamam: true; slug: string } | { tamam: false; hata: string };

/** Gizli onay tokeni ile haberi yayına alır. Token, şifrenin yerini tutar. */
export async function tokenIleOnayla(token: string): Promise<TokenOnaySonucu> {
  try {
    const yayinlanan = await tokenIleYayinla(String(token));
    if (yayinlanan) {
      revalidatePath("/", "layout");
      return { tamam: true, slug: yayinlanan.slug };
    }
    // Aynı linke ikinci kez dokunulduysa haber zaten yayındadır.
    const mevcut = await haberByToken(String(token));
    if (mevcut?.durum === "yayinda") return { tamam: true, slug: mevcut.slug };
    if (mevcut?.durum === "reddedildi")
      return { tamam: false, hata: "Bu haber reddedilmiş. Yayına almak için önce panelden taslağa geri alın." };
    return { tamam: false, hata: "Onay bağlantısı geçersiz." };
  } catch (e) {
    console.error(e);
    return { tamam: false, hata: "Bir sorun oluştu, lütfen tekrar deneyin." };
  }
}
