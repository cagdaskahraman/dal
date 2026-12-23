import type { Op } from '../engine/ebru';
import type { AppState, Craving, Goal, Letter, Mood, Profile, Slip, Stroke, Tile, Trigger } from '../engine/types';
import { computeStats } from '../engine/stats';
import { achievements } from '../engine/achievements';
import { TILE_XP } from '../engine/levels';
import { dayKey } from '../engine/time';

type Act = (s: AppState) => AppState;

export const toggleQuest = (id: string, now: Date): Act => (s) => {
  const k = dayKey(now);
  const cur = s.quests[k] ?? [];
  return { ...s, quests: { ...s.quests, [k]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
};

export const togglePrep = (id: string): Act => (s) => ({ ...s, prep: s.prep.includes(id) ? s.prep.filter((x) => x !== id) : [...s.prep, id] });

export const setCheckin = (mood: Mood, craving: number, now: Date): Act => (s) => {
  const day = dayKey(now);
  return { ...s, checkins: [...s.checkins.filter((c) => c.day !== day), { day, mood, craving }] };
};

export const addSlip = (id: string, count: number, at: Date, trigger?: Trigger): Act => (s) => {
  const slip: Slip = { id, at: at.toISOString(), count, trigger };
  return { ...s, slips: [...s.slips, slip] };
};

export const removeSlip = (id: string): Act => (s) => ({ ...s, slips: s.slips.filter((x) => x.id !== id) });

/** Yeni başlangıç: eski deneme halka olarak saklanır, kriz ve çiniler kalır. */
export const restart = (at: Date, now: Date): Act => (s) => {
  const p = s.profile!;
  const st = computeStats(s, now);
  const ran = !st.prep && st.days >= 0.01;
  const next: AppState = {
    ...s,
    profile: { ...p, quitAt: at.toISOString(), bestPastDays: Math.max(p.bestPastDays, Math.floor(st.days)) },
    slips: [],
    goals: s.goals.filter((g) => !g.boughtAt),
    seen: [],
  };
  // Geri alınan karolar yeniden kazanılınca yine kutlansın, ama puanları kaybolmasın
  const still = achievements(next, now).filter((a) => a.done).map((a) => a.id);
  const had = achievements(s, now).filter((a) => a.done).length;
  const xp = Math.max(0, had - still.length) * TILE_XP;
  return {
    ...next,
    seen: still,
    attempts: ran ? [...s.attempts, { quitAt: p.quitAt, endedAt: now.toISOString(), avoided: st.avoided, xp }] : s.attempts,
  };
};

export const endCraving = (c: Craving, art?: { strokes: Stroke[]; ground: number; ebru?: Op[] }): Act => (s) => {
  if (!(art?.strokes.length || art?.ebru?.length) || c.outcome !== 'gecti') return { ...s, cravings: [...s.cravings, c] };
  const tileId = `t-${c.id}`;
  return { ...s, cravings: [...s.cravings, { ...c, tileId }], tiles: [...s.tiles, { id: tileId, at: c.at, ...art }] };
};

/** Atölyede yapılan karo: krize bağlı değildir */
export const addTile = (t: Tile): Act => (s) => ({ ...s, tiles: [...s.tiles, t] });
export const removeTile = (id: string): Act => (s) => ({ ...s, tiles: s.tiles.filter((t) => t.id !== id) });

export const addPrice = (price: number, from: Date): Act => (s) => {
  const p = s.profile!;
  const k = dayKey(from);
  const prices = [...p.prices.filter((e) => dayKey(new Date(e.from)) !== k), { from: from.toISOString(), price }];
  prices.sort((a, b) => Date.parse(a.from) - Date.parse(b.from));
  return { ...s, profile: { ...p, prices } };
};

export const removePrice = (from: string): Act => (s) => {
  const p = s.profile!;
  if (p.prices.length < 2) return s;
  return { ...s, profile: { ...p, prices: p.prices.filter((e) => e.from !== from) } };
};

export const addGoal = (g: Goal): Act => (s) => ({ ...s, goals: [...s.goals, g] });
export const removeGoal = (id: string): Act => (s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) });
export const buyGoal = (id: string, now: Date): Act => (s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, boughtAt: now.toISOString() } : g)) });

/** Aynı mektup iki kez eklenmez: bağlantıya yeniden basmak kuşu çoğaltmasın. */
export const addLetter = (l: Letter): Act => (s) => (s.letters.some((x) => x.id === l.id) ? s : { ...s, letters: [...s.letters, l] });
export const openLetter = (id: string, now: Date): Act => (s) => ({ ...s, letters: s.letters.map((l) => (l.id === id && !l.openedAt ? { ...l, openedAt: now.toISOString() } : l)) });
export const removeLetter = (id: string): Act => (s) => ({ ...s, letters: s.letters.filter((l) => l.id !== id) });

export const markSeen = (ids: string[]): Act => (s) => ({ ...s, seen: [...new Set([...s.seen, ...ids])] });

/** Bırakış tarihi düzeltildiyse karolar yeni tarihe göre baştan hesaplanır: yanlış tarih yanlış karo bırakmasın. */
export const saveProfile = (p: Profile, now: Date): Act => (s) => {
  const next = { ...s, profile: p };
  if (!s.profile || s.profile.quitAt === p.quitAt) return next;
  return { ...next, seen: achievements({ ...next, seen: [] }, now).filter((a) => a.done).map((a) => a.id) };
};
