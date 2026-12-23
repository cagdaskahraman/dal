import type { Season, Sky, SkyTone } from '../engine/sky';
import { rng } from '../engine/rng';
import { INK } from './draw';

type Ctx = CanvasRenderingContext2D;

/** Yukarıdan ufka dört düz bant. Üst bant beyaz yazıyı taşıyacak kadar koyudur. */
const BANDS: Record<SkyTone, [string, string, string, string]> = {
  gece: ['#0c1a50', '#0f2162', '#132a78', '#18338d'],
  safak: ['#1b3792', '#4a479c', '#955790', '#dd7f69'],
  gunduz: ['#1c3fa3', '#224bae', '#2a5bba', '#3570c6'],
  gurup: ['#152a7c', '#432f84', '#8f3b73', '#d6503f'],
};
export const topColor = (t: SkyTone) => BANDS[t][0];

/** Bant sınırı: İznik tabaklarının kenarındaki dalga dizisi */
function scallop(c: Ctx, w: number, y: number, h: number, r: number, off: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-r * 2, h);
  c.lineTo(-r * 2 + off, y);
  for (let x = -r * 2 + off; x < w + r * 2; x += r * 2) c.quadraticCurveTo(x + r, y - r * 0.62, x + r * 2, y);
  c.lineTo(w + r * 2, h);
  c.closePath();
  c.fill();
}

function star(c: Ctx, x: number, y: number, s: number) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, q = i % 2 ? s * 0.36 : s;
    c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
  }
  c.closePath();
  c.fill();
}

