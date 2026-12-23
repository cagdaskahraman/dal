import { describe, expect, it } from 'vitest';
import { cleanOps, MAX_SIZE, recipe, RECIPES, steps, stroke, Tray, type Op, type Recipe } from '../src/engine/ebru';
import { answer, play, stature, strong } from '../src/engine/golge';
import { clearDates, moonName, tell } from '../src/engine/hikaye';
import type { Motive, Trigger } from '../src/engine/types';
import { TRIGGERS } from '../src/engine/labels';
import { generate } from '../src/tree/generate';
import { Sway } from '../src/tree/sway';
import { Kukla } from '../src/golge/hareket';
import { normalize } from '../src/state/store';
import { addTile, endCraving } from '../src/state/actions';
import { NOW, daysAgo, state } from './helpers';

const area = (t: Tray, k = 0) => {
  const { p, n } = t.blobs[k];
  let a = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  return Math.abs(a / 2);
};
const flat = (t: Tray) => t.blobs.flatMap((b) => Array.from(b.p.slice(0, b.n * 2)));

describe('ebru teknesi', () => {
  it('biz ve tarak boyanın alanını korur', () => {
    const t = new Tray(8);
    t.apply(['d', 2, 0, 0, 200]);
    const a = area(t);
    expect(a / (Math.PI * 200 * 200)).toBeCloseTo(1, 1);
    t.apply(stroke(60, -300, 40, 250, -30));
    expect(Math.abs(area(t) / a - 1)).toBeLessThan(0.04);
    t.apply(['t', 0, 0, 90, 200, 200]);
    expect(Math.abs(area(t) / a - 1)).toBeLessThan(0.08);
  });

  it('yeni damla öncekini silmez, dışa iter', () => {
    const t = new Tray(8);
    t.apply(['d', 1, 0, 0, 100]);
    t.apply(['d', 2, 0, 0, 100]);
    expect(t.blobs).toHaveLength(2);
    const { p, n } = t.blobs[0];
    for (let i = 0; i < n; i++) expect(Math.hypot(p[i * 2], p[i * 2 + 1])).toBeGreaterThan(130);
  });

  it('aynı hareketler hep aynı deseni kurar', () => {
    for (const k of Object.keys(RECIPES) as Recipe[]) {
      const ops = recipe(k, 5);
      const a = flat(Tray.from(ops)), b = flat(Tray.from(ops));
      expect(a.length, k).toBeGreaterThan(200);
      expect(a, k).toEqual(b);
      expect(a.every(Number.isFinite), k).toBe(true);
      expect(cleanOps(ops), k).toEqual(ops);
    }
  });

  it('adım adım gösterim tek hareket olarak kaydedilir', () => {
    const op: Op = stroke(50, -400, 0, 400, 100);
    const t = new Tray();
    t.apply(['d', 0, 0, 0, 150]);
    for (const s of steps(op)) t.apply(s, true);
    expect(t.ops).toHaveLength(2);
    expect(t.ops[1].slice(-2)).toEqual([400, 100]);
    const c = new Tray();
    for (const s of steps(['t', 0, 0, 0, 160, 200])) c.apply(s, true);
    expect(c.ops).toEqual([['t', 0, 0, 0, 160, 200]]);
  });

  it('kayıt sınırına gelince dolduğunu söyler', () => {
    const t = new Tray(200);
    let n = 0;
    while (!t.full && n++ < 2000) t.apply(['d', 0, (n * 37) % 900, (n * 71) % 900, 10]);
    expect(t.full).toBe(true);
    expect(t.ops.flat().length).toBeLessThan(MAX_SIZE + 10);
  });

  it('bozuk yedek tekneyi kilitlemez', () => {
    const bad = [['b', 0, 0, 0, 900, 900], ['t', 0, 0, 0, 10, 0], ['d', 1, 2], ['d', 1, NaN, 0, 5], 'x', null, ['d', 1, 0, 0, 50]];
    expect(cleanOps(bad)).toEqual([['d', 1, 0, 0, 50]]);
    const st = normalize({ ...state(), tiles: [{ id: 'a', at: daysAgo(1), strokes: [], ground: 0, ebru: bad }, { id: 'b', at: daysAgo(1), strokes: [], ground: 1 }] })!;
    expect(st.tiles[0].ebru).toHaveLength(1);
    expect(st.tiles[1].ebru).toBeUndefined();
  });
});

describe('panoya asma', () => {
  const ebru: Op[] = [['d', 1, 0, 0, 50]];
  const c = { id: 'k', at: daysAgo(0), seconds: 90, intensity: 5, tool: 'ebru' as const };
  it('geçen krizin ebrusu asılır, içilen krizinki asılmaz', () => {
    const won = endCraving({ ...c, outcome: 'gecti' }, { strokes: [], ground: 0, ebru })(state());
    expect(won.tiles[0].ebru).toEqual(ebru);
    expect(won.cravings[0].tileId).toBe(won.tiles[0].id);
    expect(endCraving({ ...c, outcome: 'ictim' }, { strokes: [], ground: 0, ebru })(state()).tiles).toHaveLength(0);
  });
  it('atölyede yapılan ebru kriz sayılmaz', () => {
    const st = addTile({ id: 'x', at: daysAgo(0), strokes: [], ground: 0, ebru })(state());
    expect(st.tiles).toHaveLength(1);
    expect(st.cravings).toHaveLength(0);
  });
});

