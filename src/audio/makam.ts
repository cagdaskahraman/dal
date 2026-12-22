import type { Species } from '../engine/persona';
import { rng } from '../engine/rng';

/** Aralıklar koma cinsinden (sekizli = 53 koma), Arel-Ezgi-Uzdilek sistemine göre. */
export interface Makam {
  name: string;
  steps: number[];
  /** Güçlü perdenin sırası (0: karar) */
  guclu: number;
}

export const MAKAMS: Record<Species, Makam> = {
  nar: { name: 'Rast', steps: [9, 8, 5, 9, 9, 8, 5], guclu: 4 },
  zeytin: { name: 'Uşşak', steps: [8, 5, 9, 9, 4, 9, 9], guclu: 3 },
  cinar: { name: 'Hüseyni', steps: [8, 5, 9, 9, 8, 5, 9], guclu: 4 },
  sogut: { name: 'Hicaz', steps: [5, 12, 5, 9, 4, 9, 9], guclu: 3 },
  servi: { name: 'Nihavent', steps: [9, 4, 9, 9, 4, 9, 9], guclu: 4 },
  erik: { name: 'Kürdi', steps: [4, 9, 9, 9, 4, 9, 9], guclu: 3 },
  badem: { name: 'Acemaşiran', steps: [9, 9, 4, 9, 9, 9, 4], guclu: 4 },
};

/** Basamağın karara göre frekans oranı. Eksi basamaklar kararın altına iner. */
export function ratio(m: Makam, degree: number): number {
  const n = m.steps.length;
  const oct = Math.floor(degree / n);
  const k = ((degree % n) + n) % n;
  const commas = m.steps.slice(0, k).reduce((a, b) => a + b, 0) + oct * 53;
  return 2 ** (commas / 53);
}

export interface Note {
  /** Vuruş cinsinden başlangıç ve süre */
  at: number;
  len: number;
  degree: number;
  vel: number;
}

export interface Tune { notes: Note[]; beats: number }

const RHYTHMS = [[2, 1, 1], [1, 1, 2], [1.5, 0.5, 2], [1, 0.5, 0.5, 2], [2, 2], [0.5, 0.5, 1, 2], [3, 1]];

/**
 * Tohumdan ezgi: aynı ağaç hep aynı ezgiyi çalar. Dört cümle vardır; ilk üçü güçlüde ya da
 * çevresinde kalır, dördüncüsü karara iner. `growth` arttıkça ses alanı genişler.
 */
export function compose(seed: number, species: Species, growth: number): Tune {
  const m = MAKAMS[species];
  const r = rng(seed ^ 0x3a7e);
  const top = m.guclu + 2 + Math.round(growth * 4);
  const notes: Note[] = [];
  let beat = 0;
  let deg = 0;
  const targets = [m.guclu, m.guclu + 1, Math.min(top, 7), 0];
  for (let ph = 0; ph < 4; ph++) {
    const target = targets[ph];
    const bars = 4;
    for (let b = 0; b < bars; b++) {
      const last = b === bars - 1;
      const cell = last ? [4] : RHYTHMS[Math.floor(r() * RHYTHMS.length)];
      for (const len of cell) {
        if (last) deg = target;
        else {
          const pull = Math.sign(target - deg);
          const step = r() < 0.62 ? pull || (r() < 0.5 ? 1 : -1) : r() < 0.75 ? -pull || 1 : pull * 2 || 2;
          deg = Math.min(top, Math.max(ph === 3 ? -1 : 0, deg + step));
        }
        notes.push({ at: beat, len, degree: deg, vel: (beat % 4 === 0 ? 0.95 : 0.68) + r() * 0.1 });
        beat += len;
      }
    }
  }
  return { notes, beats: beat };
}
