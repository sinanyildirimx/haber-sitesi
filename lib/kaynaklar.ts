/*
 * Haber ajanının taradığı RSS kaynakları.
 * Bir kaynak çalışmazsa (kapanırsa, adres değişirse) ajan onu atlar ve diğerleriyle devam eder.
 * Yeni kaynak eklemek için listeye bir satır eklemek yeterli.
 * Kaynak çeşitliliği (rotasyon) site alan adına göre uygulanır (lib/ajan.ts).
 */

export type Kaynak = {
  ad: string;
  url: string;
  /** Yapay zekaya ipucu: Bu kaynak genelde hangi alanda yazar? */
  alan: string;
};

export const KAYNAKLAR: Kaynak[] = [
  // ===================== GLOBAL =====================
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

  // --- Tarih ---
  { ad: "Smithsonian – Tarih", url: "https://www.smithsonianmag.com/rss/history/", alan: "tarih" },

  // --- Oyun ---
  { ad: "Polygon", url: "https://www.polygon.com/rss/index.xml", alan: "oyun" },
  { ad: "Eurogamer", url: "https://www.eurogamer.net/feed", alan: "oyun" },
  { ad: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed", alan: "oyun (PC)" },

  // --- Otomobil ---
  { ad: "Motor1", url: "https://www.motor1.com/rss/news/all/", alan: "otomobil" },
  { ad: "Electrek", url: "https://electrek.co/feed/", alan: "otomobil, elektrikli araçlar, enerji" },

  // --- Eğlence (sinema, dizi, müzik) ---
  { ad: "/Film", url: "https://www.slashfilm.com/feed/", alan: "eğlence: sinema, dizi" },
  { ad: "Pitchfork", url: "https://pitchfork.com/feed/feed-news/rss", alan: "eğlence: müzik" },

  // ===================== TÜRKİYE (Türkçe) =====================
  // --- Bilim ---
  { ad: "Evrim Ağacı", url: "https://evrimagaci.org/rss.xml", alan: "bilim (Türkçe)" },
  { ad: "Herkese Bilim Teknoloji", url: "https://www.herkesebilimteknoloji.com/feed", alan: "bilim, teknoloji (Türkçe)" },
  { ad: "Anadolu Ajansı – Bilim Teknoloji", url: "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji", alan: "bilim, teknoloji (Türkçe)" },
  { ad: "TRT Haber – Bilim Teknoloji", url: "https://www.trthaber.com/bilim_teknoloji_articles.rss", alan: "bilim, teknoloji (Türkçe)" },

  // --- Teknoloji / yapay zeka ---
  { ad: "Webtekno", url: "https://www.webtekno.com/rss.xml", alan: "teknoloji, bilim (Türkçe)" },
  { ad: "ShiftDelete.Net", url: "https://shiftdelete.net/feed", alan: "teknoloji (Türkçe)" },
  { ad: "DonanımHaber", url: "https://www.donanimhaber.com/rss/tum/", alan: "teknoloji, oyun, otomobil (Türkçe)" },
  { ad: "CHIP Online", url: "https://www.chip.com.tr/rss", alan: "teknoloji (Türkçe)" },
  { ad: "Teknoblog", url: "https://www.teknoblog.com/feed/", alan: "teknoloji (Türkçe)" },
  { ad: "LOG", url: "https://www.log.com.tr/feed/", alan: "teknoloji, otomobil (Türkçe)" },
  { ad: "NTV – Teknoloji", url: "https://www.ntv.com.tr/teknoloji.rss", alan: "teknoloji (Türkçe)" },
  { ad: "Webrazzi – Yapay Zeka", url: "https://webrazzi.com/kategori/yapay-zeka/feed/", alan: "yapay zeka (Türkçe)" },

  // --- Tarih ---
  { ad: "Arkeofili", url: "https://arkeofili.com/feed/", alan: "tarih, arkeoloji (Türkçe)" },

  // --- Oyun ---
  { ad: "Merlin'in Kazanı", url: "https://www.merlininkazani.com/rss", alan: "oyun (Türkçe)" },
  { ad: "Oyungezer", url: "https://www.oyungezer.com.tr/rss", alan: "oyun (Türkçe)" },

  // --- Otomobil ---
  { ad: "Motor1 Türkiye", url: "https://tr.motor1.com/rss/news/all/", alan: "otomobil (Türkçe)" },
  { ad: "NTV – Otomobil", url: "https://www.ntv.com.tr/otomobil.rss", alan: "otomobil (Türkçe)" },

  // --- Eğlence / kültür-sanat ---
  { ad: "Beyazperde", url: "https://www.beyazperde.com/rss/haberler.xml", alan: "eğlence: sinema, dizi (Türkçe)" },
  { ad: "Kayıp Rıhtım", url: "https://kayiprihtim.com/feed/", alan: "eğlence: bilimkurgu/fantastik kitap, film, dizi, oyun (Türkçe)" },
  { ad: "Bant Mag", url: "https://bantmag.com/feed", alan: "eğlence: müzik, kültür-sanat (Türkçe)" },
  { ad: "Sanatatak", url: "https://www.sanatatak.com/feed", alan: "eğlence: kültür-sanat (Türkçe)" },
  { ad: "TRT Haber – Kültür Sanat", url: "https://www.trthaber.com/kultur_sanat_articles.rss", alan: "eğlence: kültür-sanat, tarih (Türkçe)" },
];
