import { describe, expect, it } from 'vitest';
import { clearDays, moonPhase, seasonOf, skyFor, specialDay, sunTimes } from '../src/engine/sky';
import { forecast, forecastLine } from '../src/engine/forecast';
import { birds, capsuleDates, decodeInvite, decodePost, encodeInvite, encodePost, findPost, inviteFor, letterState, LETTER_MAX } from '../src/engine/letters';
import { ahead, STOPS, vision } from '../src/engine/travel';
import { anyFit, box, deal, emptyBoard, fits, place, SIZE, stuck, type Piece } from '../src/engine/dizme';
import { bestTool } from '../src/engine/insights';
import { compose, MAKAMS, ratio } from '../src/audio/makam';
import { computeStats } from '../src/engine/stats';
import { rng } from '../src/engine/rng';
import { addLetter, openLetter, restart } from '../src/state/actions';
import { normalize } from '../src/state/store';
import type { Craving, Letter, Tool, Trigger } from '../src/engine/types';
import type { Species } from '../src/engine/persona';
import { NOW, daysAgo, state } from './helpers';

const at = (m: number, d: number, h: number, min = 0) => new Date(2026, m - 1, d, h, min);

describe('gökyüzü', () => {
  it('kışın gün kısa, yazın uzun', () => {
    const k = sunTimes(at(12, 21, 12)), y = sunTimes(at(6, 21, 12));
    expect(k.sunset - k.sunrise).toBeGreaterThan(9);
    expect(k.sunset - k.sunrise).toBeLessThan(9.8);
    expect(y.sunset - y.sunrise).toBeGreaterThan(14.4);
  });
  it('günün saatine göre değişir', () => {
    expect(skyFor(at(12, 23, 3)).tone).toBe('gece');
    expect(skyFor(at(12, 23, 7)).tone).toBe('safak');
    expect(skyFor(at(12, 23, 13)).tone).toBe('gunduz');
    expect(skyFor(at(12, 23, 17)).tone).toBe('gurup');
    expect(skyFor(at(6, 21, 20)).tone).toBe('gurup');
  });
  it('mevsimler ve ay evresi', () => {
    expect([1, 4, 7, 10, 12].map((m) => seasonOf(at(m, 5, 12)))).toEqual(['kis', 'ilkbahar', 'yaz', 'sonbahar', 'kis']);
    // 21 Ocak 2000 dolunay (ay tutulması), 6 Ocak 2000 yeni ay
    expect(moonPhase(new Date('2000-01-21T04:40:00Z'))).toBeCloseTo(0.49, 1);
    expect(moonPhase(new Date('2024-04-08T18:21:00Z')) % 0.98).toBeLessThan(0.03);
    expect(moonPhase(new Date('1999-12-01T00:00:00Z'))).toBeGreaterThanOrEqual(0);
  });
  it('yıldızlar yalnız hiç içilmeden biten günler', () => {
    expect(clearDays(state(), NOW)).toBe(10);
    expect(clearDays(state({ slips: [{ id: 'a', at: daysAgo(3.5), count: 1 }, { id: 'b', at: daysAgo(3.4), count: 2 }] }), NOW)).toBe(9);
    expect(clearDays(state({}, { quitAt: daysAgo(-2) }), NOW)).toBe(0);
  });
  it('özel gün yalnız gününde', () => {
    expect(specialDay(at(5, 31, 9))).toContain('Tütünsüz');
    expect(specialDay(at(5, 30, 9))).toBeNull();
  });
});

