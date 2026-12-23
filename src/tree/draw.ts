import type { Species } from '../engine/persona';
import type { Season } from '../engine/sky';
import { drawGround } from './sky';
import { generate, openSlots, pickFruits, shown, SPEC, type TreeShape } from './generate';
import type { Pose } from './sway';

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
export interface Perch { x: number; y: number; flip: boolean; /** Kuşun durduğu dal; -1: toprak */ branch: number }
export const PERCH_U = 0.72;
export function perches(shape: TreeShape, w: number, h: number, g: number, room: number | undefined, n: number): Perch[] {
  const { px, ground, cx } = layout(shape, w, h, g, room);
  const out: Perch[] = [];
  const gap = Math.min(w, h) * 0.15;
  const order = shape.branches.map((b, i) => ({ b, i })).filter(({ b }) => b.depth === 1 && shown(b, g) >= 1).sort((a, k) => a.b.t - k.b.t);
  for (const { b, i } of order) {
    if (out.length >= n) return out;
    const [x, y] = px(b.pts[Math.round((b.pts.length - 1) * PERCH_U)]);
    if (x < w * 0.1 || x > w * 0.9 || y > ground - h * 0.1 || out.some((o) => Math.hypot(o.x - x, o.y - y) < gap)) continue;
    out.push({ x, y, flip: x > cx, branch: i });
  }
  for (let i = 0; out.length < n; i++) out.push({ x: cx + (i % 2 ? 1 : -1) * w * (0.2 + Math.floor(i / 2) * 0.13), y: ground, flip: i % 2 === 0, branch: -1 });
  return out;
}

interface Stamp { img: HTMLCanvasElement; ax: number; ay: number; k: number }
/** Bir çiçek ya da yaprak: hangi dalda, dalın neresinde, hangi damgayla */
interface Unit { branch: number; u: number; ox: number; oy: number; a: number; size: number; stamp: Stamp; under?: Stamp; spin: number; /** Kaçıncı açan */ order: number }
export interface TulipSpot { x: number; h: number; lean: number; fill: string }

/** Çizimin önceden hesaplanan kısmı: canlandırmada her karede yeniden kurulmaz. */
export interface Plan {
  w: number; h: number; o: TreeOpts; shape: TreeShape;
  ground: number; scale: number; cx: number; g: number; base: number;
  frac: number[]; units: Unit[]; fruits: { unit: number }[]; tulips: TulipSpot[];
  px: (p: [number, number]) => [number, number];
}

/** Çiçeği bir kez çizip damga gibi basar: bin çiçekli ağaç da akıcı esner. */
function stamp(size: number, dpr: number, w: number, up: number, down: number, paint: (c: Ctx) => void): Stamp {
  const img = document.createElement('canvas');
  img.width = Math.ceil(w * 2 * dpr);
  img.height = Math.ceil((up + down) * dpr);
  const c = img.getContext('2d')!;
  c.scale(dpr, dpr);
  c.translate(w, up);
  paint(c);
  return { img, ax: w * dpr, ay: up * dpr, k: 1 / (dpr * size) };
}

