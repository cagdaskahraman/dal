import type { AppState, Condition } from './types';
import { computeStats } from './stats';
import { DAY, HOUR, ms } from './time';

export interface HealthMilestone {
  id: string;
  hours: number;
  /** "20 dakika" gibi okunur süre */
  when: string;
  title: string;
  body: string;
  /** Kısa süreli etkiler son daldan, uzun süreliler bırakış anından sayılır */
  basis: 'son' | 'birakis';
  sources: string[];
  /** Kaynaklar arasındaki fark ya da ölçümün sınırı */
  note?: string;
  relevant?: Condition[];
}

const D = 24;
const Y = 365.25 * 24;

export const HEALTH: HealthMilestone[] = [
  { id: '20dk', hours: 1 / 3, when: '20 dakika', title: 'Nabzın yavaşlıyor', basis: 'son', sources: ['nhs', 'yesilay'], relevant: ['kalp'],
    body: 'Nabzın normale dönmeye başlıyor. Yeşilay, Dünya Sağlık Örgütü verileriyle tansiyonun da bu sürede düştüğünü belirtiyor.' },
  { id: '8s', hours: 8, when: '8 saat', title: 'Oksijenin toparlanıyor', basis: 'son', sources: ['nhs'], relevant: ['solunum', 'kalp'],
    body: 'Kanındaki karbonmonoksit yarıya iniyor, oksijen düzeyin toparlanıyor.' },
  { id: '24s', hours: 24, when: '24 saat', title: 'Kanında nikotin kalmıyor', basis: 'son', sources: ['cdc'],
    body: 'Kandaki nikotin düzeyi sıfıra iniyor. Huzursuzluk hissediyorsan sebebi bu: bedenin nikotinsiz çalışmayı öğreniyor.' },
  { id: '48s', hours: 48, when: '48 saat', title: 'Tat ve koku geri geliyor', basis: 'son', sources: ['nhs'],
    body: 'Karbonmonoksit, içmeyen birinin düzeyine iniyor. Akciğerlerin mukusu temizliyor, tat ve koku alma duyun iyileşiyor.',
    note: 'Karbonmonoksitin normale dönme süresi kaynağa göre değişiyor: Dünya Sağlık Örgütü 12 saat, NHS 48 saat, CDC birkaç gün diyor.' },
  { id: '72s', hours: 72, when: '72 saat', title: 'Nefes almak kolaylaşıyor', basis: 'son', sources: ['nhs', 'nci'], relevant: ['solunum'],
    body: 'Bronşların gevşemeye başlıyor, enerjin artıyor. Yoksunluk belirtileri de genelde ilk 3 günde zirve yapar: tepe burada aşılıyor.' },
  { id: '7g', hours: 7 * D, when: '1 hafta', title: 'En zor hafta bitiyor', basis: 'birakis', sources: ['nci'], relevant: ['ruh'],
    body: 'Yoksunluk belirtileri genelde en çok ilk haftada hissedilir. Bundan sonra istekler seyrekleşir.' },
  { id: '14g', hours: 14 * D, when: '2 hafta', title: 'Dolaşımın düzeliyor', basis: 'birakis', sources: ['nhs', 'bakanlik', 'smokefree'], relevant: ['kalp', 'diyabet'],
    body: 'Kan, kalbine ve kaslarına daha rahat ulaşmaya başlıyor. Bu iyileşme 2 ile 12 hafta arasında sürüyor.' },
  { id: '28g', hours: 28 * D, when: '28 gün', title: 'Kalıcılık eşiği', basis: 'birakis', sources: ['nhs', 'nci'],
    body: 'NHS, 28 gün dumansız kalanların tamamen bırakma ihtimalinin çok daha yüksek olduğunu söylüyor. Yoksunluğun şiddeti de ilk ay içinde azalır.' },
  { id: '6h', hours: 42 * D, when: '6 hafta', title: 'Ruh halin hafifliyor', basis: 'birakis', sources: ['taylor'], relevant: ['ruh'],
    body: 'Araştırmalar, bırakanlarda kaygı, depresyon ve stresin içmeye devam edenlere göre azaldığını gösteriyor. Ölçümler bırakmadan en az 6 hafta sonra yapılmış.',
    note: '26 gözlemsel çalışmanın birleşik analizi. Ortalama bir etkidir, tedavinin yerini tutmaz.' },
  { id: '3a', hours: 91 * D, when: '3 ay', title: 'Öksürük azalıyor', basis: 'birakis', sources: ['nhs', 'cdc', 'bakanlik'], relevant: ['solunum'],
    body: 'Öksürük, hırıltı ve nefes darlığı azalıyor. Farkı en çok merdivende hissedersin.' },
  { id: '9a', hours: 274 * D, when: '9 ay', title: 'Akciğerin güçleniyor', basis: 'birakis', sources: ['nhs', 'cdc'], relevant: ['solunum'],
    body: 'Akciğer işlevindeki artış %10’a kadar çıkabiliyor.' },
  { id: '1y', hours: Y, when: '1 yıl', title: 'Kalp krizi riskin yarılanıyor', basis: 'birakis', sources: ['nhs', 'bakanlik', 'cdc'], relevant: ['kalp', 'diyabet'],
    body: 'Kalp krizi riskin, içmeye devam eden birinin yaklaşık yarısı kadar.',
    note: 'CDC aynı iyileşmeyi daha temkinli anlatıyor: 1-2 yılda risk hızla düşer, koroner kalp hastalığının ek riski 3-6 yılda yarılanır.' },
  { id: '5y', hours: 5 * Y, when: '5 yıl', title: 'İnme riskin azalıyor', basis: 'birakis', sources: ['cdc', 'bakanlik'], relevant: ['kalp', 'diyabet'],
    body: 'İnme riskin düşüyor. Ağız, boğaz ve gırtlak kanserinin ek riski 5-10 yıl içinde yarıya iniyor.' },
  { id: '10y', hours: 10 * Y, when: '10 yıl', title: 'Akciğer kanseri riskin yarılanıyor', basis: 'birakis', sources: ['nhs', 'cdc', 'bakanlik'], relevant: ['solunum'],
    body: 'Akciğer kanseri riskin, içmeye devam eden birinin yaklaşık yarısı. Mesane, yemek borusu ve böbrek kanseri riski de azalıyor.',
    note: 'CDC bu eşiği 10-15 yıl aralığı olarak veriyor.' },
  { id: '15y', hours: 15 * Y, when: '15 yıl', title: 'Kalbin neredeyse hiç içmemiş gibi', basis: 'birakis', sources: ['cdc', 'bakanlik'], relevant: ['kalp'],
    body: 'Koroner kalp hastalığı riskin, hiç içmemiş birininkine yaklaşıyor.' },
  { id: '20y', hours: 20 * Y, when: '20 yıl', title: 'Eski izler siliniyor', basis: 'birakis', sources: ['cdc', 'acs'],
    body: 'Ağız, boğaz, gırtlak ve pankreas kanseri riskin, hiç içmemiş birininkine yaklaşıyor.' },
];

