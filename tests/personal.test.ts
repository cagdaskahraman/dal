import { describe, expect, it } from 'vitest';
import { dependence } from '../src/engine/dependence';
import { persona } from '../src/engine/persona';
import { questsFor, QUESTS } from '../src/engine/quests';
import { cardsFor, CARDS } from '../src/engine/cards';
import { achievements } from '../src/engine/achievements';
import { levelFor, xpOf } from '../src/engine/levels';
import { dailyLine, shareLine } from '../src/engine/copy';
import { insights } from '../src/engine/insights';
import { SOURCES } from '../src/engine/sources';
import { dayKey } from '../src/engine/time';
import { NOW, daysAgo, profile, state } from './helpers';

describe('bağımlılık düzeyi (HSI)', () => {
  it('puanlar tabloya uyar', () => {
    expect(dependence(profile({ cpd: 5, firstCig: 'gt60' }))).toMatchObject({ score: 0, level: 'dusuk' });
    expect(dependence(profile({ cpd: 20, firstCig: '6-30' }))).toMatchObject({ score: 3, level: 'orta' });
    expect(dependence(profile({ cpd: 40, firstCig: 'lt5' }))).toMatchObject({ score: 6, level: 'yuksek' });
  });
  it('sınır değerler: 10, 11, 21, 31', () => {
    const cpd = (n: number) => dependence(profile({ cpd: n, firstCig: 'gt60' })).score;
    expect([cpd(10), cpd(11), cpd(20), cpd(21), cpd(30), cpd(31)]).toEqual([0, 1, 1, 2, 2, 3]);
  });
});

describe('kişilik', () => {
  it('farklı kullanıcı farklı tip alır', () => {
    const titles = new Set([
      persona(profile({ triggers: ['stres'], smokedYears: 3, birthYear: 2003 })).title,
      persona(profile({ triggers: ['mola', 'alkol'], smokedYears: 10 })).title,
      persona(profile({ triggers: ['kahve', 'yemek'], smokedYears: 30, birthYear: 1965 })).title,
      persona(profile({ triggers: ['sabah'], firstCig: 'lt5', cpd: 40 })).title,
      persona(profile({ triggers: ['sikinti', 'telefon'], cpd: 4, firstCig: 'gt60' })).title,
    ]);
    expect(titles.size).toBe(5);
  });
  it('tetikleyici seçilmese de çalışır', () => {
    expect(persona(profile({ triggers: [], motives: [] })).title.length).toBeGreaterThan(3);
  });
});

describe('günlük görevler', () => {
  it('günde 3 farklı görev, aynı gün hep aynı', () => {
    const a = questsFor(state(), NOW);
    expect(new Set(a.map((q) => q.id)).size).toBe(3);
    expect(questsFor(state(), NOW).map((q) => q.id)).toEqual(a.map((q) => q.id));
  });
  it('koşula uymayan görev hiç gelmez', () => {
    const st = state({}, { triggers: ['araba'], motives: ['para'] });
    for (let i = 0; i < 60; i++) {
      for (const q of questsFor(st, new Date(NOW.getTime() + i * 86400_000))) {
        if (q.triggers) expect(q.triggers).toContain('araba');
        if (q.motives) expect(q.motives).toContain('para');
      }
    }
  });
  it('kimlikler benzersizdir', () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });
});

describe('bilgi kartları', () => {
  it('kaynağı olan kartın bağlantısı geçerlidir', () => {
    for (const c of CARDS) for (const s of c.sources ?? []) expect(SOURCES[s]).toBeDefined();
  });
  it('kilo kartı görünüm sebebi olana gelir', () => {
    const ids = cardsFor(state({}, { motives: ['gorunum'] }), NOW).map((c) => c.id);
    expect(ids).toContain('kilo');
  });
});

describe('çiniler ve seviye', () => {
  it('ilk paket çinisi 20 dal sonra açılır', () => {
    const get = (d: number) => achievements(state({}, { quitAt: daysAgo(d) }), NOW).find((a) => a.id === 'dal-20')!.done;
    expect(get(0.9)).toBe(false);
    expect(get(1.01)).toBe(true);
  });
  it('kişisel rekor çinisi yalnız daha önce denemiş olanda vardır', () => {
    expect(achievements(state(), NOW).some((a) => a.id === 'rekor')).toBe(false);
    const a = achievements(state({}, { bestPastDays: 7 }), NOW).find((x) => x.id === 'rekor')!;
    expect(a.done).toBe(true);
    expect(achievements(state({}, { bestPastDays: 30 }), NOW).find((x) => x.id === 'rekor')!.done).toBe(false);
  });
  it('her tetikleyicinin kendi çinisi vardır', () => {
    const ids = achievements(state(), NOW).map((a) => a.id);
    expect(ids).toContain('tetik-kahve');
    expect(ids).toContain('tetik-stres');
    expect(ids).not.toContain('tetik-araba');
  });
  it('puan geriye gitmez: kriz kazanmak artırır', () => {
    const base = xpOf(state(), NOW);
    const more = xpOf(state({ cravings: [{ id: 'c', at: daysAgo(1), intensity: 3, outcome: 'gecti', seconds: 200 }] }), NOW);
    expect(more).toBeGreaterThan(base);
    expect(levelFor(0).index).toBe(0);
    expect(levelFor(1e9).next).toBeNull();
  });
});

describe('kriz örüntüsü', () => {
  it('az veride çıkarım yapmaz', () => {
    expect(insights(state(), NOW).ready).toBe(false);
  });
  it('en sık saat aralığını ve tetikleyiciyi bulur', () => {
    const mk = (h: number, trigger: 'kahve' | 'stres', i: number) => {
      const d = new Date(NOW); d.setDate(d.getDate() - i); d.setHours(h, 10, 0, 0);
      return { id: `${h}-${i}`, at: d.toISOString(), intensity: 3, outcome: 'gecti' as const, seconds: 100, trigger };
    };
    const r = insights(state({ cravings: [mk(15, 'kahve', 1), mk(15, 'kahve', 2), mk(16, 'kahve', 3), mk(9, 'stres', 4), mk(15, 'kahve', 5)] }), NOW);
    expect(r.ready).toBe(true);
    expect(r.topTrigger).toBe('kahve');
    expect(r.peakHour).toBe(15);
    expect(r.won).toBe(5);
  });
});

describe('gün anahtarı', () => {
  it('yerel güne göredir', () => {
    expect(dayKey(new Date(2026, 11, 22, 0, 5))).toBe('2026-12-22');
    expect(dayKey(new Date(2026, 11, 22, 23, 55))).toBe('2026-12-22');
  });
});

describe('kaçamaktan sonraki sözler', () => {
  it('paylaşılan görsel kaçamak varken dumansız demez', () => {
    expect(shareLine({ avoided: 598, slipped: 2 })).toBe('Bıraktığımdan beri 598 dal içmedim.');
    expect(shareLine({ avoided: 600, slipped: 0 })).toBe('Dumansız. 600 dal içmedim.');
    expect(shareLine({ avoided: 0, slipped: 1 })).not.toMatch(/dumansız/i);
  });
  it('az önceki kaçamak için dün demez', () => {
    const st = state({ slips: [{ id: 'a', at: NOW.toISOString(), count: 1 }] });
    expect(dailyLine(st, NOW)).toMatch(/geride kaldı/);
    expect(dailyLine(st, NOW)).not.toMatch(/dün/i);
  });
});