describe('kriz hava durumu', () => {
  const crave = (h: number, day: number, trigger?: Trigger): Craving => {
    const d = new Date(NOW); d.setDate(d.getDate() - day); d.setHours(h, 10, 0, 0);
    return { id: `${h}-${day}`, at: d.toISOString(), trigger, intensity: 4, outcome: 'gecti', seconds: 100 };
  };
  const early = new Date(NOW); early.setHours(6, 0, 0, 0);
  it('beş dilim, gün boşluksuz kaplanır', () => {
    for (let h = 0; h < 24; h++) {
      const d = new Date(NOW); d.setHours(h, 30, 0, 0);
      const c = forecast(state(), d).current;
      expect((h >= c.from && h < c.to) || (h + 24 >= c.from && h + 24 < c.to)).toBe(true);
    }
  });
  it('sabahçının sabahı, akşamcının akşamı zordur', () => {
    const a = forecast(state({}, { triggers: ['sabah'], quitAt: daysAgo(1) }), early);
    expect(a.next?.id).toBe('sabah');
    const b = forecast(state({}, { triggers: ['alkol'], quitAt: daysAgo(1) }), early);
    expect(b.next?.id).toBe('aksam');
    expect(b.next?.trigger).toBe('alkol');
  });
  it('kişinin kendi kayıtları genel kalıbı geçer', () => {
    const many = Array.from({ length: 24 }, (_, i) => crave(15, 1 + (i % 6), 'stres'));
    const f = forecast(state({ cravings: many }, { triggers: ['sabah'] }), early);
    expect(f.next?.id).toBe('ikindi');
    expect(f.next?.trigger).toBe('stres');
  });
  it('aylar geçtikçe diner, bir yıldan sonra sakindir', () => {
    const sum = (d: number) => forecast(state({}, { quitAt: daysAgo(d) }), early).slots.reduce((n, x) => n + x.wind, 0);
    expect(sum(1)).toBeGreaterThan(sum(60));
    const f = forecast(state({}, { quitAt: daysAgo(500) }), early);
    expect(f.next).toBeNull();
    expect(forecastLine(f)).toContain('sakin');
  });
  it('şimdiden başlar, geçen dilimi yarına yazar', () => {
    const at = (h: number) => { const d = new Date(NOW); d.setHours(h, 0, 0, 0); return d; };
    const st = state({}, { triggers: ['sabah'], quitAt: daysAgo(1) });
    const late = forecast(st, at(19));
    expect(late.slots.map((x) => x.id)).toEqual(['aksam', 'gece', 'sabah', 'ogle', 'ikindi']);
    expect(forecastLine(late)).toMatch(/^Yarın sabah/);
    expect(forecastLine(forecast(st, at(2)))).toMatch(/^Bugün sabah/);
    expect(forecastLine(forecast(st, at(7)))).toMatch(/^Şu sıralar/);
  });
});

