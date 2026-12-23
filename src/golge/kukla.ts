import type { Kukla } from './hareket';

type Ctx = CanvasRenderingContext2D;
export const INKS = { co: '#1c3fa3', de: '#10246b', wh: '#fffaf0', tu: '#2fb1ae', tl: '#8fdcd3', cr: '#e2452f', em: '#1d8a63' };

const shape = (c: Ctx, d: Path2D, fill: string, w = 0.012) => {
  c.fillStyle = fill;
  c.fill(d);
  c.strokeStyle = INKS.de;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.stroke(d);
};
const P = (d: string) => new Path2D(d);
/** Derideki nevregân delikleri: ışık buradan sızar */
const holes = (c: Ctx, pts: [number, number][], r = 0.008) => {
  c.fillStyle = '#fff6d8';
  for (const [x, y] of pts) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
};
const joint = (c: Ctx) => { c.fillStyle = INKS.de; c.beginPath(); c.arc(0, 0, 0.011, 0, 7); c.fill(); };

const SHAPES = {
  thigh: P('M-.05 -.02C-.075 .05 -.055 .13 -.035 .18H.035C.05 .12 .06 .04 .045 -.02Z'),
  shin: P('M-.034 -.012L-.026 .13L-.04 .165C.0 .175 .06 .18 .105 .165C.1 .14 .06 .135 .03 .12L.034 -.012Z'),
  coat: P('M-.075 -.3C-.02 -.33 .05 -.32 .085 -.29C.1 -.2 .1 -.12 .15 .03C.05 .06 -.07 .06 -.15 .03C-.1 -.1 -.1 -.2 -.075 -.3Z'),
  sash: P('M-.108 -.09C-.03 -.06 .05 -.06 .115 -.09L.125 -.045C.05 -.015 -.04 -.015 -.12 -.045Z'),
  arm: P('M-.035 -.02C-.05 .06 -.04 .12 -.03 .17L.032 .17C.045 .1 .045 .04 .035 -.02Z'),
  hand: P('M-.024 .17C-.035 .21 -.02 .24 .0 .245C.02 .24 .028 .22 .05 .225C.055 .205 .035 .19 .026 .17Z'),
  face: P('M-.085 -.005C-.1 -.09 -.08 -.18 .0 -.19C.06 -.19 .085 -.155 .085 -.12C.12 -.105 .13 -.085 .095 -.075C.1 -.06 .095 -.05 .08 -.045C.085 -.02 .06 .01 .02 .012C-.02 .02 -.06 .02 -.085 -.005Z'),
  turban: P('M-.11 -.135C-.14 -.2 -.08 -.25 -.01 -.25C.07 -.25 .12 -.2 .1 -.14C.03 -.17 -.05 -.165 -.11 -.135Z'),
  cap: P('M-.075 -.235C-.07 -.32 -.02 -.36 .02 -.375C.055 -.32 .07 -.28 .07 -.235C.02 -.25 -.03 -.25 -.075 -.235Z'),
  // Nikotin Efendi: gövdesi kâğıda sarılı, pantolonu filtre
  paper: P('M-.068 -.52H.068V-.02H-.068Z'),
  filter: P('M-.072 -.14H.072V.02C.03 .035 -.03 .035 -.072 .02Z'),
  thin: P('M-.02 -.012L-.016 .17H.016L.02 -.012Z'),
  shoe: P('M-.018 -.012L-.014 .13L-.03 .165C.02 .175 .09 .18 .12 .13C.09 .145 .05 .13 .014 .12L.018 -.012Z'),
  sleeve: P('M-.02 -.015L-.016 .18C-.03 .21 -.02 .24 .0 .24C.01 .235 .01 .225 .02 .225C.03 .24 .045 .235 .04 .215C.035 .2 .02 .195 .016 .18L.02 -.015Z'),
  fez: P('M-.066 -.01L-.05 -.13H.05L.066 -.01C.03 .01 -.03 .01 -.066 -.01Z'),
  mous: P('M.02 -.06C.05 -.085 .075 -.07 .085 -.055C.115 -.06 .14 -.085 .135 -.115C.16 -.075 .13 -.03 .085 -.038C.06 -.03 .04 -.035 .02 -.06Z'),
  nose: P('M.055 -.135C.09 -.13 .125 -.105 .115 -.08C.1 -.065 .07 -.07 .055 -.075Z'),
};

function legs(c: Ctx, k: Kukla, thigh: Path2D, shin: Path2D, fill: [string, string], at: number, y: number) {
  k.thighs.forEach((t, j) => {
    c.save();
    c.translate(j ? at : -at, y);
    c.rotate(-t.a);
    shape(c, thigh, fill[0]);
    joint(c);
    c.translate(0, t.len);
    c.rotate(-k.shins[j].a);
    shape(c, shin, fill[1]);
    joint(c);
    c.restore();
  });
}

/** Kukla ayağı yere basacak biçimde çizilir: başlangıç noktası iki ayağın arası */
function stand(c: Ctx, k: Kukla, unit: number, floor: number) {
  c.translate(k.x * unit, floor + k.y * unit);
  c.scale(unit * k.size * k.face, unit * k.size);
  c.translate(0, -0.34);
  c.rotate(k.tilt * k.face);
}

