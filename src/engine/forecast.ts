import type { AppState, Trigger } from './types';
import { computeStats } from './stats';
import { DAY, ms } from './time';

export type Wind = 0 | 1 | 2 | 3;
export const WIND_NAMES = ['Sakin', 'Esinti', 'Rüzgârlı', 'Fırtına'] as const;

export interface Slot {
  id: string;
  name: string;
  /** Başlangıç ve bitiş saati. Gece dilimi 24'ü aşar. */
  from: number;
  to: number;
  wind: Wind;
  /** Dilim takvimde yarına düşüyor */
  tomorrow: boolean;
  /** Bu dilimde en olası tetikleyici */
  trigger: Trigger | null;
}

export interface Forecast {
  /** Şu anki dilimden başlayarak önümüzdeki 24 saat */
  slots: Slot[];
  /** Sıradaki en zor dilim. Hepsi sakinse null */
  next: Slot | null;
  current: Slot;
  /** Tahmine giren kriz kaydı sayısı */
  records: number;
}

const SLOTS: [string, string, number, number][] = [
  ['sabah', 'Sabah', 5, 10], ['ogle', 'Öğle', 10, 14], ['ikindi', 'İkindi', 14, 18], ['aksam', 'Akşam', 18, 23], ['gece', 'Gece', 23, 29],
];

/** Tetikleyicinin gün içindeki olağan yeri: sabah, öğle, ikindi, akşam, gece */
const USUAL: Record<Trigger, [number, number, number, number, number]> = {
  sabah: [1.3, 0, 0, 0, 0],
  kahve: [0.8, 0.4, 0.7, 0.3, 0],
  yemek: [0.4, 0.9, 0, 0.9, 0],
  stres: [0.2, 0.6, 0.8, 0.3, 0.1],
  mola: [0.1, 0.8, 0.8, 0.2, 0],
  araba: [0.7, 0.1, 0.4, 0.7, 0],
  telefon: [0.1, 0.4, 0.4, 0.4, 0.1],
  sikinti: [0, 0.1, 0.4, 0.9, 0.4],
  alkol: [0, 0, 0, 0.9, 0.5],
};

/** Yoksunluğun genel seyri: ilk 3 günde zirve, ilk ayda iniş, sonrası seyrek (NCI). */
const ease = (days: number) => (days < 3 ? 1.35 : days < 7 ? 1.1 : days < 28 ? 0.8 : days < 90 ? 0.5 : days < 365 ? 0.32 : 0.18);

const slotOf = (h: number) => SLOTS.findIndex(([, , a, b]) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b));

/**
 * Günün kriz tahmini. Tetikleyicilerin olağan saatleriyle başlar, kişinin kendi kayıtları biriktikçe onlara yaslanır.
 * Eski kayıtların ağırlığı iki haftada yarıya iner.
 */
export function forecast(st: AppState, now: Date): Forecast {
  const p = st.profile!;
  const s = computeStats(st, now);
  const score = SLOTS.map(() => 0.12);
  const by = SLOTS.map(() => new Map<Trigger, number>());
  const add = (i: number, t: Trigger | undefined, w: number) => {
    score[i] += w;
    if (t) by[i].set(t, (by[i].get(t) ?? 0) + w);
  };
  for (const t of p.triggers) USUAL[t].forEach((w, i) => { if (w) add(i, t, w); });
  const past = st.cravings.filter((c) => ms(c.at) <= now.getTime());
  // Kayıt çoğaldıkça genel kalıbın payı azalır
  const own = past.length / (past.length + 8);
  score.forEach((_, i) => { score[i] *= 1 - own * 0.75; });
  by.forEach((m) => m.forEach((v, k) => m.set(k, v * (1 - own * 0.75))));
  const weights = past.map((c) => Math.pow(0.5, (now.getTime() - ms(c.at)) / DAY / 14));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  past.forEach((c, i) => add(slotOf(new Date(c.at).getHours()), c.trigger, (weights[i] / sum) * own * 3.2 * (0.6 + c.intensity * 0.13)));

  const k = ease(s.days);
  const wind = (v: number): Wind => (v * k < 0.32 ? 0 : v * k < 0.85 ? 1 : v * k < 1.7 ? 2 : 3);
  const cur = slotOf(now.getHours());
  const day: Slot[] = SLOTS.map(([id, name, from, to], i) => ({
    id, name, from, to, wind: wind(score[i]), tomorrow: i < cur && now.getHours() >= 5,
    trigger: [...by[i]].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  }));
  const slots = [...day.slice(cur), ...day.slice(0, cur)];
  const next = slots.filter((x) => x.wind > 0).reduce<Slot | null>((m, x) => (!m || x.wind > m.wind ? x : m), null);
  return { slots, next, current: slots[0], records: past.length };
}

const WHEN: Record<string, string> = { sabah: 'sabah', ogle: 'öğle saatlerinde', ikindi: 'ikindi vakti', aksam: 'akşam', gece: 'gece' };

/** Hava durumu diliyle tek cümle */
export function forecastLine(f: Forecast): string {
  const n = f.next;
  if (!n) return 'Önündeki 24 saat sakin görünüyor.';
  const now = n.id === f.current.id;
  const w = n.wind === 3 ? 'fırtına' : n.wind === 2 ? 'sert rüzgâr' : 'hafif esinti';
  return now ? `Şu sıralar ${w} var. Geçici.` : `${n.tomorrow ? 'Yarın' : 'Bugün'} ${WHEN[n.id]} ${w} bekleniyor.`;
}
