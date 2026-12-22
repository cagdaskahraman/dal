import type { AppState, Tool, Trigger } from './types';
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
const TOOL_MIN = 3;

/** En çok kriz atlattıran araç. En az üç kez işe yaramış olmalı, beraberlikte son kullanılan kazanır. */
export function bestTool(st: AppState): { tool: Tool; wins: number } | null {
  const n = new Map<Tool, number>();
  let best: { tool: Tool; wins: number } | null = null;
  for (const c of st.cravings) {
    if (c.outcome !== 'gecti' || !c.tool) continue;
    const wins = (n.get(c.tool) ?? 0) + 1;
    n.set(c.tool, wins);
    if (wins >= TOOL_MIN && wins >= (best?.wins ?? 0)) best = { tool: c.tool, wins };
  }
  return best;
}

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
