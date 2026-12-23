import { rng } from '../engine/rng';
import type { Species } from '../engine/persona';

export type LeafKind = 'cicek' | 'yaprak';
export interface SpeciesSpec {
  unit: LeafKind;
  /** Dalın gövdeden çıkış açısı, radyan */
  angle: number;
  /** + yukarı döner, - sarkar */
  lift: number;
  curl: number;
  primary: number;
  len: (u: number) => number;
  start: number;
  trunk: number;
  bend: number;
  secondary: number;
}

const round = (u: number) => 0.34 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.05));

export const SPEC: Record<Species, SpeciesSpec> = {
  servi: { unit: 'yaprak', angle: 0.5, lift: 0.34, curl: 0.05, primary: 34, len: (u) => 0.05 + 0.2 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.8), start: 0.1, trunk: 0.98, bend: 0.02, secondary: 3 },
  nar: { unit: 'cicek', angle: 0.98, lift: 0.1, curl: 0.2, primary: 13, len: (u) => round(u) * 0.82, start: 0.32, trunk: 0.8, bend: 0.12, secondary: 5 },
  zeytin: { unit: 'yaprak', angle: 0.9, lift: 0.08, curl: 0.26, primary: 14, len: (u) => round(u) * 0.8, start: 0.36, trunk: 0.76, bend: 0.2, secondary: 5 },
  cinar: { unit: 'yaprak', angle: 1.12, lift: 0.1, curl: 0.12, primary: 14, len: (u) => 0.3 + 0.32 * Math.sin(Math.PI * (0.25 + u * 0.7)), start: 0.36, trunk: 0.74, bend: 0.05, secondary: 5 },
  erik: { unit: 'cicek', angle: 0.84, lift: 0.14, curl: 0.24, primary: 13, len: (u) => 0.32 + 0.28 * (1 - Math.abs(u - 0.55)), start: 0.26, trunk: 0.78, bend: 0.16, secondary: 5 },
  sogut: { unit: 'yaprak', angle: 0.8, lift: -0.3, curl: 0.06, primary: 17, len: (u) => 0.26 + 0.2 * u, start: 0.5, trunk: 0.86, bend: 0.08, secondary: 4 },
  badem: { unit: 'cicek', angle: 0.7, lift: 0.2, curl: 0.18, primary: 14, len: (u) => 0.36 + 0.24 * Math.sin(Math.PI * u), start: 0.24, trunk: 0.74, bend: 0.1, secondary: 5 },
};

export interface Branch {
  pts: [number, number][];
  w: number;
  /** Doğum anı, 0-1 büyüme ölçeğinde */
  t: number;
  depth: number;
  /** Çıktığı dal (-1: gövde) ve o dal üstündeki yeri, 0-1. Üst dal eğilince alt dal da taşınır. */
  parent: number;
  u: number;
}

export interface Slot {
  x: number;
  y: number;
  a: number;
  t: number;
  k: number;
  branch: number;
  /** Dal boyunca yeri, 0-1 */
  u: number;
}

export interface TreeShape {
  branches: Branch[];
  slots: Slot[];
  /** Yarı genişlik ve boy: sahneye sığdırmak için */
  half: number;
  top: number;
}

const cache = new Map<string, TreeShape>();

