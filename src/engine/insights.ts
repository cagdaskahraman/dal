import type { AppState, Trigger } from './types';
import { DAY, ms } from './time';

export interface Insights {
  ready: boolean;
  total: number;
  won: number;
  hours: number[];
  peakHour: number | null;
  topTrigger: Trigger | null;
  /** Son 7 gün ile önceki 7 gün */
  thisWeek: number;
  lastWeek: number;
}

export const INSIGHT_MIN = 5;

export function insights(st: AppState, now: Date): Insights {
  const hours = Array<number>(24).fill(0);
  const byTrigger = new Map<Trigger, number>();
  let won = 0, thisWeek = 0, lastWeek = 0;
  for (const c of st.cravings) {
    const at = new Date(c.at);
    hours[at.getHours()]++;
    if (c.trigger) byTrigger.set(c.trigger, (byTrigger.get(c.trigger) ?? 0) + 1);
    if (c.outcome === 'gecti') won++;
    const ago = (now.getTime() - ms(c.at)) / DAY;
    if (ago < 7) thisWeek++;
    else if (ago < 14) lastWeek++;
  }
  const max = Math.max(...hours);
  const top = [...byTrigger].sort((a, b) => b[1] - a[1])[0];
  return {
    ready: st.cravings.length >= INSIGHT_MIN,
    total: st.cravings.length,
    won, hours,
    peakHour: max > 0 ? hours.indexOf(max) : null,
    topTrigger: top ? top[0] : null,
    thisWeek, lastWeek,
  };
}
