import type { AppState, Profile } from '../src/engine/types';
import { emptyState } from '../src/engine/defaults';

export const NOW = new Date('2026-12-22T12:00:00+03:00');
export const daysAgo = (d: number, base = NOW) => new Date(base.getTime() - d * 86400_000).toISOString();

export function profile(over: Partial<Profile> = {}): Profile {
  return {
    name: 'Deniz', birthYear: 1990, sex: 'belirtilmedi', product: 'paket', cpd: 20, perPack: 20,
    currency: 'TRY', prices: [{ from: daysAgo(10), price: 100 }], smokedYears: 12, firstCig: '6-30',
    motives: ['saglik'], triggers: ['kahve', 'stres'], conditions: [], bestPastDays: 0,
    quitAt: daysAgo(10), seed: 42, ...over,
  };
}

export function state(over: Partial<AppState> = {}, p: Partial<Profile> = {}): AppState {
  return { ...emptyState(), profile: profile(p), ...over };
}
