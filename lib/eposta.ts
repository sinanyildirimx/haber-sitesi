import "server-only";
import type { OnayBilgisi } from "./haberler";
import { KATEGORILER } from "./kategoriler";

/*
 * Resend ile bildirim maili. Ek paket gerekmez; Resend'in API'sine doğrudan istek atılır.
 * Ücretsiz planda alan adı doğrulamadan "onboarding@resend.dev" adresinden,
 * yalnızca Resend hesabını açtığınız e-posta adresine mail gönderilebilir — bu kullanım için yeterli.
 */

const kac = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function ayar(ad: string): string {
  const deger = process.env[ad]?.trim();
  if (!deger) throw new Error(`${ad} .env.local dosyasında tanımlı değil.`);
  return deger;
}

/** Sitenin herkese açık adresi: SITE_URL yoksa Vercel'in kalıcı yayın adresi kullanılır. */
function siteAdresi(): string {
  const elle = process.env.SITE_URL?.trim();
  if (elle) return elle.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return ayar("SITE_URL");
}

export function onayLinki(token: string): string {
  return `${siteAdresi()}/onay/${token}`;
}

/**
 * Onay maili ŞİMDİLİK KAPALI: Ajan haberleri doğrudan yayına alıyor, hiçbir yerden mail gitmez.
 * Yeniden açmak için true yapın (ajan da tekrar taslak + mail akışına alınmalı: lib/ajan.ts).
 */
export const ONAY_MAILI_ACIK = false;

export async function taslakBildirimiGonder(haber: OnayBilgisi, { test = false } = {}): Promise<void> {
  if (!ONAY_MAILI_ACIK) throw new Error("Onay maili şu anda kapalı.");
  const link = onayLinki(haber.onayTokeni);
  const konu = `${test ? "[Test] " : ""}Polomp · Onay bekliyor: ${haber.baslik}`;
  const kategori = KATEGORILER[haber.kategori]?.ad ?? haber.kategori;

  // Sitedeki detay sayfasıyla aynı içerik: Özet (giriş paragrafı) + makalenin tüm paragrafları, kesintisiz.
  const paragraflarHtml = haber.paragraflar
    .map((p) => `<p style="margin:0 0 20px;font-size:17px;line-height:1.75;color:#3f3f46">${kac(p)}</p>`)
    .join("\n    ");

  // Görsel ve video: Onaylamadan önce kontrol edilebilsin. Yoksa hiçbir şey eklenmez.
  const gorselHtml = haber.gorselUrl
    ? `<img src="${kac(haber.gorselUrl)}" alt="" width="552" style="display:block;width:100%;max-width:552px;height:auto;margin:0 0 8px;border-radius:12px;border:0">
    <p style="margin:0 0 20px;font-size:12px;color:#a1a1aa">Görsel: ${kac(haber.kaynakAdi)} · <a href="${kac(haber.gorselUrl)}" style="color:#a1a1aa">görseli aç</a></p>`
    : `<p style="margin:0 0 20px;font-size:12px;color:#a1a1aa">Görsel yok — haber sitede sade metin olarak görünecek.</p>`;
  const videoHtml = haber.videoUrl
    ? `<a href="${kac(haber.videoUrl)}" style="display:block;margin:0 0 24px;padding:14px 16px;border-radius:12px;background:#fef2f2;color:#b91c1c;font-weight:700;font-size:15px;text-decoration:none">▶ Habere ait videoyu izle<br><span style="font-weight:400;font-size:12px;color:#71717a;word-break:break-all">${kac(haber.videoUrl)}</span></a>`
    : "";

  const html = `<!doctype html>
<html lang="tr"><body style="margin:0;padding:16px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-bottom:1px solid #e4e4e7"><tr>
      <td style="padding:0 0 14px;font-size:20px;font-weight:800;letter-spacing:-.02em;color:#18181b">Polomp</td>
      <td style="padding:0 0 14px;font-size:13px;text-align:right"><a href="${kac(link)}" style="color:#16a34a;font-weight:700;text-decoration:none">✓ Hemen onayla ve yayınla</a></td>
    </tr></table>
    <span style="display:inline-block;margin:0 0 14px;padding:4px 10px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${kac(kategori.toLocaleUpperCase("tr-TR"))}</span>
    <h1 style="margin:0 0 24px;font-size:26px;line-height:1.3;font-weight:800">${kac(haber.baslik)}</h1>
    ${gorselHtml}
    ${videoHtml}
    <p style="margin:0 0 24px;font-size:18px;line-height:1.65;font-weight:600;color:#18181b">${kac(haber.ozet)}</p>
    ${paragraflarHtml}
    <div style="margin:32px 0 0;padding:20px;border-radius:12px;background:#f4f4f5">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#71717a">Orijinal kaynak</p>
      <p style="margin:0 0 6px;font-size:16px;font-weight:700">${kac(haber.kaynakAdi)}</p>
      <a href="${kac(haber.kaynakUrl)}" style="font-size:14px;color:#2563eb;word-break:break-all">${kac(haber.kaynakUrl)}</a>
    </div>
    <a href="${kac(link)}" style="display:block;margin:24px 0 0;text-align:center;background:#18181b;color:#ffffff;text-decoration:none;font-weight:700;font-size:17px;padding:18px 20px;border-radius:12px">Tek Tıkla Onayla ve Yayınla</a>
    <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#a1a1aa">Bu bağlantı yalnızca bu habere özeldir; şifre gerektirmez. Maili kimseyle paylaşmayın.</p>
    <p style="margin:24px 0 0;padding:16px 0 0;border-top:1px solid #e4e4e7;font-size:13px;color:#71717a">— <strong style="color:#18181b">Polomp</strong> Onay Sistemi</p>
  </div>
</body></html>`;

  const text = [
    `POLOMP — Hemen onayla ve yayınla: ${link}`,
    `[${kategori.toLocaleUpperCase("tr-TR")}]`,
    haber.baslik,
    haber.gorselUrl ? `Görsel: ${haber.gorselUrl}` : "Görsel yok",
    ...(haber.videoUrl ? [`Video: ${haber.videoUrl}`] : []),
    haber.ozet,
    ...haber.paragraflar,
    `Orijinal kaynak: ${haber.kaynakAdi}\n${haber.kaynakUrl}`,
    `Tek Tıkla Onayla ve Yayınla:\n${link}`,
    `— Polomp Onay Sistemi`,
  ].join("\n\n");

  const yanit = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ayar("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.BILDIRIM_GONDEREN?.trim() || "Polomp <onboarding@resend.dev>",
      to: [ayar("BILDIRIM_EPOSTA")],
      subject: konu,
      html,
      text,
    }),
  });

  if (!yanit.ok) {
    const ayrinti = await yanit.text().catch(() => "");
    throw new Error(`Mail gönderilemedi (${yanit.status}): ${ayrinti.slice(0, 300)}`);
  }
}
