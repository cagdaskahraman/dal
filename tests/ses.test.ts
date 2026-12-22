import { describe, expect, it } from 'vitest';
import { BlowMeter } from '../src/audio/blow';
import { pluck } from '../src/audio/player';
import { rng } from '../src/engine/rng';

const r = rng(3);
const noise = (amp: number) => Float32Array.from({ length: 1024 }, () => (r() * 2 - 1) * amp * Math.sqrt(3));
const run = (m: BlowMeter, amp: number, sec: number) => { let v = 0; for (let t = 0; t < sec; t += 0.05) v = m.push(noise(amp), 0.05); return v; };

describe('üfleme ölçer', () => {
  it('sessiz odada sıfır, üflerken yüksek', () => {
    const m = new BlowMeter();
    expect(run(m, 0.004, 2)).toBe(0);
    expect(run(m, 0.25, 1)).toBeGreaterThan(0.7);
    expect(run(m, 0.004, 1)).toBe(0);
  });
  it('altı saniyelik nefes boyunca düşmez', () => {
    const m = new BlowMeter();
    run(m, 0.005, 1);
    expect(run(m, 0.15, 6)).toBeGreaterThan(0.5);
  });
  it('sürekli gürültülü ortamı üfleme sanmaz', () => {
    const m = new BlowMeter();
    run(m, 0.02, 20);
    expect(run(m, 0.03, 3)).toBe(0);
  });
  it('tek tıkırtı sayılmaz', () => {
    const m = new BlowMeter();
    run(m, 0.004, 1);
    expect(m.push(noise(0.4), 0.05)).toBe(0);
  });
});

describe('tel sesi', () => {
  // Özilinti tepesinden perde ölçümü: mikrotonal aralıklar duyulur olmalı
  const pitch = (x: Float32Array, rate: number, near: number) => {
    const from = 4000, n = 6000;
    const corr = (lag: number) => { let s = 0; for (let i = 0; i < n; i++) s += x[from + i] * x[from + i + lag]; return s; };
    let best = 0, bl = 0;
    for (let l = Math.floor(rate / near / 1.12); l <= rate / near * 1.12; l++) { const c = corr(l); if (c > best) { best = c; bl = l; } }
    const a = corr(bl - 1), b = corr(bl), c = corr(bl + 1);
    return rate / (bl + (0.5 * (a - c)) / (a - 2 * b + c));
  };
  it.each([98, 196, 220.7, 293.9, 392, 587])('%s Hz bir komadan az sapar', (f) => {
    const x = pluck(44100, f, 1.5);
    expect(Math.abs(Math.log2(pitch(x, 44100, f) / f) * 53)).toBeLessThan(0.35);
    expect(x.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.5)).toBe(true);
  });
  it('ses söner', () => {
    const x = pluck(44100, 220, 2);
    const e = (a: number) => x.slice(a, a + 2000).reduce((s, v) => s + v * v, 0);
    expect(e(80_000)).toBeLessThan(e(1000) * 0.05);
  });
});
