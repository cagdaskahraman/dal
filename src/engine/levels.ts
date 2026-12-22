import type { AppState } from './types';
import { computeStats } from './stats';
import { achievements } from './achievements';
import { QUESTS } from './quests';
import { DAY, ms } from './time';

export const LEVELS = [
  { name: 'Tohum', xp: 0 }, { name: 'Filiz', xp: 120 }, { name: 'Fidan', xp: 400 }, { name: 'Genç ağaç', xp: 900 },
  { name: 'Gövde', xp: 1800 }, { name: 'Ulu ağaç', xp: 3600 }, { name: 'Koru', xp: 7000 }, { name: 'Orman', xp: 14000 },
];

export const TILE_XP = 30;
const QUEST_XP = new Map(QUESTS.map((q) => [q.id, q.xp]));

/** Puan her zaman kayıtlardan yeniden hesaplanır, ayrıca saklanmaz. */
export function xpOf(st: AppState, now: Date): number {
  const s = computeStats(st, now);
  const past = st.attempts.reduce((n, a) => n + Math.max(0, (ms(a.endedAt) - ms(a.quitAt)) / DAY), 0);
  const days = Math.floor(s.days) + Math.floor(past);
  const kept = st.attempts.reduce((n, a) => n + (a.xp ?? 0), 0);
  const quests = Object.values(st.quests).flat().reduce((n, id) => n + (QUEST_XP.get(id) ?? 10), 0);
  const wins = st.cravings.filter((c) => c.outcome === 'gecti').length;
  const tiles = achievements(st, now).filter((a) => a.done).length;
  return kept + days * 10 + quests + wins * 25 + tiles * TILE_XP + st.checkins.length * 5 + st.prep.length * 10;
}

export function levelFor(xp: number) {
  let index = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.xp) index = i; });
  const next = LEVELS[index + 1] ?? null;
  const cur = LEVELS[index];
  return { index, name: cur.name, next, ratio: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1 };
}
