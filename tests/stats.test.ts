import { describe, expect, it } from 'vitest';
import { computeStats, lifeYearsGain, minutesPerCigarette, moneyBetween, projection, goalProgress } from '../src/engine/stats';
import { NOW, daysAgo, profile, state } from './helpers';

describe('içilmeyen dal ve para', () => {
  it('10 günde günde 20 dal, paketi 100 TL: 200 dal ve 1000 TL', () => {
    const s = computeStats(state(), NOW);
    expect(s.days).toBeCloseTo(10, 6);
    expect(s.avoided).toBe(200);
    expect(s.saved).toBeCloseTo(1000, 4);
    expect(s.perDay).toBeCloseTo(100, 6);
  });

  it('zam geldiğinde önceki günler eski fiyattan sayılır', () => {
    const p = profile({ prices: [{ from: daysAgo(10), price: 100 }, { from: daysAgo(4), price: 130 }] });
    const s = computeStats({ ...state(), profile: p }, NOW);
    expect(s.saved).toBeCloseTo(6 * 100 + 4 * 130, 4);
    expect(s.perDay).toBeCloseTo(130, 6);
  });

  it('fiyat sırası karışık girilse de sonuç değişmez', () => {
    const a = profile({ prices: [{ from: daysAgo(4), price: 130 }, { from: daysAgo(10), price: 100 }] });
    expect(moneyBetween(a, daysAgo(10), NOW)).toBeCloseTo(1120, 4);
  });

  it('ilk fiyat kaydından önceki dönem ilk fiyattan hesaplanır', () => {
    const a = profile({ prices: [{ from: daysAgo(3), price: 120 }] });
    expect(moneyBetween(a, daysAgo(10), NOW)).toBeCloseTo(1200, 4);
  });

  it('sarma tütünde haftalık harcama kullanılır', () => {
    const p = profile({ product: 'sarma', prices: [{ from: daysAgo(14), price: 350 }], quitAt: daysAgo(14) });
    const s = computeStats({ ...state(), profile: p }, NOW);
    expect(s.saved).toBeCloseTo(700, 4);
    expect(s.costPerCig).toBeCloseTo(2.5, 6);
  });

  it('kaçamak içilen dalı ve parasını düşer ama sayacı sıfırlamaz', () => {
    const s = computeStats(state({ slips: [{ id: 'a', at: daysAgo(1), count: 3 }] }), NOW);
    expect(s.avoided).toBe(197);
    expect(s.saved).toBeCloseTo(985, 4);
    expect(s.days).toBeCloseTo(10, 6);
    expect(s.sinceLast).toBeCloseTo(1, 6);
  });

  it('eksiye düşmez', () => {
    const s = computeStats(state({ slips: [{ id: 'a', at: daysAgo(0.1), count: 40 }] }, { quitAt: daysAgo(0.2) }), NOW);
    expect(s.avoided).toBe(0);
    expect(s.saved).toBe(0);
  });

  it('bırakış tarihi gelecekteyse hazırlık modundadır ve hiçbir şey birikmez', () => {
    const s = computeStats(state({}, { quitAt: daysAgo(-3) }), NOW);
    expect(s.prep).toBe(true);
    expect(s.avoided).toBe(0);
    expect(s.saved).toBe(0);
    expect(s.days).toBe(0);
    expect(s.untilQuitMs).toBeCloseTo(3 * 86400_000, -2);
  });

  it('bırakış öncesi kaçamaklar sayılmaz', () => {
    const s = computeStats(state({ slips: [{ id: 'a', at: daysAgo(20), count: 5 }] }), NOW);
    expect(s.avoided).toBe(200);
    expect(s.sinceLast).toBeCloseTo(10, 6);
  });
});

describe('zaman kazancı', () => {
  it('cinsiyete göre dal başına dakika (Jackson 2025)', () => {
    expect(minutesPerCigarette('erkek')).toBe(17);
    expect(minutesPerCigarette('kadin')).toBe(22);
    expect(minutesPerCigarette('belirtilmedi')).toBe(20);
  });

  it('bırakma yaşına göre kazanılan yıl (Jha 2013, Doll 2004)', () => {
    expect(lifeYearsGain(28)?.years).toBe(10);
    expect(lifeYearsGain(40)?.years).toBe(9);
    expect(lifeYearsGain(50)?.years).toBe(6);
    expect(lifeYearsGain(60)?.years).toBe(3);
    expect(lifeYearsGain(20)?.years).toBe(10);
    expect(lifeYearsGain(72)).toBeNull();
  });
});

describe('gelecek ve hedef', () => {
  it('projeksiyon bugünkü fiyatla ilerler', () => {
    expect(projection(profile(), 365)).toBeCloseTo(36500, 4);
  });

  it('hedefler sırayla dolar, alınan hedefin parası düşülür', () => {
    const st = state({ goals: [
      { id: 'g1', name: 'Kulaklık', amount: 400, createdAt: daysAgo(9), boughtAt: daysAgo(1) },
      { id: 'g2', name: 'Ayakkabı', amount: 1200, createdAt: daysAgo(9) },
      { id: 'g3', name: 'Tatil', amount: 5000, createdAt: daysAgo(9) },
    ] });
    const g = goalProgress(st, NOW);
    expect(g.available).toBeCloseTo(600, 4);
    expect(g.items.find((x) => x.goal.id === 'g2')!.ratio).toBeCloseTo(0.5, 4);
    expect(g.items.find((x) => x.goal.id === 'g2')!.daysLeft).toBe(6);
    expect(g.items.find((x) => x.goal.id === 'g3')!.ratio).toBe(0);
    expect(g.items.find((x) => x.goal.id === 'g3')!.daysLeft).toBe(56);
  });
});
