export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;
export const YEAR_DAYS = 365.25;

export const ms = (d: string | Date) => (typeof d === 'string' ? new Date(d) : d).getTime();

/** Yerel takvim günü. toISOString kullanılmaz: gece yarısından sonra günü kaydırır. */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export type Phase = 'hazirlik' | 'ilk72' | 'ilkhafta' | 'ilkay' | 'ucay' | 'ilkyil' | 'sonrasi';

export function phaseOf(days: number, prep: boolean): Phase {
  if (prep) return 'hazirlik';
  if (days < 3) return 'ilk72';
  if (days < 7) return 'ilkhafta';
  if (days < 28) return 'ilkay';
  if (days < 90) return 'ucay';
  if (days < 365) return 'ilkyil';
  return 'sonrasi';
}

export type PartOfDay = 'sabah' | 'ogle' | 'aksam' | 'gece';
export function partOfDay(d: Date): PartOfDay {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'sabah';
  if (h >= 12 && h < 18) return 'ogle';
  if (h >= 18 && h < 23) return 'aksam';
  return 'gece';
}
