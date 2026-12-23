import { voice } from './chime';

const VOWELS: Record<string, [number, number]> = { a: [750, 1250], e: [530, 1850], ı: [420, 1350], i: [310, 2200], o: [500, 900], ö: [450, 1550], u: [330, 800], ü: [310, 1700], â: [700, 1500] };

/** Nareke: Karagözcünün dişinin arasındaki kamış düdük. Söz değil, ünlülerin ezgisi duyulur. */
export function mumble(text: string, who: 'sen' | 'efendi'): number {
  const c = voice();
  const out = c.createGain();
  out.gain.value = 0.32;
  out.connect(c.destination);
  const base = who === 'efendi' ? 178 : 262;
  let t = c.currentTime + 0.03, i = 0;
  for (const ch of text.toLocaleLowerCase('tr-TR')) {
    const f = VOWELS[ch];
    if (!f) { if (',.!?…:'.includes(ch)) t += 0.11; continue; }
    const len = 0.085 + (i % 4 === 3 ? 0.045 : 0);
    const o = c.createOscillator();
    o.type = 'sawtooth';
    const lift = 1 + Math.sin(i * 1.7) * 0.13 + (text.endsWith('?') ? i * 0.006 : -i * 0.003);
    o.frequency.setValueAtTime(base * lift * 1.06, t);
    o.frequency.linearRampToValueAtTime(base * lift * 0.94, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.6, t + 0.012);
    g.gain.setValueAtTime(0.6, t + len * 0.6);
    g.gain.linearRampToValueAtTime(0, t + len);
    for (const [fr, q, v] of [[f[0], 7, 1], [f[1], 9, 0.7], [2900, 5, 0.25]]) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = fr * (who === 'efendi' ? 0.92 : 1.08);
      b.Q.value = q;
      const m = c.createGain();
      m.gain.value = v;
      o.connect(b).connect(m).connect(g);
    }
    g.connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
    t += len + 0.018;
    i++;
  }
  return t - c.currentTime;
}

/** Tef vuruşu ve zilleri: kuklalar çarpışınca */
export function tef(power = 1) {
  const c = voice();
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(210, t);
  o.frequency.exponentialRampToValueAtTime(95, t + 0.09);
  g.gain.setValueAtTime(0.4 * power, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.22);
  const n = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.05));
  const s = c.createBufferSource(), hp = c.createBiquadFilter(), z = c.createGain();
  s.buffer = n;
  hp.type = 'highpass';
  hp.frequency.value = 6500;
  z.gain.value = 0.22 * power;
  s.connect(hp).connect(z).connect(c.destination);
  s.start(t);
}