export function planTree(w: number, h: number, o: TreeOpts, shape: TreeShape = generate(o.seed, o.species), dpr = 2): Plan {
  const spec = SPEC[o.species];
  const g = o.growth * (0.55 + 0.45 * o.reveal);
  const { ground, scale, cx, px } = layout(shape, w, h, g, o.room);
  const base = Math.max(4.2, Math.min(11, scale * 0.024)) * (1.5 - 0.58 * g);
  const S = base * 1.25;
  const made = new Map<string, Stamp>();
  const get = (key: string, make: () => Stamp) => made.get(key) ?? (made.set(key, make()), made.get(key)!);
  const leafStamp = (len: number, wid: number, fill: string, vein: string | null) =>
    get(`y${fill}`, () => stamp(S, dpr, S * wid + 2, S * len + 2, 2, (c) => leaf(c, 0, 0, S * len, S * wid, 0, fill, vein)));
  const n = Math.round(o.count * o.reveal);
  const units: Unit[] = openSlots(shape, g).slice(0, n).map((slot, order) => {
    // Seçim sırası s.k'ye bağlı olduğundan renk ve boy için ayrı bir sayı türet
    const k = (slot.k * 97.13 + slot.t * 31.7) % 1;
    const size = base * (0.8 + k * 0.45);
    const at = { branch: slot.branch, u: slot.u, size, order, ox: 0, oy: 0, spin: 0 };
    if (spec.unit === 'cicek') {
      const petal = o.species === 'nar' ? (k > 0.72 ? INK.coral : INK.white) : o.species === 'badem' ? (k > 0.8 ? INK.turqLight : INK.white) : INK.white;
      return {
        ...at, a: slot.a, oy: 0.4, spin: k * 6.28,
        under: k < 0.42 ? leafStamp(1.75, 0.42, INK.leaf, null) : undefined,
        stamp: get(`c${petal}`, () => stamp(S, dpr, S * 1.1, S * 1.1, S * 1.1, (c) => blossom(c, 0, 0, S, 0, petal, petal === INK.coral ? INK.white : INK.coral, o.species === 'nar' ? 6 : 5))),
      };
    }
    if (o.species === 'cinar') {
      const fill = k > 0.8 ? INK.white : k > 0.35 ? INK.leaf : INK.turq;
      return { ...at, a: slot.a, stamp: get(`p${fill}`, () => stamp(S, dpr, S * 2, S * 2, S * 1.4, (c) => palmate(c, 0, 0, S * 1.7, 0, fill))) };
    }
    if (o.species === 'zeytin') return { ...at, a: slot.a, stamp: leafStamp(2.3, 0.46, k > 0.62 ? INK.white : INK.leaf, INK.deep) };
    if (o.species === 'sogut') return { ...at, a: slot.a * 0.5 + Math.PI * (slot.a > 0 ? 0.55 : -0.55), stamp: leafStamp(2.5, 0.36, k > 0.75 ? INK.white : INK.leaf, null) };
    return { ...at, a: slot.a * 0.75, stamp: leafStamp(2.2, 0.55, k > 0.86 ? INK.white : k > 0.4 ? INK.leaf : INK.turq, INK.deep) };
  });

  // Meyveler: atlatılan krizler. Yerleri esnemeye değil, ağacın durduğu hâle göre seçilir.
  const rest = openSlots(shape, g).slice(0, n);
  const spots = rest.map((s, unit) => ({ ...s, unit })).filter((s) => s.y > 0.25).sort((a, b) => b.y - a.y).map((s) => {
    const [x, y] = px([s.x, s.y]);
    return { x, y, r: (s.k * 613.7 + s.t * 17.9) % 1, unit: s.unit };
  });
  const fruits = pickFruits(spots, Math.min(Math.round(o.fruits * o.reveal), 30), base * 2.6).map(({ unit }) => ({ unit }));

  const yOf = new Map(rest.map((s, i) => [i, s.y]));
  const byHeight = units.map((x, i) => ({ x, i })).sort((a, b) => yOf.get(b.i)! - yOf.get(a.i)!);
  const where = new Map(byHeight.map((b, i) => [b.i, i]));

  const tulips: TulipSpot[] = [];
  for (let i = 0; i < Math.round(o.tulips * o.reveal); i++) {
    const side = i % 2 ? 1 : -1;
    const x = cx + side * (w * 0.085 + Math.floor(i / 2) * w * 0.053);
    if (x < 6 || x > w - 6) continue;
    tulips.push({ x, h: Math.min(h * 0.12, w * 0.17) * (0.8 + ((i * 37) % 10) / 34), lean: side * (2 + (i % 3) * 2), fill: TULIP_FILL[i % 3] });
  }
  return { w, h, o, shape, ground, scale, cx, g, base, px, frac: shape.branches.map((b) => shown(b, g)), units: byHeight.map((b) => b.x), fruits: fruits.map((f) => ({ unit: where.get(f.unit)! })), tulips };
}