function sun(c: Ctx, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = INK.deep;
  c.lineWidth = Math.max(1, s * 0.06);
  c.lineJoin = 'round';
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.fillStyle = i % 2 ? INK.white : INK.turqLight;
    c.beginPath();
    c.moveTo(-s * 0.2, -s * 0.52);
    c.quadraticCurveTo(-s * 0.16, -s * 0.85, i % 2 ? 0 : s * 0.12, -s * (i % 2 ? 1.12 : 0.98));
    c.quadraticCurveTo(s * 0.2, -s * 0.8, s * 0.2, -s * 0.52);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.fillStyle = INK.coral;
  c.beginPath();
  c.arc(0, 0, s * 0.56, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Gerçek evresiyle ay. Aydınlık yüz büyürken sağdadır. */
function moon(c: Ctx, x: number, y: number, s: number, phase: number) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#23409c';
  c.beginPath();
  c.arc(0, 0, s, 0, Math.PI * 2);
  c.fill();
  const lit = (1 - Math.cos(phase * Math.PI * 2)) / 2;
  if (lit > 0.02) {
    if (phase > 0.5) c.scale(-1, 1);
    const k = Math.cos(phase * Math.PI * 2);
    c.fillStyle = INK.white;
    c.beginPath();
    c.arc(0, 0, s, -Math.PI / 2, Math.PI / 2);
    // Gölge sınırı: hilalde sağa, şişkin ayda sola bombeli
    c.ellipse(0, 0, Math.abs(k) * s, s, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    c.fill();
  }
  c.restore();
}

export interface SkyOpts { seed: number; stars: number; hour: number }

/** Güneş ya da ayın yeri ve yıldızlar. Çizim de dokunma da buradan okur. */
export function skyMap(w: number, h: number, sky: Sky, o: SkyOpts) {
  const size = Math.max(17, Math.min(w, h) * 0.058);
  const night = sky.tone === 'gece';
  // Güneş öğlene doğru yükselir
  const u = Math.min(1, Math.max(0, (o.hour - sky.sunrise) / (sky.sunset - sky.sunrise)));
  const orb = { x: w * 0.83, y: h * (night ? 0.27 : 0.6 - 0.32 * Math.sin(Math.PI * u)), size };
  const stars: { x: number; y: number; k: number; i: number }[] = [];
  if (night) {
    const q = rng(o.seed ^ 0x9e11);
    for (let i = 0; i < Math.min(o.stars, 120); i++) {
      const sx = q(), sy = q(), k = q();
      // Üstteki yazının ve ayın üstüne yıldız gelmesin
      const top = sx < 0.72 ? 0.3 : 0.2;
      const yy = top + sy * (0.8 - top);
      if (Math.hypot((sx - 0.83) * w, (yy - 0.27) * h) < size * 1.7) continue;
      stars.push({ x: sx * w, y: yy * h, k, i });
    }
  }
  return { night, orb, stars };
}

export function drawSky(c: Ctx, w: number, h: number, sky: Sky, o: SkyOpts) {
  const b = BANDS[sky.tone];
  c.fillStyle = b[0];
  c.fillRect(0, 0, w, h);
  const r = Math.max(16, Math.min(w, h) * 0.062);
  scallop(c, w, h * 0.5, h, r, 0, b[1]);
  scallop(c, w, h * 0.65, h, r, r, b[2]);
  scallop(c, w, h * 0.785, h, r, 0, b[3]);

  const { night, orb, stars } = skyMap(w, h, sky, o);
  for (const t of stars) {
    c.fillStyle = t.k > 0.8 ? INK.turqLight : INK.white;
    star(c, t.x, t.y, Math.max(2.2, orb.size * (0.09 + t.k * 0.1)));
  }
  if (night) moon(c, orb.x, orb.y, orb.size, sky.moon);
  else sun(c, orb.x, orb.y, orb.size * 0.95);
}

/** Mevsimin yere bıraktığı iz. Ağacın toprağı çizildikten sonra çağrılır. */
export function drawGround(c: Ctx, w: number, ground: number, h: number, season: Season, seed: number) {
  const r = rng(seed ^ 0x4c1);
  const u = Math.max(5, h * 0.014);
  if (season === 'kis') {
    c.fillStyle = INK.white;
    c.strokeStyle = INK.turqLight;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(0, ground + u * 0.25);
    c.lineTo(0, ground - u * 0.7);
    for (let x = 0; x < w;) {
      const step = u * (4 + r() * 5);
      c.quadraticCurveTo(x + step / 2, ground - u * (1.4 + r() * 1.5), x + step, ground - u * 0.7);
      x += step;
    }
    c.lineTo(w * 1.1, ground + u * 0.25);
    for (let x = w; x > 0; x -= u * 5) c.quadraticCurveTo(x - u * 2.5, ground + u * 0.95, x - u * 5, ground + u * 0.25);
    c.fill();
    return;
  }
  const n = Math.round(w / 26);
  for (let i = 0; i < n; i++) {
    const x = ((i + r()) / n) * w;
    const s = u * (0.5 + r() * 0.35);
    if (season === 'sonbahar') {
      c.save();
      c.translate(x, ground - s * 0.2);
      c.rotate(r() * 6.28);
      c.fillStyle = r() > 0.5 ? INK.coral : INK.turqLight;
      c.strokeStyle = INK.deep;
      c.lineWidth = 0.8;
      c.beginPath();
      c.ellipse(0, 0, s * 1.3, s * 0.55, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    } else {
      // Çimen; baharda uçlarında küçük papatyalar
      const tall = s * (2 + r() * 1.6);
      c.strokeStyle = INK.leaf;
      c.lineWidth = Math.max(1, s * 0.3);
      c.lineCap = 'round';
      for (const a of [-0.4, 0, 0.4]) {
        c.beginPath();
        c.moveTo(x, ground);
        c.quadraticCurveTo(x + a * s, ground - tall * 0.6, x + a * tall, ground - tall);
        c.stroke();
      }
      if (season === 'ilkbahar' && i % 2) {
        c.fillStyle = INK.white;
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.arc(x + Math.sin(k * 1.257) * s * 0.7, ground - tall - Math.cos(k * 1.257) * s * 0.7, s * 0.48, 0, 6.3);
          c.fill();
        }
        c.fillStyle = INK.coral;
        c.beginPath();
        c.arc(x, ground - tall, s * 0.42, 0, 6.3);
        c.fill();
      }
    }
  }
}
