"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { haberAjaniniCalistir } from "@/lib/ajan";
import { durumGuncelle, haberById, haberGuncelle, type HaberDurumu } from "@/lib/haberler";
import { tarihteBugunuHazirla } from "@/lib/tarihteBugun";
import { gecerliKategori } from "@/lib/kategoriler";
import { guvenliUrl, videoyuNormallestir } from "@/lib/medya";
import { girisYapildiMi, OTURUM_CEREZI, oturumImzasi, sifreDogruMu } from "@/lib/oturum";

export type GirisDurumu = { hata?: string };

export async function girisYap(_onceki: GirisDurumu, form: FormData): Promise<GirisDurumu> {
  const sifre = String(form.get("sifre") ?? "");
  if (!sifreDogruMu(sifre)) {
    // Kaba kuvvet denemelerini yavaşlatmak için küçük bir bekleme
    await new Promise((r) => setTimeout(r, 800));
    return { hata: "Şifre hatalı. Lütfen tekrar deneyin." };
  }
  (await cookies()).set(OTURUM_CEREZI, oturumImzasi(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function cikisYap() {
  (await cookies()).delete({ name: OTURUM_CEREZI, path: "/admin" });
  redirect("/admin");
}

async function yetkiKontrol() {
  if (!(await girisYapildiMi())) redirect("/admin");
}

function yenile() {
  revalidatePath("/", "layout");
}

async function durumDegistir(form: FormData, durum: HaberDurumu) {
  await yetkiKontrol();
  await durumGuncelle(String(form.get("id")), durum);
  yenile();
}

export async function onayla(form: FormData) {
  await durumDegistir(form, "yayinda");
}

export async function reddet(form: FormData) {
  await durumDegistir(form, "reddedildi");
}

export async function taslagaAl(form: FormData) {
  await durumDegistir(form, "taslak");
}

export type DuzenleDurumu = { hata?: string };

export async function kaydet(_onceki: DuzenleDurumu, form: FormData): Promise<DuzenleDurumu> {
  await yetkiKontrol();

  const id = String(form.get("id") ?? "");
  if (!(await haberById(id))) return { hata: "Haber bulunamadı." };

  const baslik = String(form.get("baslik") ?? "").trim();
  const ozet = String(form.get("ozet") ?? "").trim();
  const kategori = form.get("kategori");
  const kaynakAdi = String(form.get("kaynakAdi") ?? "").trim();
  const kaynakUrl = String(form.get("kaynakUrl") ?? "").trim();
  const paragraflar = String(form.get("metin") ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s*\r?\n\s*/g, " ").trim())
    .filter(Boolean);

  if (!baslik || !ozet || !kaynakAdi) return { hata: "Başlık, özet ve kaynak adı boş bırakılamaz." };
  if (paragraflar.length === 0) return { hata: "Makale metni boş bırakılamaz." };
  if (!gecerliKategori(kategori)) return { hata: "Geçersiz kategori." };
  try {
    const url = new URL(kaynakUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
  } catch {
    return { hata: "Kaynak bağlantısı geçerli bir http(s) adresi olmalı." };
  }

  // Görsel / video isteğe bağlı: Boş bırakılırsa silinir (null).
  const gorselHam = String(form.get("gorselUrl") ?? "").trim();
  const videoHam = String(form.get("videoUrl") ?? "").trim();
  const gorselUrl = guvenliUrl(gorselHam);
  const videoUrl = videoyuNormallestir(videoHam);
  if (gorselHam && !gorselUrl) return { hata: "Görsel bağlantısı https:// ile başlayan geçerli bir adres olmalı." };
  if (videoHam && !videoUrl)
    return { hata: "Video bağlantısı bir YouTube linki ya da https ile başlayan .mp4/.webm dosyası olmalı." };

  await haberGuncelle(id, { baslik, ozet, paragraflar, kategori, kaynakAdi, kaynakUrl, gorselUrl, videoUrl });
  yenile();
  redirect("/admin");
}

export type YayinDurumu = { mesaj?: string; hata?: string };

/** Ajanı elle çalıştırır (gece yasağı elle tetiklemeyi engellemez): 1 haber bulup doğrudan yayınlar. */
export async function simdiYayinla(): Promise<YayinDurumu> {
  await yetkiKontrol();
  try {
    const rapor = await haberAjaniniCalistir({ gun: 1, adet: 1 });
    await tarihteBugunuHazirla().catch((e) => console.error(e));
    yenile();
    const h = rapor.kaydedilen[0];
    if (h) return { mesaj: `Yayınlandı: “${h.baslik}” (${h.kaynak})` };
    return { hata: rapor.hatalar[0] ?? `Uygun haber bulunamadı (${rapor.adaySayisi} aday incelendi).` };
  } catch (e) {
    console.error(e);
    return { hata: e instanceof Error ? e.message : "Ajan çalıştırılamadı." };
  }
}