/** Dal üstündeki noktanın o anki yeri ve dönüşü */
export function onBranch(plan: Plan, pose: Pose | null, branch: number, u: number): [number, number, number] {
  const pts = pose ? pose.pts[branch] : plan.shape.branches[branch].pts;
  const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), q = f - i;
  const [x, y] = plan.px([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q]);
  return [x, y, pose ? pose.turn[branch] + pose.bend[branch] * u : 0];
}

export function fruitAt(plan: Plan, pose: Pose | null, i: number): [number, number] {
  const f = plan.units[plan.fruits[i].unit];
  const [x, y] = onBranch(plan, pose, f.branch, f.u);
  return [x, y];
}

export function knotAt(plan: Plan, pose: Pose | null, i: number): [number, number] {
  const p = (pose ? pose.pts[0] : plan.shape.branches[0].pts)[1 + (i % 5)];
  return plan.px([p[0], p[1] - 0.02 + Math.floor(i / 5) * 0.03]);
}

export function paintTree(c: Ctx, plan: Plan, pose: Pose | null = null) {
  const { w, h, o, shape, ground, scale, g, base, frac, px } = plan;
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

  // Dallar: önce koyu dış çizgi, sonra dolgu. Böylece kesişimler tek parça görünür.
  for (const pass of [0, 1]) {
    for (let d = 3; d >= 0; d--) {
      shape.branches.forEach((b, i) => {
        if (b.depth !== d || frac[i] <= 0) return;
        const w0 = Math.max(1.3, b.w * scale * thick);
        limb(c, pose ? pose.pts[i] : b.pts, frac[i], w0, Math.max(1, w0 * (d === 0 ? 0.42 : 0.4)), px);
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
  for (let i = 0; i < Math.min(o.knots, 6); i++) {
    const [x, y] = knotAt(plan, pose, i);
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
  const m = c.getTransform();
  const put = (s: Stamp, x: number, y: number, a: number, size: number) => {
    const k = s.k * size * m.a, co = Math.cos(a) * k, si = Math.sin(a) * k;
    c.setTransform(co, si, -si, co, m.a * x + m.e, m.a * y + m.f);
    c.drawImage(s.img, -s.ax, -s.ay);
  };
  for (const s of plan.units) {
    const [x, y, turn] = onBranch(plan, pose, s.branch, s.u);
    const a = s.a + turn;
    if (s.under) put(s.under, x, y, a + 0.9, s.size);
    put(s.stamp, x + Math.sin(a) * s.size * s.oy, y - Math.cos(a) * s.size * s.oy, s.oy ? s.spin + turn : a, s.size);
  }
  c.setTransform(m);

  // Çenek yaprakları: ilk çiçek açana kadar fidan boş kalmasın
  if (o.count < 3 && g < 0.4) {
    const [x, y, turn] = onBranch(plan, pose, 0, 0.7);
    leaf(c, x, y, base * 2.6, base * 0.8, turn - 0.95, INK.leaf, INK.deep);
    leaf(c, x, y, base * 2.6, base * 0.8, turn + 0.95, INK.leaf, INK.deep);
  }

  plan.fruits.forEach((_, i) => { const [x, y] = fruitAt(plan, pose, i); pomegranate(c, x, y, base * 1.25); });

  // Laleler: geçilen sağlık eşikleri
  plan.tulips.forEach((t, i) => tulip(c, t.x, ground + 1, t.h, t.lean + (pose ? pose.tulips[i] ?? 0 : 0) * t.h, t.fill));
}

export function drawTree(c: Ctx, w: number, h: number, o: TreeOpts, shape: TreeShape = generate(o.seed, o.species)) {
  paintTree(c, planTree(w, h, o, shape, c.getTransform().a));
}
