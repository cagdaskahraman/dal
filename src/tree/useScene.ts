import type { AppState } from '../engine/types';
import { persona } from '../engine/persona';
import { computeStats } from '../engine/stats';
import { healthStatus, smokeClouds } from '../engine/health';
import { clearDays } from '../engine/sky';
import { num } from '../engine/format';
import { foliage, generate, growthOf, SPEC } from './generate';

/** Kayıtlardan ağaç sahnesi. Bütün ekranlar aynı ağacı buradan alır. */
export function sceneOf(st: AppState, now: Date) {
  const p = st.profile!;
  const s = computeStats(st, now);
  const who = persona(p);
  const tulips = healthStatus(st, now).filter((h) => h.done).length;
  const smoke = smokeClouds(st, now);
  const wins = st.cravings.filter((c) => c.outcome === 'gecti').length;
  const f = foliage(generate(p.seed, who.species), growthOf(s.days), s.avoided);
  return {
    unit: SPEC[who.species].unit === 'cicek' ? 'çiçek' : 'yaprak', unitSize: f.unit, who, s, wins, tulips,
    scene: {
      seed: p.seed, species: who.species, days: s.days, avoided: s.avoided, fruits: wins,
      knots: st.slips.filter((x) => Date.parse(x.at) >= Date.parse(p.quitAt)).length,
      tulips, clouds: smoke.left, cloudTotal: smoke.total, stars: clearDays(st, now), at: now,
      label: `${who.speciesName} ağacın: ${num(s.avoided)} içilmemiş dal, ${wins} meyve, gökyüzünde ${smoke.left} duman.`,
    },
  };
}
