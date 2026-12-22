import type { Currency } from './types';
import { DAY, HOUR, MIN } from './time';

const LOCALE = 'tr-TR';

export const num = (n: number, digits = 0) =>
  n.toLocaleString(LOCALE, { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function money(n: number, c: Currency, digits?: number): string {
  const d = digits ?? (Math.abs(n) < 100 && n % 1 !== 0 ? 2 : 0);
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency: c, minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

export const pct = (r: number) => `%${Math.floor(r * 100)}`;

export const date = (d: Date | string, withYear = true) =>
  new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}) });

export const dateTime = (d: Date | string) =>
  new Date(d).toLocaleString(LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** "3 gün 4 saat" gibi en büyük iki birim */
export function duration(msLen: number, parts = 2): string {
  let rest = Math.max(0, msLen);
  const units: [string, number][] = [['yıl', 365.25 * DAY], ['ay', 30.4375 * DAY], ['gün', DAY], ['saat', HOUR], ['dakika', MIN]];
  const out: string[] = [];
  for (const [name, size] of units) {
    const n = Math.floor(rest / size);
    if (n > 0 || (name === 'dakika' && !out.length)) {
      out.push(`${n} ${name}`);
      rest -= n * size;
    }
    if (out.length === parts) break;
  }
  return out.join(' ');
}

export function clock(msLen: number): string {
  const t = Math.max(0, Math.floor(msLen / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor((t % 86400) / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}

/** Tahmini büyük sayılar: 54.788 yerine 55.000. Sahte kesinlik vermez. */
export function approx(n: number): number {
  if (n < 100) return Math.round(n);
  const step = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / step) * step;
}