export interface HealthStatus {
  m: HealthMilestone;
  done: boolean;
  /** Eşiğe ulaşılan ya da ulaşılacak an */
  at: Date;
  /** Bir önceki eşikten bu eşiğe ilerleme, 0-1 */
  ratio: number;
  forYou: boolean;
}

export function healthStatus(st: AppState, now: Date): HealthStatus[] {
  const p = st.profile!;
  const s = computeStats(st, now);
  const quit = ms(p.quitAt);
  const last = s.prep ? quit : now.getTime() - s.sinceLast * DAY;
  return HEALTH.map((m, i) => {
    const base = m.basis === 'son' ? last : quit;
    const at = base + m.hours * HOUR;
    const prevHours = i > 0 && HEALTH[i - 1].basis === m.basis ? HEALTH[i - 1].hours : i > 0 && m.basis === 'birakis' ? HEALTH[i - 1].hours : 0;
    const passed = (now.getTime() - base) / HOUR;
    const done = !s.prep && passed >= m.hours;
    const ratio = s.prep ? 0 : Math.min(1, Math.max(0, (passed - prevHours) / (m.hours - prevHours)));
    return { m, done, at: new Date(at), ratio: done ? 1 : ratio, forYou: !!m.relevant?.some((c) => p.conditions.includes(c)) };
  });
}

/** Ağacın göğündeki duman: ilk yılın her eşiği bir bulut kaldırır. */
export function smokeClouds(st: AppState, now: Date): { left: number; total: number } {
  const first = healthStatus(st, now).filter((h) => h.m.hours <= Y);
  return { left: first.filter((h) => !h.done).length, total: first.length };
}

/** Bırakıştan `hours` saat sonra gökte kalan duman. Kaydı olmayan (davetle görülen) ağaç için. */
export const smokeTotal = (hours: number) => HEALTH.filter((h) => h.hours <= Y && h.hours > hours).length;
