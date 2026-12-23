import { rng } from './rng';

/**
 * Ebru teknesi. Boyalar suyun üstünde birbirine karışmadan yüzen çokgenlerdir. Her el hareketi,
 * suyun tamamını taşıyan kapalı bir formüldür (Jaffer ve ark., "Mathematical Marbling").
 * Koordinatlar -1000..1000. Kayıtta çokgenler değil hareketler saklanır, desen onlardan yeniden kurulur.
 */
export type Op =
  /** Damla: renk, x, y, yarıçap */
  | ['d', number, number, number, number]
  /** Biz (iğne): uç genişliği, sonra yolun noktaları x0, y0, x1, y1... */
  | ['b', number, ...number[]]
  /** Tarak: geçtiği nokta, yön (derece), çekiş, diş aralığı */
  | ['t', number, number, number, number, number];

export interface Blob { c: number; p: Float64Array; n: number }
/** Kayıtta en çok bu kadar sayı. Binlerce desen bile cihazın yerini doldurmaz. */
export const MAX_SIZE = 3600;
const TAU = Math.PI * 2;

const ring = (x: number, y: number, r: number, step: number): Blob => {
  const n = Math.max(20, Math.ceil((TAU * r) / step));
  const p = new Float64Array(n * 4);
  for (let i = 0; i < n; i++) { p[i * 2] = x + Math.cos((i / n) * TAU) * r; p[i * 2 + 1] = y + Math.sin((i / n) * TAU) * r; }
  return { c: 0, p, n };
};

/** Noktayı yerinde taşır */
type Move = (p: Float64Array, i: number) => void;

/** Damla büyüyünce çevresindeki her şeyi, alanı koruyarak dışa iter */
const spread = (x: number, y: number, r: number): Move => (p, i) => {
  const dx = p[i] - x, dy = p[i + 1] - y;
  const q = dx * dx + dy * dy;
  if (q < 1e-6) return;
  const k = Math.sqrt(1 + (r * r) / q);
  p[i] = x + dx * k;
  p[i + 1] = y + dy * k;
};

/** İğnenin ucu suyu önünden iki yana, arkasına doğru döndürür. Akış ıraksamaz: boya kaybolmaz. */
const needle = (x: number, y: number, dx: number, dy: number, s: number): Move => {
  const ss = s * s;
  return (p, i) => {
    const rx = p[i] - x, ry = p[i + 1] - y;
    const q = (rx * rx + ry * ry) / ss;
    if (q > 18) return;
    const g = Math.exp(-q / 2), cross = ((dx * ry - dy * rx) / ss) * g;
    p[i] += dx * g - cross * ry;
    p[i + 1] += dy * g + cross * rx;
  };
};

const comb = (x: number, y: number, deg: number, pull: number, gap: number): Move => {
  const a = (deg * Math.PI) / 180, mx = Math.cos(a), my = Math.sin(a);
  const soft = gap * 0.16;
  return (p, i) => {
    const d = (((p[i] - x) * -my + (p[i + 1] - y) * mx) % gap + gap) % gap;
    const z = pull * (Math.exp(-d / soft) + Math.exp(-(gap - d) / soft));
    p[i] += mx * z;
    p[i + 1] += my * z;
  };
};

export class Tray {
  blobs: Blob[] = [];
  ops: Op[] = [];
  /** `detail`: iki nokta arası en çok kaç birim açılabilir. Küçük resimde kaba tutulur. */
  constructor(readonly detail = 16, readonly budget = 60_000) {}

  private size = 0;
  get full() { return this.size >= MAX_SIZE; }

  private move(f: Move) {
    // Nokta sayısı bütçeyi aşınca ayrıntı kabalaşır, tekne hiç takılmaz
    let total = 0;
    for (const b of this.blobs) total += b.n;
    const gap = this.detail * (total > this.budget ? 3 : total > this.budget * 0.6 ? 1.7 : 1);
    for (const b of this.blobs) {
      for (let i = 0; i < b.n; i++) f(b.p, i * 2);
      this.refine(b, gap);
    }
  }

