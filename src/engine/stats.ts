import type { AppState, Goal, Profile, Sex } from './types';
import { DAY, YEAR_DAYS, ms } from './time';

export interface Stats {
  prep: boolean;
  untilQuitMs: number;
  elapsedMs: number;
  /** Bırakıştan bu yana geçen gün, kesirli */
  days: number;
  /** Son daldan bu yana geçen gün, kesirli */
  sinceLast: number;
  avoided: number;
  slipped: number;
  saved: number;
  perDay: number;
  costPerCig: number;
  lifeMinutes: number;
}

function sortedPrices(p: Profile) {
  return [...p.prices].sort((a, b) => ms(a.from) - ms(b.from));
}

function dailyCost(p: Profile, price: number): number {
  return p.product === 'sarma' ? price / 7 : (p.cpd / Math.max(1, p.perPack)) * price;
}

export function priceAt(p: Profile, at: Date): number {
  const list = sortedPrices(p);
  if (!list.length) return 0;
  let cur = list[0].price;
  for (const e of list) if (ms(e.from) <= at.getTime()) cur = e.price;
  return cur;
}

/** İki an arasında sigaraya gidecek para. Zamlar yalnız geçerli oldukları günden sonrasını etkiler. */
export function moneyBetween(p: Profile, from: string | Date, to: Date): number {
  const list = sortedPrices(p);
  if (!list.length) return 0;
  const start = ms(from);
  const end = to.getTime();
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    const a = i === 0 ? start : Math.max(start, ms(list[i].from));
    const b = i === list.length - 1 ? end : Math.min(end, ms(list[i + 1].from));
    if (b > a) total += ((b - a) / DAY) * dailyCost(p, list[i].price);
  }
  return total;
}

export function minutesPerCigarette(sex: Sex): number {
  return sex === 'erkek' ? 17 : sex === 'kadin' ? 22 : 20;
}

export function computeStats(st: AppState, now: Date): Stats {
  const p = st.profile!;
  const quit = ms(p.quitAt);
  const elapsedMs = now.getTime() - quit;
  const prep = elapsedMs < 0;
  const price = priceAt(p, now);
  const perDay = dailyCost(p, price);
  const costPerCig = p.cpd > 0 ? perDay / p.cpd : 0;
  const slips = st.slips.filter((s) => ms(s.at) >= quit && ms(s.at) <= now.getTime());
  const slipped = slips.reduce((n, s) => n + s.count, 0);
  const lastSlip = slips.reduce((m, s) => Math.max(m, ms(s.at)), quit);
  const days = prep ? 0 : elapsedMs / DAY;
  const slipCost = slips.reduce((n, s) => {
    const at = priceAt(p, new Date(s.at));
    return n + s.count * (dailyCost(p, at) / Math.max(1, p.cpd));
  }, 0);
  const avoided = Math.max(0, Math.floor(days * p.cpd + 1e-6) - slipped);
  return {
    prep,
    untilQuitMs: prep ? -elapsedMs : 0,
    elapsedMs: prep ? 0 : elapsedMs,
    days,
    sinceLast: prep ? 0 : (now.getTime() - lastSlip) / DAY,
    avoided,
    slipped,
    saved: prep ? 0 : Math.max(0, moneyBetween(p, p.quitAt, now) - slipCost),
    perDay,
    costPerCig,
    lifeMinutes: avoided * minutesPerCigarette(p.sex),
  };
}

/** `days` gün boyunca bugünkü fiyatla birikecek para. */
export function projection(p: Profile, days: number, now = new Date()): number {
  return dailyCost(p, priceAt(p, now)) * days;
}

/** Bugüne kadar içilen dal ve bugünkü fiyatla karşılığı. Kaba tahmindir. */
export function lifetimeSmoked(p: Profile, now: Date) {
  const cigs = Math.round(p.smokedYears * YEAR_DAYS * p.cpd);
  return { cigs, money: projection(p, p.smokedYears * YEAR_DAYS, now) };
}

export function ageAt(p: Profile, at: Date | string): number {
  return new Date(at).getFullYear() - p.birthYear;
}

export interface LifeGain {
  years: number;
  range: string;
  source: string;
}

/** Bu yaşta bırakanların, içmeye devam edenlere göre ortalama kazandığı yıl. Veri yoksa null. */
export function lifeYearsGain(age: number): LifeGain | null {
  if (age < 25) return { years: 10, range: '35 yaşından önce', source: 'jha' };
  if (age <= 34) return { years: 10, range: '25-34 yaş arasında', source: 'jha' };
  if (age <= 44) return { years: 9, range: '35-44 yaş arasında', source: 'jha' };
  if (age <= 54) return { years: 6, range: '45-54 yaş arasında', source: 'jha' };
  if (age <= 64) return { years: 3, range: '60 yaş civarında', source: 'doll' };
  return null;
}

export interface GoalItem {
  goal: Goal;
  ratio: number;
  /** Kaç gün sonra dolar; dolduysa 0 */
  daysLeft: number;
}

export function goalProgress(st: AppState, now: Date): { available: number; spent: number; items: GoalItem[] } {
  const s = computeStats(st, now);
  const spent = st.goals.filter((g) => g.boughtAt).reduce((n, g) => n + g.amount, 0);
  const available = Math.max(0, s.saved - spent);
  let used = 0;
  const items = st.goals.filter((g) => !g.boughtAt).map((goal) => {
    const has = Math.min(goal.amount, Math.max(0, available - used));
    used += goal.amount;
    const missing = Math.max(0, used - available);
    return {
      goal,
      ratio: goal.amount > 0 ? has / goal.amount : 1,
      daysLeft: s.perDay > 0 ? Math.ceil(missing / s.perDay - 1e-6) : Infinity,
    };
  });
  return { available, spent, items };
}
