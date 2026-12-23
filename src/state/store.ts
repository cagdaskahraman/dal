import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AppState } from '../engine/types';
import { emptyState } from '../engine/defaults';
import { cleanOps } from '../engine/ebru';

const KEY = 'dal.v1';
let storageOk = true;

/** Eksik ya da bozuk alanları boş durumla tamamlar. Uygun değilse null döner. */
export function normalize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<AppState>;
  if (r.version !== 1) return null;
  const base = emptyState();
  const arr = <T,>(v: T[] | undefined, d: T[]) => (Array.isArray(v) ? v : d);
  const p = r.profile;
  const profile =
    p && typeof p === 'object' && !Number.isNaN(Date.parse(p.quitAt)) && Array.isArray(p.prices) && p.prices.length > 0 && p.cpd > 0
      ? {
          ...p,
          motives: arr(p.motives, []), triggers: arr(p.triggers, []), conditions: arr(p.conditions, []),
        }
      : null;
  return {
    ...base,
    ...r,
    version: 1,
    profile,
    letter: typeof r.letter === 'string' ? r.letter : '',
    slips: arr(r.slips, base.slips), cravings: arr(r.cravings, base.cravings), tiles: arr(r.tiles, base.tiles).map((t) => (t?.ebru ? { ...t, ebru: cleanOps(t.ebru) } : t)),
    checkins: arr(r.checkins, base.checkins), goals: arr(r.goals, base.goals), attempts: arr(r.attempts, base.attempts),
    seen: arr(r.seen, base.seen), prep: arr(r.prep, base.prep),
    letters: arr(r.letters, base.letters).filter((l) => !!l && typeof l.id === 'string' && typeof l.text === 'string'),
    news: typeof r.news === 'number' ? r.news : 0,
    quests: r.quests && typeof r.quests === 'object' ? r.quests : {},
  };
}

function load(): AppState {
  try {
    const s = localStorage.getItem(KEY);
    return (s && normalize(JSON.parse(s))) || emptyState();
  } catch {
    storageOk = false;
    return emptyState();
  }
}

let state = load();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(state);
  save();
  emit();
}

export const getState = () => state;
export const isStorageOk = () => storageOk;

if (typeof window !== 'undefined') {
  // Başka sekmede yapılan değişiklik burada da görünsün, eski veri üstüne yazılmasın.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load();
    emit();
  });
}

export function useApp(): AppState {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
}

/** Verilen aralıkla güncellenen şimdiki zaman. Sekme öne gelince hemen tazelenir. */
/** `dep` değişince saat hemen yenilenir: az önce kaydedilen olay, bayat saat yüzünden "gelecekte" kalmaz. */
export function useNow(every = 1000, dep?: unknown): Date {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const tick = () => set(new Date());
    tick();
    const id = setInterval(tick, every);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [every, dep]);
  return now;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
