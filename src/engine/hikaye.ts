import type { AppState } from './types';
import { TRIGGERS } from './labels';
import { healthStatus } from './health';
import { computeStats } from './stats';
import { date, dateTime, num } from './format';
import { DAY, ms } from './time';

/** Sahnede dokunulan şey. `i`: o türden kaçıncısı. */
export type Hit =
  | { kind: 'birim'; i: number }
  | { kind: 'meyve' | 'lale' | 'budak' | 'yildiz' | 'duman'; i: number }
  | { kind: 'gunes' | 'ay' };

export interface Tale { title: string; text: string }

/** Hiç içilmeden biten günlerin başlangıç anları, eskiden yeniye */
export function clearDates(st: AppState, now: Date): Date[] {
  const quit = ms(st.profile!.quitAt);
  const whole = Math.floor((now.getTime() - quit) / DAY);
  const hit = new Set(st.slips.map((s) => Math.floor((ms(s.at) - quit) / DAY)));
  return Array.from({ length: Math.max(0, whole) }, (_, i) => i).filter((i) => !hit.has(i)).map((i) => new Date(quit + i * DAY));
}

const MOON = ['Yeni ay', 'Hilal', 'İlk dördün', 'Şişkin ay', 'Dolunay', 'Şişkin ay', 'Son dördün', 'Hilal'];
export const moonName = (phase: number) => MOON[Math.floor(((phase + 1 / 16) % 1) * 8)];

/** Dokunulan parçanın sende neye karşılık geldiği. Karşılığı yoksa null. */
export function tell(st: AppState, now: Date, hit: Hit, unit: { name: string; size: number }, moon = 0): Tale | null {
  const p = st.profile;
  if (!p) return null;
  const s = computeStats(st, now);
  switch (hit.kind) {
    case 'birim': {
      if (s.avoided <= 0) return null;
      const at = new Date(ms(p.quitAt) + (Math.min(s.avoided, (hit.i + 0.5) * unit.size) / s.avoided) * s.elapsedMs);
      return { title: `${hit.i + 1}. ${unit.name}`, text: `${date(at, false)} civarında içmediğin ${unit.size === 1 ? 'dal' : `${num(unit.size)} dal`}.` };
    }
    case 'meyve': {
      const c = st.cravings.filter((x) => x.outcome === 'gecti')[hit.i];
      if (!c) return null;
      const min = Math.max(1, Math.round(c.seconds / 60));
      return { title: `${hit.i + 1}. meyve`, text: `${dateTime(c.at)}. ${c.trigger ? `${TRIGGERS[c.trigger].label} zorladı, ` : ''}${min} dakikada geçti.` };
    }
    case 'lale': {
      const m = healthStatus(st, now).filter((h) => h.done)[hit.i];
      return m ? { title: m.m.title, text: `${m.m.when} eşiği. ${date(m.at)} günü geçtin.` } : null;
    }
    case 'duman': {
      const left = healthStatus(st, now).filter((h) => h.m.hours <= 365.25 * 24 && !h.done);
      // En üstteki duman en son dağılır
      const m = left[left.length - 1 - hit.i];
      return m ? { title: m.m.title, text: `Bu duman ${date(m.at)} günü dağılacak.` } : null;
    }
    case 'budak': {
      const x = st.slips.filter((k) => ms(k.at) >= ms(p.quitAt))[hit.i];
      return x ? { title: 'Budak', text: `${date(x.at, false)}, ${x.count} dal. Ağaç çevresinden büyümeye devam etti.` } : null;
    }
    case 'yildiz': {
      const d = clearDates(st, now)[hit.i];
      return d ? { title: `${hit.i + 1}. yıldız`, text: `${date(d)}. Hiç içmeden bitirdin.` } : null;
    }
    case 'ay': return { title: moonName(moon), text: 'Bu gece gökte nasılsa burada da öyle.' };
    case 'gunes': return { title: 'Güneş', text: s.prep ? 'Fidanın onu bekliyor.' : `Bıraktığından beri ${num(Math.floor(s.days))} kez doğdu.` };
  }
}
