import type { AppState } from './types';
import { computeStats, projection } from './stats';
import { healthStatus } from './health';
import { DAY } from './time';

export interface Stop { id: string; label: string; days: number }

export const STOPS: Stop[] = [
  { id: 'bugun', label: 'Bugün', days: 0 },
  { id: '1h', label: '1 hafta', days: 7 },
  { id: '1a', label: '1 ay', days: 30 },
  { id: '3a', label: '3 ay', days: 91 },
  { id: '6a', label: '6 ay', days: 183 },
  { id: '1y', label: '1 yıl', days: 365 },
  { id: '2y', label: '2 yıl', days: 731 },
  { id: '5y', label: '5 yıl', days: 1826 },
  { id: '10y', label: '10 yıl', days: 3653 },
];

export interface Vision {
  at: Date;
  age: number;
  avoided: number;
  saved: number;
  /** Bugünle o gün arasında geçilecek sağlık eşiği sayısı */
  gained: number;
  /** O güne kadar geçilen son eşik */
  last: string | null;
  /** Öbür yol: bugünden o güne kadar içmeye devam edilse */
  other: { smoked: number; spent: number };
}

/** Bugünkü tempo sürerse o gün. Fiyat bugünkü fiyattır, zam hesaba katılmaz. */
export function vision(st: AppState, now: Date, days: number): Vision {
  const p = st.profile!;
  const at = new Date(now.getTime() + days * DAY);
  const s = computeStats(st, at);
  const here = healthStatus(st, now).filter((h) => h.done).length;
  const then = healthStatus(st, at).filter((h) => h.done);
  return {
    at,
    age: at.getFullYear() - p.birthYear,
    avoided: s.avoided,
    saved: s.saved,
    gained: then.length - here,
    last: then.at(-1)?.m.title ?? null,
    other: { smoked: Math.round(days * p.cpd), spent: projection(p, days, now) },
  };
}


/** "1 yıl sonra", "2 yıl 4 ay sonra". Durakların yanında durağın kendi adı yazar. */
export function ahead(days: number): string {
  if (days < 0.5) return 'Bugün';
  const stop = STOPS.find((s) => s.days && Math.abs(s.days - days) < Math.max(0.5, s.days * 0.01));
  if (stop) return `${stop.label} sonra`;
  if (days < 60) return `${Math.round(days)} gün sonra`;
  const months = Math.round(days / 30.4375);
  const y = Math.floor(months / 12), m = months % 12;
  return `${[y && `${y} yıl`, m && `${m} ay`].filter(Boolean).join(' ')} sonra`;
}
