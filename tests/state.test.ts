import { describe, expect, it } from 'vitest';
import { achievements, newlyDone } from '../src/engine/achievements';
import { xpOf } from '../src/engine/levels';
import { computeStats } from '../src/engine/stats';
import { addPrice, addSlip, endCraving, markSeen, removePrice, restart, saveProfile, setCheckin, toggleQuest } from '../src/state/actions';
import { normalize } from '../src/state/store';
import { fold, milestonesIcs } from '../src/state/ics';
import { NOW, daysAgo, state } from './helpers';
import type { AppState } from '../src/engine/types';

const seeAll = (s: AppState) => markSeen(achievements(s, NOW).filter((a) => a.done).map((a) => a.id))(s);
const doneIds = (s: AppState) => achievements(s, NOW).filter((a) => a.done).map((a) => a.id);

describe('kaçamak cezalandırmaz', () => {
  it('kazanılan karo kaçamakla geri alınmaz, puan düşmez', () => {
    const before = seeAll(state());
    const after = addSlip('s', 3, NOW)(before);
    expect(doneIds(after)).toEqual(expect.arrayContaining(doneIds(before)));
    expect(xpOf(after, NOW)).toBe(xpOf(before, NOW));
    expect(computeStats(after, NOW).avoided).toBe(197);
  });
});

describe('baştan başlama', () => {
  const before = seeAll(state({
    cravings: [{ id: 'c', at: daysAgo(2), intensity: 3, outcome: 'gecti', seconds: 100 }],
    slips: [{ id: 's', at: daysAgo(1), count: 2 }],
    goals: [{ id: 'g', name: 'a', amount: 10, createdAt: daysAgo(5), boughtAt: daysAgo(1) }, { id: 'h', name: 'b', amount: 10, createdAt: daysAgo(5) }],
  }));
  const after = restart(NOW, NOW)(before);
  it('sayaç sıfırlanır, deneme ve rekor saklanır, krizler kalır', () => {
    expect(computeStats(after, NOW).avoided).toBe(0);
    expect(after.attempts).toHaveLength(1);
    expect(after.profile!.bestPastDays).toBe(10);
    expect(after.cravings).toHaveLength(1);
    expect(after.goals.map((g) => g.id)).toEqual(['h']);
  });
  it('puan düşmez', () => {
    expect(xpOf(after, NOW)).toBeGreaterThanOrEqual(xpOf(before, NOW));
  });
  it('sağlık karoları yeniden kazanılabilir ve yeniden kutlanır', () => {
    expect(doneIds(after)).not.toContain('saglik-24s');
    const later = new Date(NOW.getTime() + 25 * 3600_000);
    expect(newlyDone(after, later).map((a) => a.id)).toContain('saglik-24s');
    expect(newlyDone(after, later).map((a) => a.id)).not.toContain('kriz-1');
  });
});

describe('kayıt işlemleri', () => {
  it('görev açılıp kapanır', () => {
    const on = toggleQuest('su', NOW)(state());
    expect(Object.values(on.quests)[0]).toEqual(['su']);
    expect(Object.values(toggleQuest('su', NOW)(on).quests)[0]).toEqual([]);
  });
  it('günde tek yoklama tutulur', () => {
    const a = setCheckin(4, 0, NOW)(setCheckin(2, 0, NOW)(state()));
    expect(a.checkins).toHaveLength(1);
    expect(a.checkins[0].mood).toBe(4);
  });
  it('çizim yalnız kriz atlatılınca panoya asılır', () => {
    const c = { id: 'x', at: NOW.toISOString(), intensity: 2, seconds: 60 };
    const art = { strokes: [{ c: 0, w: 10, p: [0, 0, 5, 5] }], ground: 0 };
    expect(endCraving({ ...c, outcome: 'gecti' }, art)(state()).tiles).toHaveLength(1);
    expect(endCraving({ ...c, outcome: 'ictim' }, art)(state()).tiles).toHaveLength(0);
    expect(endCraving({ ...c, outcome: 'gecti' }, { strokes: [], ground: 0 })(state()).tiles).toHaveLength(0);
  });
  it('aynı güne girilen fiyat öncekinin yerini alır, son fiyat silinemez', () => {
    const a = addPrice(140, NOW)(addPrice(135, NOW)(state()));
    expect(a.profile!.prices.map((p) => p.price)).toEqual([100, 140]);
    const b = removePrice(a.profile!.prices[1].from)(a);
    expect(removePrice(b.profile!.prices[0].from)(b).profile!.prices).toHaveLength(1);
  });
});

describe('tarih düzeltme', () => {
  it('yanlış girilen eski tarihin karoları kalmaz', () => {
    const wrong = seeAll(state({}, { quitAt: daysAgo(900) }));
    expect(doneIds(wrong)).toContain('saglik-1y');
    const fixed = saveProfile({ ...wrong.profile!, quitAt: daysAgo(2) }, NOW)(wrong);
    expect(doneIds(fixed)).not.toContain('saglik-1y');
    expect(doneIds(fixed)).toContain('saglik-24s');
    expect(newlyDone(fixed, NOW)).toHaveLength(0);
  });
});

describe('yedek', () => {
  it('kendi çıktısını geri okur', () => {
    const s = seeAll(state());
    expect(normalize(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('bozuk veriyi reddeder ya da onarır', () => {
    expect(normalize(null)).toBeNull();
    expect(normalize({ version: 9 })).toBeNull();
    expect(normalize({ version: 1, profile: { quitAt: 'yok' } })?.profile).toBeNull();
    expect(normalize({ version: 1, cravings: 'x' })?.cravings).toEqual([]);
  });
});

describe('takvim dosyası', () => {
  const ics = milestonesIcs(state(), NOW);
  it('yalnız gelecek eşikleri içerir', () => {
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(achievements(state(), NOW).filter((a) => a.family === 'saglik' && !a.done).length);
    expect(ics).toContain('SUMMARY:2 hafta dumansız');
  });
  it('satırlar 75 baytı geçmez ve metin bozulmaz', () => {
    for (const l of ics.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    const t = 'ğüşıöç'.repeat(40);
    expect(fold(t).replace(/\r\n /g, '')).toBe(t);
  });
});