describe('kuş postası', () => {
  const post = { id: 'abc123', from: 'Ayşe', text: 'Seninle gurur duyuyorum 🌿\nÖptüm, ğüşıöç', sealed: true };
  it('mektup bağlantıda bozulmadan gider gelir', () => {
    expect(decodePost(encodePost(post))).toEqual(post);
    expect(encodePost(post)).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(findPost(`Bak sana ne yazdım: https://x.y/dal/#mektup=${encodePost(post)} hadi aç`)).toEqual(post);
    expect(findPost(encodePost(post))).toEqual(post);
  });
  it('davet ağacı taşır', () => {
    const i = inviteFor(state(), NOW);
    expect(decodeInvite(encodeInvite(i))).toEqual(i);
    expect(i).toMatchObject({ name: 'Deniz', days: 10, avoided: 200, species: 'servi' });
  });
  it('davet sağlık, para ve tetikleyici bilgisi taşımaz', () => {
    expect(Object.keys(inviteFor(state(), NOW)).sort()).toEqual(['avoided', 'days', 'name', 'seed', 'species']);
  });
  it('bozuk ya da kötü niyetli bağlantı reddedilir', () => {
    const enc = (v: unknown) => btoa(JSON.stringify(v)).replace(/=+$/, '');
    for (const x of ['', 'x', '!!!', enc({}), enc([2]), enc([1, 'a']), enc([1, '<b>x', 'a', 'metin', 0]), enc([1, 'abcd', 'a', '   ', 0])]) expect(decodePost(x)).toBeNull();
    for (const x of ['', enc([1, 'a', 'x', 0, 1, 1]), enc([1, 'a', 5, 99, 1, 1]), enc(null)]) expect(decodeInvite(x)).toBeNull();
    expect(decodeInvite(enc([1, 'a', 5, 0, -5, 1e20]))).toMatchObject({ days: 0, avoided: 4_000_000 });
    expect(decodePost(enc([1, 'abcd', 'a', 'x'.repeat(5000), 0]))!.text).toHaveLength(LETTER_MAX);
    // Yazı yönünü çeviren gizli karakterler atılır
    expect(decodePost(encodePost({ ...post, from: 'A\u202eB\u0000' }))!.from).toBe('AB');
    expect(findPost('merhaba nasılsın')).toBeNull();
  });
  const L = (o: Partial<Letter>): Letter => ({ id: 'a', from: 'x', text: 'y', at: NOW.toISOString(), sealed: false, ...o });
  it('durumlar', () => {
    expect(letterState(L({}), NOW)).toBe('yeni');
    expect(letterState(L({ sealed: true }), NOW)).toBe('muhurlu');
    expect(letterState(L({ openAt: daysAgo(-3) }), NOW)).toBe('yolda');
    expect(letterState(L({ openAt: daysAgo(1) }), NOW)).toBe('yeni');
    expect(letterState(L({ openedAt: NOW.toISOString() }), NOW)).toBe('okundu');
  });
  it('yoldaki mektubun kuşu görünmez, yeni gelen önde durur', () => {
    const s = state({ letters: [L({ id: 'a', openedAt: NOW.toISOString() }), L({ id: 'b', openAt: daysAgo(-3) }), L({ id: 'c' })] });
    expect(birds(s, NOW).map((l) => l.id)).toEqual(['c', 'a']);
  });
  it('aynı mektup iki kez eklenmez, okununca işaretlenir, baştan başlayınca durur', () => {
    const s = addLetter(L({}))(addLetter(L({}))(state()));
    expect(s.letters).toHaveLength(1);
    expect(openLetter('a', NOW)(s).letters[0].openedAt).toBe(NOW.toISOString());
    expect(restart(NOW, NOW)(s).letters).toHaveLength(1);
  });
  it('kendine mektup yalnız gelecek günlere yazılır', () => {
    const list = capsuleDates(state(), NOW);
    expect(list[0].label).toBe('1. ayda');
    expect(list.every((x) => x.at > NOW)).toBe(true);
  });
  it('eski sürümün kaydı mektupsuz açılır, bozuk mektup elenir', () => {
    const { letters: _l, news: _n, ...old } = state();
    expect(normalize(JSON.parse(JSON.stringify(old)))).toMatchObject({ letters: [], news: 0 });
    expect(normalize({ ...old, letters: [null, 3, { id: 'a' }, L({})] })!.letters).toHaveLength(1);
  });
});

describe('zaman yolculuğu', () => {
  it('bugün bugündür', () => {
    const v = vision(state(), NOW, 0);
    expect(v.avoided).toBe(computeStats(state(), NOW).avoided);
    expect(v.gained).toBe(0);
    expect(v.other).toEqual({ smoked: 0, spent: 0 });
  });
  it('ileri gidince hepsi artar, öbür yol aynı günleri sayar', () => {
    const all = STOPS.map((x) => vision(state(), NOW, x.days));
    for (let i = 1; i < all.length; i++) {
      expect(all[i].avoided).toBeGreaterThan(all[i - 1].avoided);
      expect(all[i].saved).toBeGreaterThan(all[i - 1].saved);
      expect(all[i].gained).toBeGreaterThanOrEqual(all[i - 1].gained);
    }
    expect(vision(state(), NOW, 30).other).toEqual({ smoked: 600, spent: 3000 });
  });
  it('süreler okunur yazılır', () => {
    expect([0, 3, 7, 30, 45, 183, 365, 850, 3653].map(ahead)).toEqual(['Bugün', '3 gün sonra', '1 hafta sonra', '1 ay sonra', '45 gün sonra', '6 ay sonra', '1 yıl sonra', '2 yıl 4 ay sonra', '10 yıl sonra']);
    for (let d = 1; d < 3653; d++) expect(ahead(d)).toMatch(/^\d+ (gün|hafta|ay|yıl)( \d+ ay)? sonra$/);
  });
  it('henüz bırakmamış kişi de geleceği görebilir', () => {
    const v = vision(state({}, { quitAt: daysAgo(-5) }), NOW, 30);
    expect(v.avoided).toBe(500);
  });
});