export function drawHero(c: Ctx, k: Kukla, unit: number, floor: number, robe: string, flower: string) {
  c.save();
  stand(c, k, unit, floor);
  legs(c, k, SHAPES.thigh, SHAPES.shin, [INKS.co, INKS.cr], 0.045, 0.02);
  shape(c, SHAPES.coat, robe);
  holes(c, [[-0.04, -0.24], [0, -0.22], [0.04, -0.24], [-0.07, -0.15], [0.07, -0.15], [-0.09, 0.02], [-0.045, 0.032], [0, 0.036], [0.045, 0.032], [0.09, 0.02]]);
  shape(c, SHAPES.sash, INKS.cr);
  c.save();
  c.translate(0.005, -0.3);
  c.rotate(k.head.a);
  shape(c, SHAPES.cap, INKS.co);
  shape(c, SHAPES.face, INKS.wh);
  shape(c, SHAPES.turban, INKS.tl);
  // Karagöz'ün profilden bakan koca gözü
  shape(c, P('M-.01 -.105C.01 -.14 .055 -.14 .07 -.11C.05 -.085 .01 -.085 -.01 -.105Z'), '#ffffff', 0.009);
  c.fillStyle = INKS.de;
  c.beginPath(); c.arc(0.036, -0.112, 0.014, 0, 7); c.fill();
  c.lineWidth = 0.012; c.strokeStyle = INKS.de; c.lineCap = 'round';
  c.stroke(P('M-.012 -.145C.015 -.165 .05 -.162 .07 -.147'));
  c.stroke(k.talk > 0 ? P('M.045 -.032C.055 -.015 .075 -.02 .085 -.034') : P('M.04 -.034C.055 -.026 .07 -.028 .083 -.036'));
  // Kavuğun çiçeği: kendi ağacından
  c.translate(-0.045, -0.24);
  for (let i = 0; i < 5; i++) { c.rotate(1.2566); const e = new Path2D(); e.ellipse(0, -0.034, 0.02, 0.028, 0, 0, 7); shape(c, e, flower, 0.007); }
  c.fillStyle = INKS.cr; c.beginPath(); c.arc(0, 0, 0.016, 0, 7); c.fill();
  c.restore();
  c.save();
  c.translate(0.01, -0.26);
  c.rotate(-k.arm.a);
  shape(c, SHAPES.arm, robe);
  shape(c, SHAPES.hand, INKS.wh);
  holes(c, [[0, 0.05], [0, 0.09], [0, 0.13]]);
  joint(c);
  c.restore();
  c.restore();
}

export function drawSmoker(c: Ctx, k: Kukla, unit: number, floor: number, glow: number) {
  c.save();
  stand(c, k, unit, floor);
  legs(c, k, SHAPES.thin, SHAPES.shoe, [INKS.de, INKS.de], 0.035, 0.02);
  shape(c, SHAPES.paper, INKS.wh);
  shape(c, SHAPES.filter, '#f0a35a');
  holes(c, [[-0.04, -0.1], [0.01, -0.08], [0.045, -0.11], [-0.02, -0.04], [0.03, -0.03], [-0.045, -0.01]], 0.007);
  // Papyonu
  shape(c, P('M0 -.3L-.045 -.33V-.27ZM0 -.3L.045 -.33V-.27Z'), INKS.cr, 0.01);
  c.save();
  c.translate(0, -0.4);
  c.rotate(k.head.a * 0.6);
  shape(c, SHAPES.nose, INKS.wh, 0.01);
  const eye = new Path2D();
  eye.ellipse(0.025, -0.115, 0.026, 0.019, 0, 0, 7);
  shape(c, eye, '#ffffff', 0.008);
  c.fillStyle = INKS.de;
  c.beginPath(); c.arc(0.034, -0.112, 0.01, 0, 7); c.fill();
  c.lineWidth = 0.013; c.strokeStyle = INKS.de; c.lineCap = 'round';
  c.stroke(P('M-.008 -.128L.055 -.148'));
  shape(c, SHAPES.mous, INKS.de, 0.004);
  if (k.talk > 0) { c.fillStyle = INKS.de; c.beginPath(); c.ellipse(0.045, -0.018, 0.02, 0.008 + Math.abs(Math.sin(k.talk * 21)) * 0.016, 0, 0, 7); c.fill(); }
  c.translate(0, -0.125 + 0.005);
  c.rotate(k.head.a * 1.5);
  shape(c, SHAPES.fez, INKS.cr);
  // Fesin tepesi köz
  c.fillStyle = `rgb(255 ${150 + glow * 70} 60)`;
  c.beginPath(); c.ellipse(0, -0.128, 0.05, 0.016, 0, 0, 7); c.fill();
  c.stroke(P('M.01 -.128C.05 -.12 .075 -.1 .08 -.055'));
  c.restore();
  c.save();
  c.translate(0.02, -0.27);
  c.rotate(-k.arm.a);
  shape(c, SHAPES.sleeve, INKS.wh);
  joint(c);
  c.restore();
  c.restore();
}

/** Fesin tepesi: duman buradan çıkar */
export function chimney(k: Kukla, unit: number, floor: number): [number, number] {
  const h = (0.34 + 0.66) * k.size;
  return [(k.x + Math.sin(k.tilt) * h * 0.66) * unit, floor + (k.y - h) * unit];
}