/** Aynı tohum her zaman aynı ağacı verir. Birim: gövde boyu ~1, y yukarı. */
export function generate(seed: number, species: Species): TreeShape {
  const key = `${species}:${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = SPEC[species];
  const r = rng(seed ^ 0x51ab);
  const branches: Branch[] = [];
  const slots: Slot[] = [];
  const j = (n: number) => (r() - 0.5) * 2 * n;

  const walk = (x: number, y: number, a: number, len: number, curl: number, lift: number, steps: number) => {
    const pts: [number, number][] = [[x, y]];
    let ang = a;
    let bend = j(curl) * 0.6 + (r() < 0.5 ? -1 : 1) * curl * 0.55;
    for (let i = 0; i < steps; i++) {
      if (i === Math.floor(steps / 2)) bend = -bend * 1.25;
      ang += bend;
      // Dikeye (ya da sarkan türde aşağıya) doğru yumuşak dönüş
      ang += lift >= 0 ? (0 - ang) * lift * 0.5 : (Math.sign(ang || 1) * Math.PI * 0.93 - ang) * -lift * 0.55;
      x += Math.sin(ang) * (len / steps);
      y += Math.cos(ang) * (len / steps);
      pts.push([x, y]);
    }
    return { pts, ang };
  };

  const at = (pts: [number, number][], u: number): [number, number, number] => {
    const f = u * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const q = f - i;
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, Math.atan2(x1 - x0, y1 - y0)];
  };

  const addSlots = (bi: number, n: number, from: number, spread: number) => {
    const b = branches[bi];
    for (let i = 0; i < n; i++) {
      const u = from + (1 - from) * ((i + 0.6) / n);
      const [x, y, a] = at(b.pts, Math.min(1, u));
      const side = i % 2 ? 1 : -1;
      slots.push({ x, y, a: a + side * (0.7 + r() * 0.5), t: b.t + 0.02 + u * 0.07 + r() * spread, k: r(), branch: bi, u: Math.min(1, u) });
    }
  };

  const trunk = walk(0, 0, j(0.05), S.trunk, S.bend, 0.25, 10);
  branches.push({ pts: trunk.pts, w: 0.056, t: 0, depth: 0, parent: -1, u: 0 });
  addSlots(0, 9, 0.4, 0.02);
  for (const sl of slots) sl.t = 0.005 + (1 - (sl.y / trunk.pts[10][1])) * 0.09;

  for (let i = 0; i < S.primary; i++) {
    const u = S.start + (1 - S.start) * ((i + 0.5) / S.primary);
    const side = i % 2 ? 1 : -1;
    const from = Math.min(0.99, Math.max(0.1, u + j(species === 'servi' ? 0.012 : 0.045)));
    const [x, y, a] = at(trunk.pts, from);
    // Üst dallar önce belirir: fidanın ucu her zaman canlı durur
    const order = (1 - u) * 0.5 + r() * 0.16;
    const t1 = 0.02 + order * 0.74;
    const L = S.len(u) * (0.72 + r() * 0.5);
    const p1 = walk(x, y, a + side * S.angle * (0.7 + r() * 0.55) * (1 - 0.35 * Math.max(0, u - 0.6)), L, S.curl, S.lift, 8);
    const b1 = branches.length;
    branches.push({ pts: p1.pts, w: 0.027 * (0.6 + 0.6 * (1 - u)) * (species === 'servi' ? 0.6 : 1), t: t1, depth: 1, parent: 0, u: from });
    addSlots(b1, species === 'servi' ? 7 : 6, 0.25, 0.1);

    for (let k = 0; k < S.secondary; k++) {
      const v = 0.28 + 0.68 * ((k + 0.5) / S.secondary);
      const s2 = k % 2 ? 1 : -1;
      const [x2, y2, a2] = at(p1.pts, v);
      const t2 = Math.min(0.86, t1 + 0.1 + r() * 0.34);
      const L2 = L * (0.5 - 0.22 * v) * (0.8 + r() * 0.5);
      const p2 = walk(x2, y2, a2 + s2 * S.angle * 0.85, L2, S.curl * 0.9, S.lift, 6);
      const b2 = branches.length;
      branches.push({ pts: p2.pts, w: 0.011, t: t2, depth: 2, parent: b1, u: v });
      addSlots(b2, species === 'servi' ? 4 : 5, 0.2, 0.12);
      if (species !== 'servi' && L2 > 0.1) {
        for (let m = 0; m < 2; m++) {
          const [x3, y3, a3] = at(p2.pts, 0.45 + m * 0.3);
          const p3 = walk(x3, y3, a3 + (m ? 1 : -1) * S.angle * 0.8, L2 * 0.42, S.curl * 0.8, S.lift, 5);
          const b3 = branches.length;
          branches.push({ pts: p3.pts, w: 0.006, t: Math.min(0.92, t2 + 0.06 + r() * 0.2), depth: 3, parent: b2, u: 0.45 + m * 0.3 });
          addSlots(b3, 3, 0.35, 0.08);
        }
      }
    }
  }
  slots.sort((a, b) => a.t - b.t);
  let half = 0.2, top = 0.5;
  for (const b of branches) for (const [x, y] of b.pts) {
    half = Math.max(half, Math.abs(x));
    top = Math.max(top, y);
  }
  const out = { branches, slots, half, top };
  cache.set(key, out);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return out;
}

/** Gün sayısından 0-1 büyüme: ilk günler hızlı, bir yılda tam boy. */
export const growthOf = (days: number) => Math.min(1, 0.11 + 0.89 * (Math.log1p(days) / Math.log1p(365)));

const UNITS = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500];

/** Bir dalın görünen oranı, 0-1 */
export const shown = (b: Branch, growth: number) => Math.min(1, Math.max(0, (growth * 1.08 - b.t) / (b.depth === 0 ? 0.03 : 0.16)));

/** O büyümede dolabilecek yerler. Sıra sabittir: yeni çiçek eklenince eskiler yerinde kalır, taç eşit dolar. */
export function openSlots(shape: TreeShape, growth: number): Slot[] {
  const vis = growth * 1.08;
  return shape.slots.filter((s) => s.t <= vis && shown(shape.branches[s.branch], growth) >= 0.3).sort((a, b) => a.k - b.k);
}

/**
 * Meyvelerin yeri. Her yerin kendi sabit sırası (`r`) var: yeni yaprak açınca meyveler yer değiştirmez.
 * Önce birbirine değmeyenler seçilir, yer kalmazsa sıradakilerle tamamlanır.
 */
export function pickFruits<T extends { x: number; y: number; r: number }>(spots: T[], n: number, gap: number): T[] {
  const order = [...spots].sort((a, b) => a.r - b.r);
  const out: T[] = [];
  for (const s of order) {
    if (out.length >= n) return out;
    if (out.every((o) => Math.hypot(o.x - s.x, o.y - s.y) >= gap)) out.push(s);
  }
  for (const s of order) {
    if (out.length >= n) break;
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

/** Ağaçta kaç çiçek/yaprak görünecek ve her biri kaç dala karşılık geliyor. */
export function foliage(shape: TreeShape, growth: number, avoided: number): { unit: number; count: number } {
  const room = Math.max(1, openSlots(shape, growth).length);
  const unit = UNITS.find((u) => avoided / u <= room) ?? Math.ceil(avoided / room);
  return { unit, count: Math.min(room, Math.floor(avoided / unit)) };
}
