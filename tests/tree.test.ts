import { describe, expect, it } from 'vitest';
import { foliage, generate, growthOf, openSlots, pickFruits, SPEC } from '../src/tree/generate';
import type { Species } from '../src/engine/persona';

const ALL = Object.keys(SPEC) as Species[];

describe('ağaç', () => {
  it('aynı tohum aynı ağacı, farklı tohum farklı ağacı verir', () => {
    const pts = (seed: number) => JSON.stringify(generate(seed, 'erik').branches[3].pts);
    expect(pts(1)).toBe(pts(1));
    expect(pts(1)).not.toBe(pts(2));
  });

  it('her türde ilk gün içilmeyen 20 dalın hepsine yer vardır', () => {
    for (const s of ALL) for (const seed of [1, 42, 999]) {
      expect(foliage(generate(seed, s), growthOf(1), 20).unit, `${s} ${seed}`).toBeLessThanOrEqual(2);
    }
  });

  it('gösterilen çiçek sayısı içilmeyen dalı aşmaz ve taç çıplak kalmaz', () => {
    for (const s of ALL) for (const d of [0, 0.1, 1, 7, 30, 365, 3650]) for (const cpd of [1, 5, 20, 60]) {
      const shape = generate(7, s);
      const avoided = Math.floor(d * cpd);
      const f = foliage(shape, growthOf(d), avoided);
      expect(f.count * f.unit).toBeLessThanOrEqual(avoided);
      const room = openSlots(shape, growthOf(d)).length;
      expect(f.count).toBeLessThanOrEqual(room);
      if (avoided > room) expect(f.count / room).toBeGreaterThan(0.45);
    }
  });

  it('büyüme hiç geriye gitmez', () => {
    let last = 0;
    for (let d = 0; d < 500; d += 0.5) { const g = growthOf(d); expect(g).toBeGreaterThanOrEqual(last); last = g; }
    expect(growthOf(365)).toBeCloseTo(1, 5);
  });

  it('yeni yaprak açınca meyveler yerinde kalır, sayı tutar', () => {
    const rnd = (i: number) => (Math.sin(i * 127.1) * 43758.5453) % 1;
    const spots = Array.from({ length: 200 }, (_, i) => ({ x: Math.abs(rnd(i)) * 300, y: Math.abs(rnd(i + 500)) * 300, r: Math.abs(rnd(i + 900)) }));
    let moved = 0;
    for (let n = 100; n < 200; n++) {
      const a = pickFruits(spots.slice(0, n), 12, 20);
      const b = pickFruits(spots.slice(0, n + 1), 12, 20);
      expect(b).toHaveLength(12);
      moved += a.filter((f) => !b.includes(f)).length;
    }
    expect(moved).toBeLessThan(20); // 100 yeni yaprakta, 1200 meyve yerinden
    expect(pickFruits(spots.slice(0, 5), 12, 20)).toHaveLength(5);
  });
});
