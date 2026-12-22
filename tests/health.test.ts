import { describe, expect, it } from 'vitest';
import { HEALTH, healthStatus, smokeClouds } from '../src/engine/health';
import { SOURCES } from '../src/engine/sources';
import { NOW, daysAgo, state } from './helpers';

const at = (st: ReturnType<typeof state>, id: string) => healthStatus(st, NOW).find((h) => h.m.id === id)!;

describe('sağlık eşikleri', () => {
  it('süreye göre sıralıdır ve her birinin kaynağı vardır', () => {
    for (let i = 1; i < HEALTH.length; i++) expect(HEALTH[i].hours).toBeGreaterThan(HEALTH[i - 1].hours);
    for (const m of HEALTH) {
      expect(m.sources.length).toBeGreaterThan(0);
      for (const s of m.sources) expect(SOURCES[s]?.url).toMatch(/^https:\/\//);
    }
  });

  it('10. günde ilk hafta geçilmiş, 14. gün sıradadır', () => {
    expect(at(state(), '7g').done).toBe(true);
    const next = healthStatus(state(), NOW).find((h) => !h.done)!;
    expect(next.m.id).toBe('14g');
    expect(next.ratio).toBeCloseTo(3 / 7, 3);
  });

  it('kaçamak yalnız kısa süreli eşikleri geri sarar', () => {
    const st = state({ slips: [{ id: 'a', at: daysAgo(1.5), count: 1 }] }, { quitAt: daysAgo(400) });
    expect(at(st, '24s').done).toBe(true);
    expect(at(st, '48s').done).toBe(false);
    expect(at(st, '28g').done).toBe(true);
    expect(at(st, '1y').done).toBe(true);
  });

  it('hazırlık modunda hiçbir eşik geçilmez', () => {
    expect(healthStatus(state({}, { quitAt: daysAgo(-2) }), NOW).some((h) => h.done)).toBe(false);
  });

  it('duman, ilk yılın eşikleri geçildikçe dağılır', () => {
    const none = smokeClouds(state({}, { quitAt: daysAgo(-2) }), NOW);
    const some = smokeClouds(state(), NOW);
    const clear = smokeClouds(state({}, { quitAt: daysAgo(366) }), NOW);
    expect(some.left).toBeLessThan(none.left);
    expect(none.left).toBe(none.total);
    expect(clear.left).toBe(0);
  });
});