  /** Gerilen kenarlara nokta ekler, üst üste binenleri atar */
  private refine(b: Blob, gap: number) {
    const { p, n } = b;
    const far = gap * gap, close = far * 0.02;
    let need = 0, drop = 0;
    for (let i = 0; i < n; i++) {
      const j = ((i + 1) % n) * 2;
      const q = (p[j] - p[i * 2]) ** 2 + (p[j + 1] - p[i * 2 + 1]) ** 2;
      if (q > far) need += Math.min(12, Math.ceil(Math.sqrt(q) / gap) - 1);
      else if (q < close) drop++;
    }
    if (!need && drop < n * 0.25) return;
    const out = new Float64Array((n + need) * 2 + 64);
    let m = 0;
    const thin = n - drop > 24;
    for (let i = 0; i < n; i++) {
      const j = ((i + 1) % n) * 2, x = p[i * 2], y = p[i * 2 + 1];
      const dx = p[j] - x, dy = p[j + 1] - y, q = dx * dx + dy * dy;
      if (thin && q < close && i % 2) continue;
      out[m++] = x;
      out[m++] = y;
      if (q > far) {
        const k = Math.min(12, Math.ceil(Math.sqrt(q) / gap) - 1);
        // Komşulara bakarak (Catmull-Rom) araya nokta: köşe değil kıvrım
        const h = ((i - 1 + n) % n) * 2, l = ((i + 2) % n) * 2;
        for (let s = 1; s <= k; s++) {
          const t = s / (k + 1), t2 = t * t, t3 = t2 * t;
          const w0 = -0.5 * t3 + t2 - 0.5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + 0.5 * t, w3 = 0.5 * t3 - 0.5 * t2;
          out[m++] = w0 * p[h] + w1 * x + w2 * p[j] + w3 * p[l];
          out[m++] = w0 * p[h + 1] + w1 * y + w2 * p[j + 1] + w3 * p[l + 1];
        }
      }
    }
    b.p = out;
    b.n = m / 2;
  }

  /** Hareketi uygular. `live` ise bir önceki aynı hareketin devamıdır ve onunla birleşir. */
  apply(op: Op, live = false) {
    const last = this.ops[this.ops.length - 1];
    if (op[0] === 'd') {
      const [, c, x, y, r] = op;
      if (live && last?.[0] === 'd' && last[2] === x && last[3] === y) {
        // Aynı yere damlayan boya: karelerin toplamı kadar büyür
        this.move(spread(x, y, r));
        last[4] = Math.round(Math.hypot(last[4], r) * 10) / 10;
        return;
      }
      this.move(spread(x, y, r));
      this.blobs.push({ ...ring(x, y, r, this.detail), c });
    } else if (op[0] === 'b') {
      const tip = op[1];
      for (let i = 2; i + 3 < op.length; i += 2) {
        const [x0, y0, x1, y1] = op.slice(i, i + 4) as number[];
        // Uzun adım boyayı katlar, o yüzden kısa adımlarla ilerler
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (tip * 0.5)));
        const dx = (x1 - x0) / n, dy = (y1 - y0) / n;
        for (let s = 0; s < n; s++) this.move(needle(x0 + dx * s, y0 + dy * s, dx, dy, tip));
      }
      if (live && last?.[0] === 'b' && last[1] === tip && last[last.length - 2] === op[2] && last[last.length - 1] === op[3]) {
        (last as number[]).push(...(op.slice(4) as number[]));
        this.size += op.length - 4;
        return;
      }
    } else {
      this.move(comb(op[1], op[2], op[3], op[4], op[5]));
      if (live && last?.[0] === 't') { last[4] = Math.round((last[4] + op[4]) * 10) / 10; return; }
    }
    this.ops.push([...op] as Op);
    this.size += op.length;
  }

  static from(ops: Op[], detail?: number, budget?: number): Tray {
    const t = new Tray(detail, budget);
    for (const o of ops) t.apply(o);
    return t;
  }
}

/** Yedekten gelen bozuk kayıt tekneyi kilitlemesin: ölçüsüz hareketleri ayıklar */
export function cleanOps(raw: unknown): Op[] {
  if (!Array.isArray(raw)) return [];
  let size = 0;
  return raw.filter((o): o is Op => {
    if (!Array.isArray(o) || !o.slice(1).every((n) => typeof n === 'number' && Math.abs(n) <= 5000)) return false;
    const ok = o[0] === 'd' ? o.length === 5 && o[1] >= 0 && o[4] > 0
      : o[0] === 'b' ? o.length >= 6 && o.length % 2 === 0 && o[1] >= 8
      : o[0] === 't' && o.length === 6 && o[5] >= 20;
    if (ok) size += o.length;
    return ok && size <= MAX_SIZE * 2;
  });
}

