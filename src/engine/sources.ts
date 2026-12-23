export interface Source {
  name: string;
  detail: string;
  url: string;
}

/** Uygulamadaki her sağlık bilgisi buradaki kaynaklardan birine bağlanır. Son kontrol: 22 Aralık 2026. */
export const SOURCES: Record<string, Source> = {
  nhs: { name: 'NHS', detail: 'Birleşik Krallık Ulusal Sağlık Hizmeti, "What happens when you quit?"', url: 'https://www.nhs.uk/better-health/quit-smoking/' },
  cdc: { name: 'CDC', detail: 'ABD Hastalık Kontrol ve Önleme Merkezleri, "Benefits of Quitting Smoking", 15 Mayıs 2024', url: 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html' },
  acs: { name: 'Amerikan Kanser Derneği', detail: '"Health Benefits of Quitting Smoking Over Time", 23 Mayıs 2025', url: 'https://www.cancer.org/cancer/risk-prevention/tobacco/benefits-of-quitting-smoking-over-time.html' },
  bakanlik: { name: 'T.C. Sağlık Bakanlığı', detail: '"Hayatınız Duman Altında Kalmasın", 9 Şubat 2024', url: 'https://www.saglik.gov.tr/TR-102259/hayatiniz-duman-altinda-kalmasin.html' },
  yesilay: { name: 'Yeşilay', detail: 'Tütün bağımlılığı sayfası, Dünya Sağlık Örgütü 2020 verileriyle', url: 'https://www.yesilay.org.tr/bagimlilik/tutun-bagimliligi/' },
  nci: { name: 'ABD Ulusal Kanser Enstitüsü', detail: 'Nikotin yoksunluğu bilgi notu, 3 Ocak 2022', url: 'https://www.cancer.gov/about-cancer/causes-prevention/risk/tobacco/withdrawal-fact-sheet' },
  smokefree: { name: 'Smokefree.gov', detail: 'Sigara isteğiyle baş etme rehberi', url: 'https://smokefree.gov/challenges-when-quitting/cravings-triggers/how-manage-cravings' },
  hse: { name: 'HSE İrlanda', detail: 'İstek ve yoksunluk rehberi: bir istek genelde 3-5 dakikada geçer', url: 'https://www2.hse.ie/living-well/quit-smoking/get-help-to-quit/cravings-withdrawal/' },
  jha: { name: 'Jha ve ark., NEJM 2013', detail: '202 bin kişilik ABD araştırması, bırakma yaşına göre kazanılan yaşam', url: 'https://doi.org/10.1056/NEJMsa1211128' },
  doll: { name: 'Doll ve ark., BMJ 2004', detail: '34 bin İngiliz erkek hekimin 50 yıllık takibi', url: 'https://doi.org/10.1136/bmj.38142.554479.AE' },
  jackson: { name: 'Jackson ve ark., Addiction 2025', detail: 'University College London: dal başına ortalama 20 dakika (erkek 17, kadın 22)', url: 'https://doi.org/10.1111/add.16757' },
  taylor: { name: 'Taylor ve ark., BMJ 2014', detail: 'Bırakmanın ruh sağlığına etkisi, 26 çalışmanın birleşik analizi', url: 'https://doi.org/10.1136/bmj.g1151' },
  aubin: { name: 'Aubin ve ark., BMJ 2012', detail: 'Bıraktıktan sonra kilo değişimi, 62 çalışmanın birleşik analizi', url: 'https://doi.org/10.1136/bmj.e4439' },
  chaiton: { name: 'Chaiton ve ark., BMJ Open 2016', detail: 'Kalıcı bırakmadan önceki deneme sayısı', url: 'https://doi.org/10.1136/bmjopen-2016-011045' },
  tetris: { name: 'Skorka-Brown ve ark., Addictive Behaviors 2015', detail: '31 öğrenciyle bir haftalık çalışma: üç dakikalık görsel bulmaca, sigara dahil isteklerin gücünü ortalama 13,9 puan azaltmış', url: 'https://doi.org/10.1016/j.addbeh.2015.07.020' },
  mcclernon: { name: 'McClernon ve ark., 2004', detail: 'Derin nefesin yoksunluk belirtilerine etkisi, ön çalışma', url: 'https://pubmed.ncbi.nlm.nih.gov/15135559/' },
  patrick: { name: 'Patrick ve Hagtvedt, Journal of Consumer Research 2012', detail: '“Yapmam” diyenler ayartmaya “yapamam” diyenlerden daha iyi dayanmış. Deneyler yiyecek ve spor üzerine, sigara denenmemiş', url: 'https://doi.org/10.1086/663212' },
  hsi: { name: 'Sigara içme ağırlığı ölçeği (HSI)', detail: 'Fagerström testinin iki soruluk kısa biçimi, Alberta Health Services', url: 'https://www.albertahealthservices.ca/assets/info/trp/if-trp-tct-heaviness-of-smoking-index.pdf' },
  alo171: { name: 'ALO 171', detail: 'Sağlık Bakanlığı Sigara Bırakma Danışma Hattı', url: 'https://alo171.saglik.gov.tr/TR-66752/nasil-destek-alabilirim-.html' },
};
