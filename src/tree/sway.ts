import type { TreeShape } from './generate';

/** Dalların o anki duruşu. `bend` dalın kendi eğilmesi, `turn` üst daldan gelen dönüş. */
export interface Pose {
  pts: [number, number][][];
  bend: Float32Array;
  turn: Float32Array;
  tulips: Float32Array;
}

/** Kalın dal ağır ve az, ince dal çabuk ve çok esner */
const STIFF = [80, 32, 44, 66];
const DAMP = [3, 1.7, 2.1, 3];
const LIMIT = [0.2, 0.62, 0.7, 0.8];
const TULIP_STIFF = 70, TULIP_DAMP = 2.4;

/**
 * Ağacın esnemesi. Her dal, çıktığı yerde yaylı bir menteşeyle durur; üst dal dönünce
 * alttakileri de taşır. Birimler `generate` ile aynı: gövde boyu ~1, y yukarı.
 */
export class Sway {
  readonly pose: Pose;
  private vel: Float32Array;
  private tv = new Float32Array(0);
  private tx = new Float32Array(0);
  /** Dalın duruş açısı (dikeyden) ve ortası */
  private rest: { a: number; x: number; y: number }[];
  /** Elle tutulan dal; çıktığı kalın dal da bir miktar peşinden gelir */
  private held: { branch: number; target: number; up: number; pull: number } | null = null;
  private blow: { from: number; t: number; power: number }[] = [];

