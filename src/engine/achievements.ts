import type { AppState } from './types';
import { computeStats, goalProgress } from './stats';
import { healthStatus } from './health';
import { TRIGGERS } from './labels';
import { questsFor } from './quests';

export type Family = 'saglik' | 'dal' | 'para' | 'kriz' | 'ozel';

export interface Achievement {
  id: string;
  family: Family;
  title: string;
  how: string;
  done: boolean;
  /** 0-1 */
  ratio: number;
}

const FAMILY_ORDER: Family[] = ['saglik', 'dal', 'para', 'kriz', 'ozel'];
export const FAMILY_NAMES: Record<Family, string> = {
  saglik: 'Beden', dal: 'İçmediğin dallar', para: 'Paketten kalan', kriz: 'Atlatılan krizler', ozel: 'Sana özel',
};

const CIGS: [number, string][] = [
  [20, 'İlk paket'], [100, 'Yüz dal'], [500, 'Beş yüz dal'], [1000, 'Bin dal'], [2500, 'İki bin beş yüz'], [5000, 'Beş bin dal'], [10000, 'On bin dal'], [20000, 'Yirmi bin dal'],
];
/** Para eşikleri lira değil paket: enflasyon ve para birimi değişse de anlamı aynı kalır. */
const PACKS: [number, string][] = [
  [5, 'Beş günlük'], [15, 'On beş günlük'], [30, 'Bir aylık'], [90, 'Üç aylık'], [180, 'Altı aylık'], [365, 'Bir yıllık'], [730, 'İki yıllık'], [1825, 'Beş yıllık'],
];
const WINS: [number, string][] = [[1, 'İlk kriz'], [3, 'Üç kriz'], [5, 'Beş kriz'], [10, 'On kriz'], [25, 'Yirmi beş kriz'], [50, 'Elli kriz'], [100, 'Yüz kriz'], [200, 'İki yüz kriz']];

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Tüm görevlerin tamamlandığı günler */
function fullQuestDays(st: AppState): number {
  return Object.values(st.quests).filter((l) => l.length >= 3).length;
}

export function achievements(st: AppState, now: Date): Achievement[] {
  const p = st.profile!;
  const s = computeStats(st, now);
  const wins = st.cravings.filter((c) => c.outcome === 'gecti');
  const out: Achievement[] = [];
  const add = (id: string, family: Family, title: string, how: string, have: number, need: number) =>
    out.push({ id, family, title, how, done: have >= need, ratio: clamp(have / need) });

  for (const h of healthStatus(st, now)) {
    out.push({ id: `saglik-${h.m.id}`, family: 'saglik', title: h.m.title, how: `${h.m.when} dumansız kal.`, done: h.done, ratio: h.ratio });
  }
  for (const [n, t] of CIGS) add(`dal-${n}`, 'dal', t, `${n.toLocaleString('tr-TR')} dalı içmeden geç.`, s.avoided, n);
  const pack = Math.max(0.0001, s.perDay);
  for (const [n, t] of PACKS) add(`para-${n}`, 'para', t, `${n} günlük sigara paranı biriktir.`, s.saved / pack, n);
  for (const [n, t] of WINS) add(`kriz-${n}`, 'kriz', t, n === 1 ? 'Kriz ekranında bir isteği atlat.' : `${n} isteği atlat.`, wins.length, n);

  if (p.bestPastDays > 0) add('rekor', 'ozel', 'Kendi rekorun', `Önceki en uzun denemeni, ${p.bestPastDays} günü geç.`, s.days, p.bestPastDays + 0.0001);
  for (const t of p.triggers) {
    const n = wins.filter((c) => c.trigger === t).length;
    add(`tetik-${t}`, 'ozel', TRIGGERS[t].label, `Bu yüzden gelen üç isteği atlat.`, n, 3);
  }
  add('cini-3', 'ozel', 'Çini ustası', 'Üç çini çiz.', st.tiles.length, 3);
  add('gorev-3', 'ozel', 'Tam gün', 'Üç ayrı günde bütün görevlerini bitir.', fullQuestDays(st), 3);
  add('yoklama-7', 'ozel', 'Kendine yakın', 'Yedi gün nasıl hissettiğini işaretle.', st.checkins.length, 7);
  if (st.goals.length) {
    const g = goalProgress(st, now);
    const best = st.goals.some((x) => x.boughtAt) ? 1 : Math.max(0, ...g.items.map((i) => i.ratio));
    add('hedef', 'ozel', 'Hedefin doldu', 'Bir birikim hedefini tamamla.', best, 1);
  }
  // Bir kez kazanılan karo kaçamakla geri alınmaz
  for (const a of out) if (!a.done && st.seen.includes(a.id)) Object.assign(a, { done: true, ratio: 1 });
  return out.sort((a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family));
}

export function newlyDone(st: AppState, now: Date): Achievement[] {
  return achievements(st, now).filter((a) => a.done && !st.seen.includes(a.id));
}

export function questsLeft(st: AppState, now: Date, day: string): number {
  const done = st.quests[day] ?? [];
  return questsFor(st, now).filter((q) => !done.includes(q.id)).length;
}
