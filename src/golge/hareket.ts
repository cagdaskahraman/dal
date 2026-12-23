/**
 * İpli deri kukla. Gövde değneğin ucundadır; baş, kol ve bacaklar delikli eklemlerden
 * sarkaç gibi sallanır. Hareket hazır çizim değil, elin ivmesinden doğar.
 * Birim: kuklanın boyu 1, y aşağı.
 */
export interface Limb { len: number; a: number; v: number; /** Kendi kendine döndüğü açı ve sertliği (0: serbest) */ rest: number; k: number; damp: number }

const limb = (len: number, k = 0, rest = 0, damp = 2.6): Limb => ({ len, a: rest, v: 0, rest, k, damp });

export class Kukla {
  x: number; y = 0; vx = 0; vy = 0; tilt = 0; vt = 0;
  size: number;
  head = limb(0.2, 60, 0, 5);
  arm = limb(0.24, 0, 0, 2);
  thighs = [limb(0.17, 7), limb(0.17, 7)];
  shins = [limb(0.17), limb(0.17)];
  /** Elle tutuluyorsa hedef */
  hold: { x: number; y: number } | null = null;
  talk = 0;
  constructor(public home: number, public target: number, readonly face: 1 | -1) { this.x = home; this.size = target; }

  say(sec: number) { this.talk = sec; }
  shove(vx: number) { this.vx += vx; this.vt += vx * 3.5; this.vy -= Math.abs(vx) * 0.5; }

  step(dt: number, t: number) {
    this.size += (this.target - this.size) * Math.min(1, dt * 3.2);
    this.talk = Math.max(0, this.talk - dt);
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const to = this.hold ?? { x: this.home, y: 0 };
      const k = this.hold ? 190 : 26, c = this.hold ? 22 : 5.5;
      // Konuşan kukla geleneksel gibi titreyip sallanır
      const bob = this.talk > 0 ? Math.sin(t * 23) * 2.6 : 0;
      const ax = (to.x - this.x) * k - this.vx * c;
      const ay = (to.y - this.y) * (this.hold ? 190 : 70) - this.vy * (this.hold ? 22 : 8) + bob * 2;
      this.vx += ax * h; this.vy += ay * h;
      this.x += this.vx * h; this.y += this.vy * h;
      if (this.y > 0) { this.y = 0; this.vy *= -0.25; }
      const lean = this.vx * 0.32 + (this.talk > 0 ? Math.sin(t * 9) * 0.07 : 0);
      this.vt += ((lean - this.tilt) * 60 - this.vt * 7) * h;
      this.tilt = Math.max(-0.7, Math.min(0.7, this.tilt + this.vt * h));
      const swing = (l: Limb, base: number, gx = ax) => {
        const w = base + l.a;
        // Eklem ivmelenince uç geride kalır; yerçekimi aşağı çeker
        const acc = -(9.8 / (l.len * 9)) * Math.sin(w) * 2.4 - (gx * this.face * Math.cos(w)) / (l.len * 60) - l.v * l.damp - (l.a - l.rest) * l.k;
        l.v += acc * h;
        l.a = Math.max(-1.9, Math.min(1.9, l.a + l.v * h));
      };
      const tilt = this.tilt * this.face;
      this.arm.k = this.talk > 0 ? 46 : 5;
      this.arm.rest = this.talk > 0 ? 1.25 + Math.sin(t * 7) * 0.4 : 0.25;
      swing(this.arm, tilt);
      const hl = this.head;
      hl.v += (-(hl.a - (this.talk > 0 ? Math.sin(t * 13) * 0.09 : 0)) * hl.k - hl.v * hl.damp - ax * this.face * 0.05) * h;
      hl.a += hl.v * h;
      this.thighs.forEach((l, j) => { l.rest = (j ? 0.16 : -0.16); swing(l, tilt); });
      this.shins.forEach((l, j) => { swing(l, tilt + this.thighs[j].a); l.a = Math.max(-1.2, Math.min(0.12, l.a)); });
    }
  }
}