  constructor(readonly shape: TreeShape) {
    const n = shape.branches.length;
    this.vel = new Float32Array(n);
    this.pose = { pts: shape.branches.map((b) => b.pts.map(([x, y]) => [x, y])), bend: new Float32Array(n), turn: new Float32Array(n), tulips: new Float32Array(0) };
    this.rest = shape.branches.map((b) => {
      const [x0, y0] = b.pts[0], [x1, y1] = b.pts[b.pts.length - 1];
      return { a: Math.atan2(x1 - x0, y1 - y0), x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    });
  }

  setTulips(x: number[]) {
    if (x.length === this.tx.length && x.every((v, i) => Math.abs(v - this.tx[i]) < 1e-4)) return;
    this.tx = Float32Array.from(x);
    this.tv = new Float32Array(x.length);
    this.pose.tulips = new Float32Array(x.length);
  }

  /** Parmak ağacın içinden geçti: yakındaki dallar o yöne savrulur */
  push(x: number, y: number, dx: number, dy: number, reach = 0.22) {
    this.shape.branches.forEach((b, i) => {
      const tip = this.pose.pts[i][b.pts.length - 1], mid = this.pose.pts[i][b.pts.length >> 1];
      const d = Math.min(Math.hypot(tip[0] - x, tip[1] - y), Math.hypot(mid[0] - x, mid[1] - y));
      if (d > reach * 2) return;
      const { a } = this.rest[i];
      this.vel[i] += Math.exp(-((d / reach) ** 2)) * (dx * Math.cos(a) - dy * Math.sin(a)) * (b.depth === 0 ? 7 : 34);
    });
    if (y < 0.2) this.tx.forEach((t, i) => { this.tv[i] += Math.exp(-(((t - x) / 0.09) ** 2)) * dx * 34; });
  }

  pluck(i: number, power = 3.2) { if (i < this.tv.length) this.tv[i] += (i % 2 ? 1 : -1) * power; }

  /** Tutulan dalı bulur. Menzilde dal yoksa -1. */
  grab(x: number, y: number, visible: (i: number) => boolean, reach: number): number {
    let best = -1, near = reach;
    this.shape.branches.forEach((b, i) => {
      if (b.depth < 1 || b.depth > 2 || !visible(i)) return;
      this.pose.pts[i].forEach(([px, py], k) => {
        if (k < 2) return;
        const d = Math.hypot(px - x, py - y);
        if (d < near) { near = d; best = i; }
      });
    });
    const up = best < 0 ? -1 : this.shape.branches[best].parent;
    this.held = best < 0 ? null : { branch: best, target: this.pose.bend[best], up, pull: this.pose.bend[up] };
    return best;
  }

  drag(x: number, y: number) {
    if (!this.held) return;
    const i = this.held.branch;
    const [bx, by] = this.pose.pts[i][0];
    let t = Math.atan2(x - bx, y - by) - this.rest[i].a - this.pose.turn[i];
    t = Math.atan2(Math.sin(t), Math.cos(t));
    // Uç, dalın ortasından çekildiğinde de elin altında kalsın diye biraz fazla bükülür
    this.held.target = Math.max(-1, Math.min(1, t * 1.35));
    this.held.pull = this.held.target * (this.held.up === 0 ? 0.12 : 0.45);
  }

  release() { this.held = null; }
  get holding() { return this.held !== null; }

  /** `from` yönünden esinti: -1 soldan sağa değil, sağdan sola eser */
  gust(from: 1 | -1, power = 1) { this.blow.push({ from, t: 0, power }); }

  /** Bir adım ilerler. Hareket bittiyse false döner. */
  step(dt: number): boolean {
    const { bend } = this.pose;
    this.blow = this.blow.filter((b) => (b.t += dt) < 4);
    const wind = (x: number, y: number, i: number) => {
      let f = 0;
      for (const b of this.blow) {
        // Rüzgâr ağacı bir uçtan öbürüne geçer
        const local = b.t - (0.5 + x * b.from * 0.55);
        if (local <= 0 || local > 3) continue;
        const env = Math.sin((Math.PI * local) / 3) ** 2;
        f += b.from * b.power * env * (0.65 + 0.35 * Math.sin(local * 5.2 + i * 0.7)) * (0.4 + Math.min(1, y) * 0.8);
      }
      return f;
    };
    let energy = 0;
    // Yayın kararlı kalması için küçük adımlar
    const sub = Math.max(1, Math.ceil(dt / 0.009)), h = dt / sub;
    const force = this.shape.branches.map((_, i) => (this.blow.length ? wind(this.rest[i].x, this.rest[i].y, i) * Math.cos(this.rest[i].a) : 0));
    for (let s = 0; s < sub; s++) {
      this.shape.branches.forEach((b, i) => {
        const d = b.depth;
        let acc = -STIFF[d] * bend[i] - DAMP[d] * this.vel[i] + force[i] * (d === 0 ? 3.2 : 9);
        if (this.held?.branch === i) acc = (this.held.target - bend[i]) * 320 - 24 * this.vel[i];
        else if (this.held?.up === i) acc = (this.held.pull - bend[i]) * 160 - 18 * this.vel[i];
        this.vel[i] += acc * h;
        bend[i] += this.vel[i] * h;
        const max = this.held?.branch === i ? 1 : LIMIT[d];
        if (Math.abs(bend[i]) > max) { bend[i] = Math.sign(bend[i]) * max; this.vel[i] *= -0.2; }
      });
      this.tx.forEach((x, i) => {
        const f = this.blow.length ? wind(x, 0.3, i) * 5 : 0;
        this.tv[i] += (-TULIP_STIFF * this.pose.tulips[i] - TULIP_DAMP * this.tv[i] + f) * h;
        this.pose.tulips[i] = Math.max(-0.5, Math.min(0.5, this.pose.tulips[i] + this.tv[i] * h));
      });
    }
    for (let i = 0; i < bend.length; i++) energy = Math.max(energy, Math.abs(bend[i]) + Math.abs(this.vel[i]) * 0.1);
    for (let i = 0; i < this.tv.length; i++) energy = Math.max(energy, Math.abs(this.pose.tulips[i]) + Math.abs(this.tv[i]) * 0.1);
    this.settle();
    return energy > 0.0025 || this.blow.length > 0 || this.held !== null;
  }

  /** Eğilmeleri gövdeden uçlara doğru noktalara işler */
  private settle() {
    const { pts, bend, turn } = this.pose;
    this.shape.branches.forEach((b, i) => {
      const out = pts[i], n = b.pts.length - 1;
      if (b.parent < 0) turn[i] = 0;
      else {
        const pp = pts[b.parent], f = b.u * (pp.length - 1), k = Math.min(pp.length - 2, Math.floor(f)), q = f - k;
        out[0][0] = pp[k][0] + (pp[k + 1][0] - pp[k][0]) * q;
        out[0][1] = pp[k][1] + (pp[k + 1][1] - pp[k][1]) * q;
        turn[i] = turn[b.parent] + bend[b.parent] * b.u;
      }
      for (let k = 0; k < n; k++) {
        const a = turn[i] + bend[i] * ((k + 1) / n);
        const c = Math.cos(a), s = Math.sin(a);
        const vx = b.pts[k + 1][0] - b.pts[k][0], vy = b.pts[k + 1][1] - b.pts[k][1];
        out[k + 1][0] = out[k][0] + vx * c + vy * s;
        out[k + 1][1] = out[k][1] - vx * s + vy * c;
      }
    });
  }
}