describe('karo diz', () => {
  const dot: Piece = { id: 0, cells: [[0, 0]], color: 2 };
  const row: number[] = emptyBoard().map((_, i) => (i < SIZE - 1 ? 1 : 0));
  it('dolan satır fırına girer, gerisi kalır', () => {
    const b = [...row]; b[SIZE * 3] = 4;
    const r = place(b, dot, SIZE - 1, 0);
    expect(r.lines).toBe(1);
    expect(r.fired).toHaveLength(SIZE);
    expect(r.board.filter(Boolean)).toEqual([4]);
  });
  it('satır ve sütun birlikte dolarsa köşe bir kez sayılır', () => {
    const b = [...row]; for (let y = 1; y < SIZE; y++) b[y * SIZE + SIZE - 1] = 1;
    const r = place(b, dot, SIZE - 1, 0);
    expect(r.lines).toBe(2);
    expect(r.fired).toHaveLength(2 * SIZE - 1);
  });
  it('dolu yere ve dışarıya konmaz', () => {
    expect(fits(row, dot, 0, 0)).toBe(false);
    expect(fits(emptyBoard(), dot, SIZE, 0)).toBe(false);
    expect(fits(emptyBoard(), dot, -1, 0)).toBe(false);
  });
  it('dağıtılan üçlüden en az biri hep sığar; oyun kilitlenmez', () => {
    const r = rng(5);
    let b = emptyBoard(), placed = 0;
    for (let turn = 0; turn < 300; turn++) {
      const ps = deal(b, r);
      if (!ps) { b = emptyBoard(); continue; }
      expect(ps.some((p) => anyFit(b, p))).toBe(true);
      expect(stuck(b, ps)).toBe(false);
      for (const p of ps) {
        expect(box(p).w).toBeLessThanOrEqual(4);
        const spot = Array.from({ length: 64 }, (_, i) => i).find((i) => fits(b, p, i % SIZE, Math.floor(i / SIZE)));
        if (spot !== undefined) { b = place(b, p, spot % SIZE, Math.floor(spot / SIZE)).board; placed++; }
      }
    }
    expect(placed).toBeGreaterThan(300);
    expect(deal(emptyBoard().map(() => 1), r)).toBeNull();
  });
});

describe('işe yarayan araç', () => {
  const c = (tool: Tool, i: number, outcome: Craving['outcome'] = 'gecti'): Craving => ({ id: `${i}`, at: NOW.toISOString(), intensity: 3, outcome, seconds: 60, tool });
  it('üç kez işe yarayınca öne geçer', () => {
    expect(bestTool(state({ cravings: [c('nefes', 1), c('nefes', 2)] }))).toBeNull();
    expect(bestTool(state({ cravings: [c('nefes', 1), c('nefes', 2), c('cini', 3), c('nefes', 4)] }))).toEqual({ tool: 'nefes', wins: 3 });
    expect(bestTool(state({ cravings: [1, 2, 3].map((i) => c('plan', i, 'ictim')) }))).toBeNull();
  });
});

describe('ezgi', () => {
  const all = Object.keys(MAKAMS) as Species[];
  it('her makamın sekizlisi 53 komadır', () => {
    for (const k of all) {
      expect(MAKAMS[k].steps.reduce((a, b) => a + b, 0)).toBe(53);
      expect(ratio(MAKAMS[k], 7)).toBeCloseTo(2);
      expect(ratio(MAKAMS[k], -7)).toBeCloseTo(0.5);
      // Beşinci perde tam beşliye çok yakın
      expect(ratio(MAKAMS[k], 4)).toBeCloseTo(1.5, 2);
    }
    expect(new Set(all.map((k) => MAKAMS[k].name)).size).toBe(all.length);
  });
  it('aynı ağaç aynı ezgi, başka ağaç başka ezgi; hepsi kararda biter', () => {
    expect(compose(42, 'nar', 0.5)).toEqual(compose(42, 'nar', 0.5));
    expect(compose(42, 'nar', 0.5)).not.toEqual(compose(43, 'nar', 0.5));
    for (const k of all) for (let i = 0; i < 40; i++) {
      const t = compose(i, k, i / 40);
      expect(t.notes.at(-1)!.degree).toBe(0);
      expect(t.beats).toBe(64);
      expect(t.notes.every((n) => n.degree >= -1 && n.degree <= 11 && n.len > 0)).toBe(true);
    }
  });
});
