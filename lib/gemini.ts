import "server-only";

/*
 * Google Gemini API (ücretsiz katman) ile JSON yanıt üretme.
 * Ek paket gerekmez; Gemini'nin REST API'sine doğrudan istek atılır.
 * Model GEMINI_MODEL ile değiştirilebilir; varsayılan model bulunamazsa yedek modele geçilir.
 */

const VARSAYILAN_MODELLER = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash-lite"];

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

function anahtar(): string {
  const a = process.env.GEMINI_API_KEY?.trim();
  if (!a) throw new Error("GEMINI_API_KEY tanımlı değil (.env.local ve Vercel ortam değişkenleri).");
  return a;
}

type GeminiYaniti = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

async function tekModel(model: string, sistem: string, istem: string): Promise<string> {
  for (let deneme = 1; ; deneme++) {
    const yanit = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": anahtar() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sistem }] },
          contents: [{ role: "user", parts: [{ text: istem }] }],
          generationConfig: { responseMimeType: "application/json", maxOutputTokens: 32768 },
        }),
        signal: AbortSignal.timeout(150_000),
      },
    );

    if (yanit.ok) {
      const veri = (await yanit.json()) as GeminiYaniti;
      const metin = (veri.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("");
      if (!metin) {
        throw new Error(
          `Gemini boş yanıt döndü (${veri.promptFeedback?.blockReason ?? veri.candidates?.[0]?.finishReason ?? "bilinmiyor"})`,
        );
      }
      return metin;
    }

    const ayrinti = (await yanit.text().catch(() => "")).slice(0, 400);
    // Dakikalık kota dolduysa (429) ya da sunucu yoğunsa (5xx) biraz bekleyip tekrar dene.
    if ((yanit.status === 429 || yanit.status >= 500) && deneme < 3) {
      await bekle(deneme * 15_000);
      continue;
    }
    const hata = new Error(`Gemini hatası (${model}, ${yanit.status}): ${ayrinti}`);
    (hata as Error & { durum?: number }).durum = yanit.status;
    throw hata;
  }
}

/** Sistem talimatı + istemle Gemini'yi çağırır ve yanıtı JSON olarak döndürür. */
export async function geminiJson<T>(sistem: string, istem: string): Promise<T> {
  const elle = process.env.GEMINI_MODEL?.trim();
  const modeller = elle ? [elle] : VARSAYILAN_MODELLER;
  let sonHata: unknown;
  for (const model of modeller) {
    try {
      const metin = await tekModel(model, sistem, istem);
      const temiz = metin.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
      return JSON.parse(temiz) as T;
    } catch (e) {
      sonHata = e;
      // Model adı bulunamadıysa (404) ya da yanıt bozuksa sıradaki modeli dene; anahtar hatasıysa dur.
      const durum = (e as { durum?: number }).durum;
      if (durum === 400 || durum === 401 || durum === 403) throw e;
    }
  }
  throw sonHata;
}
