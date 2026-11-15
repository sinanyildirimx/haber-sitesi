/*
 * Haber ajanının taradığı RSS kaynakları.
 * Bir kaynak çalışmazsa (kapanırsa, adres değişirse) ajan onu atlar ve diğerleriyle devam eder.
 * Yeni kaynak eklemek için listeye bir satır eklemek yeterli.
 */

export type Kaynak = {
  ad: string;
  url: string;
  /** Yapay zekaya ipucu: Bu kaynak genelde hangi alanda yazar? */
  alan: string;
};

export const KAYNAKLAR: Kaynak[] = [
  // --- Bilim / uzay ---
  { ad: "NASA", url: "https://www.nasa.gov/news-release/feed/", alan: "uzay, bilim" },
  { ad: "ScienceDaily", url: "https://www.sciencedaily.com/rss/top/science.xml", alan: "bilim" },
  { ad: "Phys.org", url: "https://phys.org/rss-feed/", alan: "bilim, fizik, uzay" },
  { ad: "Nature", url: "https://www.nature.com/nature.rss", alan: "bilim" },
  { ad: "Live Science", url: "https://www.livescience.com/feeds/all", alan: "bilim, tarih" },
  { ad: "Space.com", url: "https://www.space.com/feeds/all", alan: "uzay" },
  { ad: "BBC Science & Environment", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", alan: "bilim, iklim" },

  // --- Teknoloji / yapay zeka ---
  { ad: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", alan: "teknoloji, yapay zeka" },
  { ad: "MIT News – Yapay Zeka", url: "https://news.mit.edu/rss/topic/artificial-intelligence2", alan: "yapay zeka" },
  { ad: "Ars Technica – Bilim", url: "https://feeds.arstechnica.com/arstechnica/science", alan: "bilim" },
  { ad: "Ars Technica – Teknoloji", url: "https://feeds.arstechnica.com/arstechnica/technology-lab", alan: "teknoloji" },
  { ad: "The Verge – Yapay Zeka", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", alan: "yapay zeka" },
  { ad: "Google Blog – Yapay Zeka", url: "https://blog.google/technology/ai/rss/", alan: "yapay zeka" },

  // --- Tarih / arkeoloji ---
  { ad: "Smithsonian – Tarih", url: "https://www.smithsonianmag.com/rss/history/", alan: "tarih" },

  // --- Küresel gündem (iklim, uluslararası bilim kararları) ---
  { ad: "BM Haberleri – İklim", url: "https://news.un.org/feed/subscribe/en/news/topic/climate-change/feed/rss.xml", alan: "küresel gündem, iklim" },
  { ad: "BM Haberleri – Sağlık", url: "https://news.un.org/feed/subscribe/en/news/topic/health/feed/rss.xml", alan: "küresel gündem, sağlık" },

  // --- Türkçe ---
  { ad: "Arkeofili", url: "https://arkeofili.com/feed/", alan: "tarih, arkeoloji (Türkçe)" },
  { ad: "Webtekno", url: "https://www.webtekno.com/rss.xml", alan: "teknoloji, bilim (Türkçe)" },
  { ad: "ShiftDelete.Net", url: "https://shiftdelete.net/feed", alan: "teknoloji (Türkçe)" },
  { ad: "Evrim Ağacı", url: "https://evrimagaci.org/rss.xml", alan: "bilim (Türkçe)" },
  { ad: "Anadolu Ajansı – Bilim Teknoloji", url: "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji", alan: "bilim, teknoloji (Türkçe)" },
  { ad: "BBC Türkçe", url: "https://feeds.bbci.co.uk/turkce/rss.xml", alan: "genel (Türkçe) — yalnızca bilim/iklim/uzay haberleri uygun" },
];
