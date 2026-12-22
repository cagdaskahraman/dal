import type { Species } from '../engine/persona';
import type { Season } from '../engine/sky';
import { drawGround } from './sky';
import { generate, openSlots, pickFruits, shown, SPEC, type TreeShape } from './generate';

export const INK = {
  cobalt: '#1c3fa3', deep: '#10246b', night: '#0c1a50', white: '#fbfdfc', turq: '#2fb1ae', turqLight: '#8fdcd3',
  coral: '#e2452f', emerald: '#1d8a63', leaf: '#46b98a', smoke: '#9fb0cf',
};

export interface TreeOpts {
  seed: number;
  species: Species;
  growth: number;
  count: number;
  fruits: number;
  knots: number;
  tulips: number;
  /** Ağacın kaplayabileceği yükseklik oranı: üstteki yazıya yer bırakır */
  room?: number;
  season?: Season;
  /** 0-1: açılış canlandırması */
  reveal: number;
}

type Ctx = CanvasRenderingContext2D;

function blossom(c: Ctx, x: number, y: number, s: number, rot: number, petal: string, core: string, n = 5) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = petal;
  c.strokeStyle = INK.deep;
  c.lineWidth = Math.max(0.5, s * 0.09);
  for (let i = 0; i < n; i++) {
    c.rotate((Math.PI * 2) / n);
    c.beginPath();
    c.ellipse(0, -s * 0.52, s * 0.36, s * 0.46, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = core;
  c.beginPath();
  c.arc(0, 0, s * 0.27, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function leaf(c: Ctx, x: number, y: number, len: number, wid: number, a: number, fill: string, vein: string | null) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(wid, -len * 0.3, wid * 0.8, -len * 0.75, 0, -len);
  c.bezierCurveTo(-wid * 0.8, -len * 0.75, -wid, -len * 0.3, 0, 0);
  c.fillStyle = fill;
  c.fill();
  if (vein) {
    c.strokeStyle = vein;
    c.lineWidth = Math.max(0.5, len * 0.05);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -len * 0.8);
    c.stroke();
  }
  c.restore();
}

/** Çınar yaprağı: beş dilim */
function palmate(c: Ctx, x: number, y: number, s: number, a: number, fill: string) {
  for (let i = -2; i <= 2; i++) leaf(c, x, y, s * (1.05 - Math.abs(i) * 0.17), s * 0.27, a + i * 0.6, fill, INK.deep);
}

function pomegranate(c: Ctx, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = INK.deep;
  c.lineWidth = Math.max(0.7, s * 0.09);
  c.fillStyle = INK.coral;
  c.beginPath();
  c.arc(0, s * 0.6, s * 0.72, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  for (let i = -1; i <= 1; i++) {
    c.moveTo(i * s * 0.18, s * 1.28);
    c.lineTo(i * s * 0.32, s * 1.62);
  }
  c.stroke();
  c.fillStyle = INK.white;
  for (const [dx, dy] of [[0, 0.42], [-0.26, 0.66], [0.26, 0.66], [0, 0.88]]) {
    c.beginPath();
    c.arc(dx * s, dy * s, s * 0.12, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function tulip(c: Ctx, x: number, y: number, h: number, lean: number, fill: string) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = INK.leaf;
  c.lineWidth = Math.max(1.2, h * 0.035);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(lean * 0.2, -h * 0.4, lean, -h * 0.66);
  c.stroke();
  leaf(c, 0, 0, h * 0.62, h * 0.07, -0.42, INK.leaf, null);
  leaf(c, 0, 0, h * 0.5, h * 0.07, 0.5, INK.leaf, null);
  c.translate(lean, -h * 0.62);
  c.rotate(lean / h);
  c.strokeStyle = INK.deep;
  c.lineWidth = Math.max(0.6, h * 0.014);
  c.fillStyle = fill;
  // İznik lalesi: ince belli, sivri uçlu
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(s * h * 0.15, -h * 0.02, s * h * 0.1, -h * 0.2, s * h * 0.13, -h * 0.38);
    c.bezierCurveTo(s * h * 0.03, -h * 0.28, 0, -h * 0.2, 0, 0);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(h * 0.08, -h * 0.1, h * 0.05, -h * 0.24, 0, -h * 0.36);
  c.bezierCurveTo(-h * 0.05, -h * 0.24, -h * 0.08, -h * 0.1, 0, 0);
  c.fill();
  c.stroke();
  c.restore();
}

function limb(c: Ctx, pts: [number, number][], frac: number, w0: number, w1: number, px: (p: [number, number]) => [number, number]) {
  const n = pts.length - 1;
  const f = Math.max(0.02, frac) * n;
  const list: [number, number][] = [];
  for (let i = 0; i <= Math.floor(f); i++) list.push(px(pts[i]));
  const i = Math.floor(f);
  if (i < n) {
    const q = f - i;
    list.push(px([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q]));
  }
  if (list.length < 2) return;
  const L: [number, number][] = [];
  const R: [number, number][] = [];
  for (let k = 0; k < list.length; k++) {
    const a = list[Math.max(0, k - 1)];
    const b = list[Math.min(list.length - 1, k + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const m = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (k / (list.length - 1))) / 2;
    L.push([list[k][0] - (dy / m) * w, list[k][1] + (dx / m) * w]);
    R.push([list[k][0] + (dy / m) * w, list[k][1] - (dx / m) * w]);
  }
  const smooth = (p: [number, number][]) => {
    for (let k = 1; k < p.length - 1; k++) c.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2);
    c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
  };
  c.beginPath();
  c.moveTo(L[0][0], L[0][1]);
  smooth(L);
  R.reverse();
  c.lineTo(R[0][0], R[0][1]);
  smooth(R);
  c.closePath();
}

const TULIP_FILL = [INK.coral, INK.white, INK.turqLight];

/** Ağaç birimlerinden sahne pikseline geçiş */
export function layout(shape: TreeShape, w: number, h: number, g: number, room = 0.8) {
  const ground = h * 0.9;
  const full = Math.min((h * room) / shape.top, (w * 0.47) / shape.half);
  const scale = full * (0.4 + 0.6 * Math.pow(g, 0.8));
  const cx = w / 2;
  const px = ([x, y]: [number, number]): [number, number] => [cx + x * scale, ground - y * scale];
  return { ground, scale, cx, px };
}

/** Kuşların konacağı dallar: görünen, birbirinden uzak yerler. Fidan küçükse toprağa konarlar. */
export function perches(shape: TreeShape, w: number, h: number, g: number, room: number | undefined, n: number): { x: number; y: number; flip: boolean }[] {
  const { px, ground, cx } = layout(shape, w, h, g, room);
  const out: { x: number; y: number; flip: boolean }[] = [];
  const gap = Math.min(w, h) * 0.15;
  for (const b of shape.branches.filter((k) => k.depth === 1 && shown(k, g) >= 1).sort((a, k) => a.t - k.t)) {
    if (out.length >= n) return out;
    const [x, y] = px(b.pts[Math.round((b.pts.length - 1) * 0.72)]);
    if (x < w * 0.1 || x > w * 0.9 || y > ground - h * 0.1 || out.some((o) => Math.hypot(o.x - x, o.y - y) < gap)) continue;
    out.push({ x, y, flip: x > cx });
  }
  for (let i = 0; out.length < n; i++) out.push({ x: cx + (i % 2 ? 1 : -1) * w * (0.2 + Math.floor(i / 2) * 0.13), y: ground, flip: i % 2 === 0 });
  return out;
}

export function drawTree(c: Ctx, w: number, h: number, o: TreeOpts, shape: TreeShape = generate(o.seed, o.species)) {
  const spec = SPEC[o.species];
  const g = o.growth * (0.55 + 0.45 * o.reveal);
  const { ground, scale, cx, px } = layout(shape, w, h, g, o.room);
  const thick = 0.5 + 0.5 * g;

  // Toprak: iki sıra dalga
  c.fillStyle = INK.deep;
  c.fillRect(0, ground, w, h - ground);
  c.strokeStyle = INK.turq;
  c.lineWidth = Math.max(1.5, w * 0.005);
  c.beginPath();
  c.moveTo(0, ground);
  c.lineTo(w, ground);
  c.stroke();
  if (o.season) drawGround(c, w, ground, h, o.season, o.seed);

  const frac = shape.branches.map((b) => shown(b, g));

  // Dallar: önce koyu dış çizgi, sonra dolgu. Böylece kesişimler tek parça görünür.
  for (const pass of [0, 1]) {
    for (let d = 3; d >= 0; d--) {
      shape.branches.forEach((b, i) => {
        if (b.depth !== d || frac[i] <= 0) return;
        const w0 = Math.max(1.3, b.w * scale * thick);
        limb(c, b.pts, frac[i], w0, Math.max(1, w0 * (d === 0 ? 0.42 : 0.4)), px);
        if (pass === 0) {
          c.strokeStyle = INK.deep;
          c.lineWidth = Math.max(1.4, scale * 0.009);
          c.lineJoin = 'round';
          c.stroke();
        } else {
          c.fillStyle = INK.turqLight;
          c.fill();
        }
      });
    }
  }

  // Budaklar: kaçamakların izi. Gövde etrafında büyür, yok olmaz.
  const trunk = shape.branches[0].pts;
  for (let i = 0; i < Math.min(o.knots, 6); i++) {
    const p = trunk[1 + (i % 5)];
    const [x, y] = px([p[0], p[1] - 0.02 + Math.floor(i / 5) * 0.03]);
    const s = Math.max(2.4, 0.017 * scale * thick);
    c.fillStyle = INK.deep;
    c.beginPath();
    c.ellipse(x, y, s, s * 1.35, 0.2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK.turq;
    c.lineWidth = Math.max(0.8, s * 0.22);
    c.beginPath();
    c.ellipse(x, y, s * 0.5, s * 0.75, 0.2, 0, Math.PI * 2);
    c.stroke();
  }

  // Yapraklar ve çiçekler: her biri içilmemiş dallar
  const n = Math.round(o.count * o.reveal);
  const base = Math.max(4.2, Math.min(11, scale * 0.024)) * (1.5 - 0.58 * g);
  const spots: { x: number; y: number; r: number }[] = [];
  // Seçim sırası s.k'ye bağlı olduğundan renk ve boy için ayrı bir sayı türet
  const picked = openSlots(shape, g).slice(0, n).sort((a, b) => b.y - a.y);
  for (const slot of picked) {
    const s = { ...slot, k: (slot.k * 97.13 + slot.t * 31.7) % 1 };
    const [x, y] = px([s.x, s.y]);
    const size = base * (0.8 + s.k * 0.45);
    if (spec.unit === 'cicek') {
      if (s.k < 0.42) leaf(c, x, y, size * 1.75, size * 0.42, s.a + 0.9, INK.leaf, null);
      const petal = o.species === 'nar' ? (s.k > 0.72 ? INK.coral : INK.white) : o.species === 'badem' ? (s.k > 0.8 ? INK.turqLight : INK.white) : INK.white;
      blossom(c, x + Math.sin(s.a) * size * 0.4, y - Math.cos(s.a) * size * 0.4, size, s.k * 6.28, petal, petal === INK.coral ? INK.white : INK.coral, o.species === 'nar' ? 6 : 5);
    } else if (o.species === 'cinar') {
      palmate(c, x, y, size * 1.7, s.a, s.k > 0.8 ? INK.white : s.k > 0.35 ? INK.leaf : INK.turq);
    } else if (o.species === 'zeytin') {
      leaf(c, x, y, size * 2.3, size * 0.46, s.a, s.k > 0.62 ? INK.white : INK.leaf, INK.deep);
    } else if (o.species === 'sogut') {
      leaf(c, x, y, size * 2.5, size * 0.36, s.a * 0.5 + Math.PI * (s.a > 0 ? 0.55 : -0.55), s.k > 0.75 ? INK.white : INK.leaf, null);
    } else {
      leaf(c, x, y, size * 2.2, size * 0.55, s.a * 0.75, s.k > 0.86 ? INK.white : s.k > 0.4 ? INK.leaf : INK.turq, INK.deep);
    }
    if (s.y > 0.25) spots.push({ x, y, r: (slot.k * 613.7 + slot.t * 17.9) % 1 });
  }

  // Çenek yaprakları: ilk çiçek açana kadar fidan boş kalmasın
  if (o.count < 3 && g < 0.4) {
    const [x, y] = px(trunk[7]);
    leaf(c, x, y, base * 2.6, base * 0.8, -0.95, INK.leaf, INK.deep);
    leaf(c, x, y, base * 2.6, base * 0.8, 0.95, INK.leaf, INK.deep);
  }

  // Meyveler: atlatılan krizler
  const fr = Math.min(Math.round(o.fruits * o.reveal), 30);
  for (const f of pickFruits(spots, fr, base * 2.6)) pomegranate(c, f.x, f.y, base * 1.25);

  // Laleler: geçilen sağlık eşikleri
  const T = Math.round(o.tulips * o.reveal);
  for (let i = 0; i < T; i++) {
    const side = i % 2 ? 1 : -1;
    const step = Math.floor(i / 2);
    const x = cx + side * (w * 0.085 + step * w * 0.053);
    if (x < 6 || x > w - 6) continue;
    const th = Math.min(h * 0.12, w * 0.17) * (0.8 + ((i * 37) % 10) / 34);
    tulip(c, x, ground + 1, th, side * (2 + (i % 3) * 2), TULIP_FILL[i % 3]);
  }
}