describe('gölge oyunu', () => {
  const MOTIVES: Motive[] = ['aile', 'saglik', 'para', 'nefes', 'gorunum', 'ozgurluk', 'bebek'];
  it('her turda iki güçlü, bir zayıf cevap vardır', () => {
    for (const t of [undefined, ...(Object.keys(TRIGGERS) as Trigger[])])
      for (const m of MOTIVES)
        for (const q of [-2, 0.1, 10, 500])
          for (const r of play(state({}, { motives: [m], quitAt: daysAgo(q) }), NOW, t, 9)) {
            expect(r.replies.filter((x) => strong(x.stance))).toHaveLength(2);
            expect(new Set(r.replies.map((x) => x.text)).size).toBe(3);
            expect(JSON.stringify(r)).not.toMatch(/undefined|NaN/);
          }
  });
  it('boş profil alanlarında da oynanır', () => {
    expect(play(state({}, { motives: [], triggers: [] }), NOW, undefined, 1)).toHaveLength(4);
  });
  it('seçilen tetikleyici ile açılır', () => {
    expect(play(state(), NOW, 'araba', 1)[0].bait).toContain('Trafik');
  });
  it('bırakmadan önce geçmiş gün sayısından söz etmez', () => {
    for (let s = 0; s < 20; s++) expect(JSON.stringify(play(state({}, { quitAt: daysAgo(-3) }), NOW, 'kahve', s))).not.toMatch(/gündür|biriktirmişsin/);
  });
  it('zayıf cevap büyütür ama kaybettirmez, güçlü cevap hep küçültür', () => {
    expect(answer('icemem', 0).won).toBe(false);
    expect(answer('icemem', 0).tip).toBeTruthy();
    expect(answer('icmem', 3).won).toBe(true);
    expect(stature(0, 1, 4)).toBeGreaterThan(stature(0, 0, 4));
    for (let i = 1; i <= 4; i++) expect(stature(i, 0, 4)).toBeLessThan(stature(i - 1, 0, 4));
    expect(stature(4, 0, 4)).toBeGreaterThan(0);
  });
  it('kukla savrulsa da perdede kalır ve durulur', () => {
    const k = new Kukla(0.6, 1, 1);
    for (let i = 0; i < 5; i++) k.shove(3);
    let far = 0;
    for (let i = 0; i < 900; i++) { k.step(1 / 60, i / 60); far = Math.max(far, Math.abs(k.x)); expect(Number.isFinite(k.x + k.tilt + k.arm.a + k.shins[0].a)).toBe(true); }
    expect(far).toBeLessThan(4);
    expect(Math.abs(k.x - 0.6)).toBeLessThan(0.02);
    expect(Math.abs(k.tilt)).toBeLessThan(0.05);
  });
});

describe('ağacın esnemesi', () => {
  it('itilen ağaç esner, sınırda kalır, sonunda yerine döner', () => {
    const shape = generate(42, 'erik'), s = new Sway(shape);
    for (let i = 0; i < 12; i++) s.push(0, 0.9, 0.3, 0);
    let moved = 0, alive = true, n = 0;
    while (alive && n++ < 3000) { alive = s.step(1 / 60); s.pose.bend.forEach((b) => { moved = Math.max(moved, Math.abs(b)); }); }
    expect(moved).toBeGreaterThan(0.05);
    expect(moved).toBeLessThanOrEqual(1);
    expect(alive).toBe(false);
    shape.branches.forEach((b, i) => b.pts.forEach(([x, y], k) => {
      expect(Math.hypot(s.pose.pts[i][k][0] - x, s.pose.pts[i][k][1] - y)).toBeLessThan(0.02);
    }));
  });
  it('dallar koparılmaz: her dal üst dalının üstünde başlar', () => {
    const shape = generate(7, 'nar'), s = new Sway(shape);
    s.gust(1, 1.5);
    for (let i = 0; i < 120; i++) s.step(1 / 60);
    shape.branches.forEach((b, i) => {
      if (b.parent < 0) return;
      const d = Math.min(...s.pose.pts[b.parent].slice(1).map(([x, y], k) => {
        const [ax, ay] = s.pose.pts[b.parent][k], [px, py] = s.pose.pts[i][0];
        const L = Math.hypot(x - ax, y - ay);
        return Math.abs(Math.hypot(px - ax, py - ay) + Math.hypot(px - x, py - y) - L);
      }));
      expect(d).toBeLessThan(1e-6);
    });
  });
});

describe('dokunulan parçanın hikâyesi', () => {
  const unit = { name: 'çiçek', size: 2 };
  it('kaçamak günü yıldız olmaz', () => {
    const st = state({ slips: [{ id: 'a', at: daysAgo(3.5), count: 1 }] });
    expect(clearDates(state(), NOW)).toHaveLength(10);
    expect(clearDates(st, NOW)).toHaveLength(9);
    expect(tell(st, NOW, { kind: 'yildiz', i: 9 }, unit)).toBeNull();
  });
  it('ilk çiçek ilk güne, son çiçek bugüne düşer', () => {
    expect(tell(state(), NOW, { kind: 'birim', i: 0 }, unit)!.text).toContain('12 Aralık');
    expect(tell(state(), NOW, { kind: 'birim', i: 99 }, unit)!.text).toContain('22 Aralık');
  });
  it('karşılığı olmayan parça sessiz kalır', () => {
    const p = state({}, { quitAt: daysAgo(-2) });
    for (const kind of ['birim', 'meyve', 'lale', 'budak', 'yildiz'] as const) expect(tell(p, NOW, { kind, i: 0 }, unit)).toBeNull();
    expect(moonName(0)).toBe('Yeni ay');
    expect(moonName(0.5)).toBe('Dolunay');
    expect(moonName(0.99)).toBe('Yeni ay');
  });
});
