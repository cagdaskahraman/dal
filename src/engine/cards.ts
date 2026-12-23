import type { AppState, Profile } from './types';
import { computeStats, type Stats } from './stats';
import { dependence } from './dependence';
import { hash } from './rng';
import { dayKey } from './time';

export interface Card {
  id: string;
  title: string;
  body: string;
  sources?: string[];
  /** 0: uymuyor. Büyük değer daha öncelikli. */
  fit: (p: Profile, s: Stats) => number;
}

const between = (s: Stats, a: number, b: number) => !s.prep && s.days >= a && s.days < b;

export const CARDS: Card[] = [
  { id: 'zirve', title: 'Tepe ilk üç günde', sources: ['nci'], fit: (_, s) => (between(s, 0, 3) ? 9 : 0),
    body: 'Yoksunluk belirtileri genelde ilk 3 günde zirve yapar, ilk haftadan sonra hafifler. Şu an hissettiğin, işin en dik yeri.' },
  { id: 'sinir', title: 'Sinirli misin? Beklenen bir şey', sources: ['nci'], fit: (_, s) => (between(s, 1, 28) ? 6 : 0),
    body: 'Öfke ve huzursuzluk ilk hafta içinde zirveye çıkar, 2-4 hafta sürebilir. Çevrene söyle: “Bu ay biraz gergin olabilirim, geçecek.”' },
  { id: 'dakika', title: 'Bir istek 3-5 dakika sürer', sources: ['hse'], fit: (_, s) => (s.prep || s.days < 30 ? 5 : 1),
    body: 'İçsen de içmesen de geçer. Yapman gereken tek şey o birkaç dakikayı başka bir şeyle doldurmak.' },
  { id: 'aralik', title: 'İstekler seyrekleşir', sources: ['nci'], fit: (_, s) => (between(s, 5, 90) ? 4 : 0),
    body: 'İlk günlerde sık gelen istekler zamanla birbirinden uzaklaşır. Aylar sonra tek tük uğrayanlar da olur, onlar daha hafiftir.' },
  { id: 'denge', title: 'Sigara stresi azaltmıyor', sources: ['taylor'], fit: (p) => (p.triggers.includes('stres') || p.conditions.includes('ruh') ? 7 : 1),
    body: '26 çalışmanın ortak sonucu: bırakanların kaygı, depresyon ve stres düzeyi, içmeye devam edenlere göre azalıyor.' },
  { id: 'kilo', title: 'Kilo konusunda dürüst olalım', sources: ['aubin'], fit: (p, s) => (p.motives.includes('gorunum') ? 7 : between(s, 14, 180) ? 3 : 0),
    body: 'Bırakanlar ilk yılda ortalama 4-5 kilo alıyor, çoğu ilk üç ayda. Ama herkes değil: yaklaşık altı kişiden biri kilo veriyor. Önce sigarayı hallet, sıra kiloya gelir.' },
  { id: 'deneme', title: 'Önceki denemelerin boşa gitmedi', sources: ['chaiton'], fit: (p) => (p.bestPastDays > 0 ? 6 : 2),
    body: 'Kalıcı olarak bırakanların çoğu bunu ilk seferde yapmıyor. Bir araştırmaya göre birçok kişi için deneme sayısı 30’u buluyor. Her biri seni bu sefere hazırladı.' },
  { id: 'yuksek', title: 'Destek almak kaybetmek değil', sources: ['nci', 'alo171'], fit: (p, s) => (dependence(p).level === 'yuksek' && (s.prep || s.days < 30) ? 8 : 0),
    body: 'Nikotin bağımlılığın yüksek görünüyor. Nikotin bandı, sakızı ya da ilaç yoksunluğu hafifletebilir. ALO 171’e ya da doktoruna sor.' },
  { id: 'erken', title: 'Kırkından önce bırakmak', sources: ['jha'], fit: (p, s) => (new Date().getFullYear() - p.birthYear < 40 && !s.prep ? 4 : 0),
    body: '40 yaşından önce bırakanlar, sigaraya devam etmenin getirdiği ölüm riskinin yaklaşık %90’ından kurtuluyor.' },
  { id: 'gec-degil', title: 'Geç kalmadın', sources: ['cdc', 'doll'], fit: (p) => (new Date().getFullYear() - p.birthYear >= 50 ? 6 : 0),
    body: 'Uzun yıllar ve çok içenler de bırakmaktan fayda görüyor. 60 yaşında bırakanlar bile ortalama 3 yıl kazanıyor.' },
  { id: 'paket', title: 'Bir pakette yaklaşık yedi saat var', sources: ['jackson'], fit: () => 2,
    body: 'University College London’a göre her dal ortalama 20 dakikaya mal oluyor. Yirmi dal, bir gecelik uyku demek.' },
  { id: 'ilac', title: 'Düzenli ilaç kullanıyorsan', fit: (p, s) => (p.conditions.length && (s.prep || s.days < 45) ? 7 : 0),
    body: 'Sigarayı bıraktığını doktoruna söyle ve ilaçlarında bir ayar gerekip gerekmediğini sor.' },
  { id: 'bebek', title: 'Hamileysen', fit: (p) => (p.motives.includes('bebek') ? 6 : 0),
    body: 'Nikotin bandı, sakızı ya da başka bir ilaca başlamadan önce mutlaka doktoruna ya da ebene danış.' },
  { id: 'bulmaca', title: 'Göz ve el meşgulken istek zayıflıyor', sources: ['tetris'], fit: (_, s) => (s.prep || s.days < 60 ? 5 : 1),
    body: 'Küçük bir çalışmada üç dakikalık görsel bulmaca, sigara da dahil isteklerin gücünü ortalama 14 puan düşürmüş. Kriz ekranındaki Karo diz bu yüzden var.' },
  { id: 'icmem', title: '“İçemem” değil, “içmem”', sources: ['patrick'], fit: (_, s) => (s.prep || s.days < 90 ? 6 : 2),
    body: 'Bir araştırmada ayartmaya “yapmam” diyenler, “yapamam” diyenlerden daha iyi dayanmış. Deneyler yiyecek ve spor üzerineydi. Gölge oyununda bu sözün provasını yapabilirsin.' },
  { id: 'nefes', title: 'Derin nefes yoksunluğa iyi geliyor', sources: ['mcclernon'], fit: (p, s) => (s.days < 30 ? (p.triggers.includes('stres') ? 6 : 4) : 1),
    body: 'Bir ön çalışmada düzenli aralıklarla derin nefes almak, sigarasız geçen ilk saatlerdeki yoksunluk belirtilerini hafifletmiş. Üfle aracıyla dene.' },
  { id: 'esik28', title: '28 gün neden önemli?', sources: ['nhs'], fit: (_, s) => (between(s, 10, 28) ? 7 : 0),
    body: 'NHS’e göre 28 gün dumansız kalanların tamamen bırakma ihtimali çok daha yüksek. Oraya az kaldı.' },
  { id: 'uzak', title: 'Uzun oyun', sources: ['cdc'], fit: (_, s) => (s.days >= 90 ? 5 : 0),
    body: 'Buradan sonrası sessiz ilerler: kalp krizi, inme ve kanser risklerin yıllar içinde düşmeye devam ediyor.' },
];

export function cardsFor(st: AppState, now: Date): Card[] {
  const p = st.profile!;
  const s = computeStats(st, now);
  return CARDS.map((c) => ({ c, f: c.fit(p, s) }))
    .filter((x) => x.f > 0)
    .sort((a, b) => b.f - a.f)
    .map((x) => x.c);
}

/** Günün kartı: en uygun beş kart arasında gün gün döner. */
export function cardOfDay(st: AppState, now: Date): Card {
  const top = cardsFor(st, now).slice(0, 5);
  return top[hash(dayKey(now) + st.profile!.seed) % top.length];
}
