import type { Species } from '../engine/persona';
import { MAKAMS, ratio } from './makam';
import { pluck } from './player';

let ctx: AudioContext | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
const made = new Map<string, AudioBuffer>();

/** Ortak ses çıkışı. Kullanılmayınca kapanır, telefonu boşuna uyanık tutmaz. */
export function voice(): AudioContext {
  if (!ctx || ctx.state === 'closed') { ctx = new AudioContext(); made.clear(); }
  if (ctx.state !== 'running') void ctx.resume();
  clearTimeout(idle);
  idle = setTimeout(() => { void ctx?.close(); ctx = null; }, 8000);
  return ctx;
}

/** Laleye dokununca: ağacın kendi makamından tek tel sesi */
export function chime(species: Species, degree: number, gain = 0.4) {
  const c = voice();
  const key = `${species}${degree}`;
  let b = made.get(key);
  if (!b) {
    const d = pluck(c.sampleRate, 293.66 * ratio(MAKAMS[species], degree), 2, 0.55);
    b = c.createBuffer(1, d.length, c.sampleRate);
    b.copyToChannel(d, 0);
    made.set(key, b);
  }
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = b;
  g.gain.value = gain;
  s.connect(g).connect(c.destination);
  s.start();
}
