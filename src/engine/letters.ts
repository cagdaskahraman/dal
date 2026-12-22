import type { AppState, Letter } from './types';
import type { Species } from './persona';
import { persona } from './persona';
import { computeStats } from './stats';
import { DAY, ms } from './time';

export const LETTER_MAX = 400;
export const NAME_MAX = 30;

/** Davet bağlantısının içindekiler: karşı taraf mektubu yazarken bu ağacı görür. */
export interface Invite {
  name: string;
  seed: number;
  species: Species;
  days: number;
  avoided: number;
}

export interface Post {
  id: string;
  from: string;
  text: string;
  /** Zor bir anda açılsın diye mühürlü */
  sealed: boolean;
}

const SPECIES: Species[] = ['servi', 'nar', 'zeytin', 'cinar', 'erik', 'sogut', 'badem'];

const toB64 = (v: unknown) => {
  let s = '';
  for (const b of new TextEncoder().encode(JSON.stringify(v))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64 = (s: string): unknown => {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
};

/** Bağlantıyla gelen metin güvenilmezdir: görünmez karakterler atılır, boyu kısaltılır. */
const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? [...v.replace(/\r\n?/g, '\n').replace(/[^\P{C}\n\u200d]/gu, '').replace(/\n{3,}/g, '\n\n').trim()].slice(0, max).join('').trim() : '';
const int = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export function inviteFor(st: AppState, now: Date): Invite {
  const p = st.profile!;
  const s = computeStats(st, now);
  return { name: clean(p.name, NAME_MAX), seed: p.seed, species: persona(p).species, days: Math.floor(s.days), avoided: s.avoided };
}

export const encodeInvite = (i: Invite) => toB64([1, i.name, i.seed, SPECIES.indexOf(i.species), i.days, i.avoided]);

export function decodeInvite(code: string): Invite | null {
  const v = fromB64(code);
  if (!Array.isArray(v) || v[0] !== 1) return null;
  const species = SPECIES[v[3]];
  if (!species || typeof v[2] !== 'number' || !Number.isFinite(v[2])) return null;
  return { name: clean(v[1], NAME_MAX), seed: int(v[2], 2 ** 32 - 1), species, days: int(v[4], 40_000), avoided: int(v[5], 4_000_000) };
}

export const encodePost = (p: Post) => toB64([1, p.id, p.from, p.text, p.sealed ? 1 : 0]);

export function decodePost(code: string): Post | null {
  const v = fromB64(code);
  if (!Array.isArray(v) || v[0] !== 1) return null;
  const id = typeof v[1] === 'string' && /^[a-z0-9]{4,40}$/.test(v[1]) ? v[1] : '';
  const text = clean(v[3], LETTER_MAX);
  if (!id || !text) return null;
  return { id, from: clean(v[2], NAME_MAX) || 'Bir dostun', text, sealed: v[4] === 1 };
}

/** Yapıştırılan metnin içinden mektubu bulur: bağlantının çevresinde başka yazı olabilir. */
export function findPost(text: string): Post | null {
  const m = text.match(/#mektup=([A-Za-z0-9_-]+)/) ?? text.trim().match(/^([A-Za-z0-9_-]{12,})$/);
  return m ? decodePost(m[1]) : null;
}

export type LetterState = 'yolda' | 'muhurlu' | 'yeni' | 'okundu';

export function letterState(l: Letter, now: Date): LetterState {
  if (l.openedAt) return 'okundu';
  if (l.openAt && ms(l.openAt) > now.getTime()) return 'yolda';
  return l.sealed ? 'muhurlu' : 'yeni';
}

/** Ağaca konan kuşlar: gelmiş her mektup bir kuş. Yoldakiler görünmez. */
export function birds(st: AppState, now: Date): Letter[] {
  const order = { yeni: 0, muhurlu: 1, okundu: 2, yolda: 3 };
  return st.letters.filter((l) => letterState(l, now) !== 'yolda')
    .sort((a, b) => order[letterState(a, now)] - order[letterState(b, now)] || ms(b.at) - ms(a.at));
}

/** Kendine yazılan mektubun geleceği günler: yalnız henüz gelmemiş olanlar */
export function capsuleDates(st: AppState, now: Date): { label: string; at: Date }[] {
  const quit = ms(st.profile!.quitAt);
  const list: [string, number][] = [['1. haftada', 7], ['1. ayda', 30], ['100. günde', 100], ['6. ayda', 182], ['1. yılda', 365], ['2. yılda', 730], ['5. yılda', 1826], ['10. yılda', 3652]];
  return list.map(([label, d]) => ({ label, at: new Date(quit + d * DAY) })).filter((x) => x.at.getTime() > now.getTime() + DAY / 2).slice(0, 4);
}
