import { DAY, dayKey, ms } from './time';
import type { AppState } from './types';

export type SkyTone = 'gece' | 'safak' | 'gunduz' | 'gurup';
export type Season = 'kis' | 'ilkbahar' | 'yaz' | 'sonbahar';

export interface Sky {
  tone: SkyTone;
  season: Season;
  /** Ay evresi, 0-1: 0 yeni ay, 0.5 dolunay */
  moon: number;
  sunrise: number;
  sunset: number;
}

/** Türkiye'nin orta enlemi. Konum istenmez, saat cihazdan okunur. */
const LAT = (39 * Math.PI) / 180;
const NOON = 12.7;

function dayOfYear(d: Date): number {
  return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() - new Date(d.getFullYear(), 0, 1, 12).getTime()) / DAY) + 1;
}

/** Güneşin yaklaşık doğuş ve batış saati. Birkaç dakikalık fark sahne için önemsiz. */
export function sunTimes(d: Date): { sunrise: number; sunset: number } {
  const decl = -0.4093 * Math.cos((2 * Math.PI * (dayOfYear(d) + 10)) / 365.25);
  const half = (Math.acos(-Math.tan(LAT) * Math.tan(decl)) * 12) / Math.PI;
  return { sunrise: NOON - half, sunset: NOON + half };
}

const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
export function moonPhase(d: Date): number {
  const p = ((d.getTime() - NEW_MOON) / DAY / SYNODIC) % 1;
  return p < 0 ? p + 1 : p;
}

export function seasonOf(d: Date): Season {
  const m = d.getMonth();
  return m === 11 || m < 2 ? 'kis' : m < 5 ? 'ilkbahar' : m < 8 ? 'yaz' : 'sonbahar';
}

export function skyFor(d: Date): Sky {
  const { sunrise, sunset } = sunTimes(d);
  const h = d.getHours() + d.getMinutes() / 60;
  const tone: SkyTone =
    h >= sunrise - 1.2 && h < sunrise + 0.8 ? 'safak'
      : h >= sunrise + 0.8 && h < sunset - 1 ? 'gunduz'
        : h >= sunset - 1 && h < sunset + 0.8 ? 'gurup' : 'gece';
  return { tone, season: seasonOf(d), moon: moonPhase(d), sunrise, sunset };
}

/** Bırakıştan bu yana hiç içilmeden biten günler. Gece göğündeki yıldız sayısı. */
export function clearDays(st: AppState, now: Date): number {
  const quit = ms(st.profile!.quitAt);
  const whole = Math.floor((now.getTime() - quit) / DAY);
  if (whole < 1) return 0;
  const hit = new Set(
    st.slips.map((s) => Math.floor((ms(s.at) - quit) / DAY)).filter((i) => i >= 0 && i < whole),
  );
  return whole - hit.size;
}

/** Takvimdeki özel günler. Ana ekrandaki cümlenin yerine geçer. */
export function specialDay(now: Date): string | null {
  switch (dayKey(now).slice(5)) {
    case '01-01': return 'Yılın ilk günü. Ağacın yeni yıla seninle girdi.';
    case '02-09': return 'Bugün Dünya Sigarayı Bırakma Günü. Sen çoktan başladın.';
    case '05-31': return 'Bugün Dünya Tütünsüz Günü. Bir bakıma senin günün.';
    default: return null;
  }
}