export const stroke = (tip: number, ...p: number[]): Op => ['b', tip, ...p];

/** Bir hareketi canlandırma adımlarına böler. Sırayla `apply(adım, true)` ile uygulanınca tek hareket olarak kaydedilir. */
export function steps(op: Op): Op[] {
  if (op[0] === 'd') return [op];
  if (op[0] === 't') return Array.from({ length: 16 }, () => ['t', op[1], op[2], op[3], op[4] / 16, op[5]] as Op);
  const out: Op[] = [];
  const p = op.slice(2) as number[];
  for (let i = 0; i + 3 < p.length; i += 2) {
    const n = Math.max(1, Math.round(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 45));
    const at = (k: number) => [Math.round(p[i] + ((p[i + 2] - p[i]) * k) / n), Math.round(p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n)];
    for (let k = 0; k < n; k++) out.push(['b', op[1], ...at(k), ...at(k + 1)]);
  }
  return out;
}

export function sprinkle(c: number, n: number, rand: () => number, lo = 34, hi = 130): Op[] {
  return Array.from({ length: n }, () => ['d', c, Math.round(rand() * 1900 - 950), Math.round(rand() * 1900 - 950), Math.round(lo + rand() * rand() * (hi - lo))] as Op);
}

export type Recipe = 'battal' | 'gelgit' | 'tarakli' | 'lale' | 'yurek';
export const RECIPES: Record<Recipe, string> = { battal: 'Battal', gelgit: 'Gelgit', tarakli: 'Taraklı', lale: 'Lale', yurek: 'Yürek' };

/** Usta gösterir: geleneksel desenlerin adım adım hareketleri. Renkler `PAINTS` sırasıdır. */
export function recipe(name: Recipe, seed: number): Op[] {
  const r = rng(seed);
  const base: Op[] = [];
  const lay = (cs: number[], n: number, a = 40, b = 120) => cs.forEach((c) => base.push(...sprinkle(c, n, r, a, b)));
  /** Zemin: tekne boydan boya dolana kadar iri damlalar */
  const fill = () => { lay([0, 1, 4, 0, 5, 1], 15, 120, 260); lay([2, 4, 3], 12, 70, 190); };
  if (name === 'battal') { fill(); lay([4, 0, 2, 1, 4], 16, 26, 110); return base; }
  if (name === 'gelgit' || name === 'tarakli') {
    fill();
    lay([4, 2], 12, 40, 120);
    for (let i = 0; i < 7; i++) base.push(['t', 0, -900 + i * 300, i % 2 ? 180 : 0, 260, 3000]);
    base.push(['t', 60, 0, 90, 230, 250], ['t', 185, 0, 270, 230, 250]);
    if (name === 'tarakli') base.push(['t', 0, 20, 0, 120, 100]);
    return base;
  }
  if (name === 'yurek') {
    lay([4, 1, 4], 12, 40, 100);
    for (const [x, y] of [[-480, -430], [440, -470], [0, 40], [-470, 500], [500, 470]]) {
      const cs = [5, 2, 4, 2];
      cs.forEach((c, i) => base.push(['d', c, x, y, 150 - i * 22]));
      base.push(stroke(44, x, y - 420, x, y + 250));
    }
    return base;
  }
  // Lale: yeşil damladan sap ve yaprak çekilir, üstüne iç içe damlalar açılır, uçları iğneyle yukarı alınır
  lay([1, 4, 1], 13, 40, 110);
  base.push(['d', 3, 0, 470, 210]);
  base.push(stroke(44, 0, 330, 0, 980));
  base.push(stroke(60, -90, 520, -330, 330, -400, 60), stroke(60, 90, 520, 330, 330, 400, 60));
  base.push(['d', 5, 0, -110, 190], ['d', 2, 0, -110, 235], ['d', 4, 0, -70, 80], ['d', 2, 0, -60, 110]);
  base.push(stroke(70, 0, 40, 0, 330));
  base.push(stroke(70, -170, -150, -250, -640), stroke(70, 170, -150, 250, -640), stroke(64, 0, -160, 0, -680));
  return base;
}
