import type { Species } from '../engine/persona';
import { compose, MAKAMS, ratio } from './makam';

/** Karar perdesi: sol */
const BASE = 196;
const BEAT = 60 / 63;

/** Telli çalgı sesi (Karplus-Strong). Hazır kayıt yok, her perde cihazda hesaplanır. */
export function pluck(rate: number, freq: number, seconds: number, bright = 0.5): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(rate * seconds));
  const period = rate / freq;
  const n = Math.floor(period - 0.5);
  // Kesirli gecikme: mikrotonal perdeler yuvarlanıp bozulmasın
  const frac = period - 0.5 - n;
  const line = new Float32Array(n + 2);
  let prev = 0, x = 1;
  for (let i = 0; i < n; i++) {
    x = (x * 16807) % 2147483647;
    const noise = (x / 2147483647) * 2 - 1;
    prev += (noise - prev) * bright;
    // Mızrabın tele değdiği yer
    line[i] = prev * (1 - 0.85 * Math.cos((2 * Math.PI * i) / n * 5) * 0.3);
  }
  const decay = Math.pow(0.001, 1 / (freq * seconds * 1.05));
  const len = n + 1;
  line[n] = line[0];
  let p = 0, last = 0;
  for (let i = 0; i < out.length; i++) {
    const a = line[p], b = line[(p + 1) % len];
    // len = n + 1 gecikme; ara değerleme (1 - frac) kadar erkenden okur
    const s = b + (a - b) * frac;
    const v = (s + last) * 0.5 * decay;
    last = s;
    out[i] = a;
    line[p] = v;
    p = (p + 1) % len;
  }
  const fade = Math.min(out.length, Math.floor(rate * 0.08));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

export interface TuneOpts {
  seed: number;
  species: Species;
  growth: number;
  /** Geçilen sağlık eşiği sayısı: her birkaç eşikte ezgiye bir çalgı katılır */
  layers: number;
  onNote?: (vel: number) => void;
}

export function startTune(o: TuneOpts): () => void {
  const ctx = new AudioContext();
  void ctx.resume();
  const m = MAKAMS[o.species];
  const tune = compose(o.seed, o.species, o.growth);
  const hz = (deg: number) => BASE * ratio(m, deg);

  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 1.2);
  const limit = ctx.createDynamicsCompressor();
  out.connect(limit).connect(ctx.destination);

  // Taş avlu yankısı
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8);
  }
  const verb = ctx.createConvolver();
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  verb.connect(wet).connect(out);
  const bus = ctx.createGain();
  bus.connect(out);
  bus.connect(verb);

  const cache = new Map<string, AudioBuffer>();
  const string = (deg: number, oct: number, sec: number, bright: number) => {
    const key = `${deg}:${oct}`;
    let b = cache.get(key);
    if (!b) {
      const data = pluck(ctx.sampleRate, hz(deg) * oct, sec, bright);
      b = ctx.createBuffer(1, data.length, ctx.sampleRate);
      b.copyToChannel(data, 0);
      cache.set(key, b);
    }
    return b;
  };
  const play = (b: AudioBuffer, at: number, gain: number) => {
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    s.buffer = b;
    g.gain.value = gain;
    s.connect(g).connect(bus);
    s.start(at);
  };

  // Dem: neyin altta tuttuğu karar ve güçlü
  if (o.layers >= 1) {
    for (const [f, v] of [[BASE / 2, 0.05], [BASE, 0.022], [hz(m.guclu) / 2, 0.02]] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = v;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + f / 6000;
      const depth = ctx.createGain();
      depth.gain.value = v * 0.45;
      lfo.connect(depth).connect(g.gain);
      osc.connect(g).connect(bus);
      osc.start();
      lfo.start();
    }
  }

  const ney = (deg: number, at: number, len: number, gain: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + Math.min(0.22, len * 0.3));
    g.gain.setValueAtTime(gain, at + len * 0.7);
    g.gain.linearRampToValueAtTime(0, at + len);
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.6;
    const dep = ctx.createGain();
    dep.gain.setValueAtTime(0, at);
    dep.gain.linearRampToValueAtTime(5, at + len);
    vib.connect(dep);
    for (const [k, v] of [[1, 1], [2, 0.22], [3, 0.1]]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = hz(deg) * k;
      dep.connect(osc.detune);
      const h = ctx.createGain();
      h.gain.value = v;
      osc.connect(h).connect(g);
      osc.start(at);
      osc.stop(at + len + 0.05);
    }
    g.connect(bus);
    vib.start(at);
    vib.stop(at + len + 0.05);
  };

  const bendir = (at: number, gain: number) => {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(120, at);
    osc.frequency.exponentialRampToValueAtTime(58, at + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0008, at + 0.45);
    osc.connect(g).connect(bus);
    osc.start(at);
    osc.stop(at + 0.5);
  };

  const timers = new Set<ReturnType<typeof setTimeout>>();
  const t0 = ctx.currentTime + 0.35;
  let i = 0, pass = 0, bar = 0;
  const pump = () => {
    // Arka plandaki sekmede zamanlayıcı seyrelir, o yüzden önden çok çal
    const until = ctx.currentTime + (document.hidden ? 3 : 0.8);
    for (;;) {
      const n = tune.notes[i];
      const at = t0 + (pass * (tune.beats + 4) + n.at) * BEAT;
      if (at > until) break;
      if (at >= ctx.currentTime - 0.05) {
        play(string(n.degree, 1, 2.6, 0.5), at, 0.5 * n.vel);
        // İkinci dönüşte bir çarpma sesi ve üst sekizli
        if (pass % 2 && n.len >= 2) play(string(n.degree, 2, 1.6, 0.4), at + BEAT / 2, 0.16);
        if (o.layers >= 8 && pass % 2 && n.len >= 1) ney(n.degree, at, n.len * BEAT * 0.98, 0.06);
        if (o.onNote) {
          const id = setTimeout(() => { timers.delete(id); o.onNote!(n.vel); }, Math.max(0, (at - ctx.currentTime) * 1000));
          timers.add(id);
        }
      }
      if (++i === tune.notes.length) { i = 0; pass++; }
    }
    for (;;) {
      const at = t0 + bar * 4 * BEAT;
      if (at > until) break;
      if (at >= ctx.currentTime - 0.05) {
        if (o.layers >= 5) play(string(bar % 4 === 2 ? m.guclu : 0, 0.5, 3.4, 0.3), at, 0.34);
        if (o.layers >= 11) { bendir(at, 0.3); bendir(at + 2.5 * BEAT, 0.12); bendir(at + 3 * BEAT, 0.18); }
      }
      bar++;
    }
  };
  pump();
  const id = setInterval(pump, 250);
  return () => {
    clearInterval(id);
    timers.forEach(clearTimeout);
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
    setTimeout(() => void ctx.close(), 900);
  };
}
