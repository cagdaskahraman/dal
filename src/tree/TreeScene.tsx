import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Species } from '../engine/persona';
import type { LetterState } from '../engine/letters';
import { skyFor } from '../engine/sky';
import { rng } from '../engine/rng';
import type { Hit, Tale } from '../engine/hikaye';
import { fruitAt, INK, knotAt, onBranch, paintTree, PERCH_U, perches, planTree, type Perch, type Plan } from './draw';
import { drawSky, skyMap } from './sky';
import { Sway } from './sway';
import { chime } from '../audio/chime';
import { foliage, generate, growthOf } from './generate';
import { Bird } from './Bird';

export interface SceneBird { id: string; from: string; state: LetterState }

export interface SceneProps {
  seed: number;
  species: Species;
  days: number;
  avoided: number;
  fruits: number;
  knots: number;
  tulips: number;
  clouds: number;
  cloudTotal: number;
  label: string;
  animate?: boolean;
  room?: number;
  /** Verilirse gökyüzü bu ana göre boyanır: saat, mevsim, ay */
  at?: Date;
  stars?: number;
  birds?: SceneBird[];
  onBird?: (id: string) => void;
  /** Verilirse sahne dokunulabilir olur: dallar esner, parçalar neyi anlattığını söyler */
  tell?: (hit: Hit) => Tale | null;
  onTouch?: () => void;
}

/** İznik "bulut" motifi. Burada duman: her sağlık eşiği birini dağıtır. */
export function CloudShape() {
  return (
    <>
      <path d="M4 47c13 3 23 1 30-4 6 5 17 5 23-1 6 6 18 6 24 0 7 4 21 3 35-8-9 3-17 3-22-1 5-9-4-18-13-14-2-11-17-15-25-6-9-8-25-2-24 10-9-3-18 5-14 14-3 5-8 8-14 10z" />
      <path className="cloud-line" d="M27 33c-1-7 9-9 11-3 1 4-5 6-6 2M47 24c0-9 13-10 14-2 0 5-7 6-8 1M71 31c0-7 11-8 12-1 0 4-6 5-6 1" />
    </>
  );
}

function Cloud({ x, y, s, flip, i, away = 0 }: { x: number; y: number; s: number; flip: boolean; i: number; away?: number }) {
  return (
    <svg className="cloud" data-away={away || undefined} viewBox="0 0 120 60" aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `${-i * 3.7}s`, '--flip': flip ? -1 : 1, '--away': `${away * 46}px` } as React.CSSProperties}>
      <CloudShape />
    </svg>
  );
}

const FALL = { kis: 26, ilkbahar: 9, sonbahar: 9, yaz: 0 } as const;

function fitCanvas(cv: HTMLCanvasElement) {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return null;
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext('2d')!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h };
}

interface Petal { x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; life: number; fill: string; down: boolean }

const PETAL: Record<Species, string[]> = {
  erik: [INK.white], badem: [INK.white, INK.turqLight], nar: [INK.white, INK.coral],
  zeytin: [INK.leaf, INK.white], cinar: [INK.leaf, INK.turq], sogut: [INK.leaf], servi: [INK.leaf, INK.turq],
};

export function TreeScene(p: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const shape = useMemo(() => generate(p.seed, p.species), [p.seed, p.species]);
  const growth = growthOf(p.days);
  const { count } = foliage(shape, growth, p.avoided);
  // Büyüme gözle görülür değişmedikçe yeniden çizme
  const g = Math.round(growth * 400) / 400;
  const played = useRef(false);
  const live = !!p.tell;

  // Gökyüzü on dakikada bir yenilenir, her saniye değil
  const slot = p.at ? Math.floor(p.at.getTime() / 600_000) : null;
  const sky = useMemo(() => (slot === null ? null : skyFor(new Date(slot * 600_000))), [slot]);
  const season = sky?.season;
  const skyOpts = useMemo(() => {
    const d = new Date((slot ?? 0) * 600_000);
    return { seed: p.seed, stars: p.stars ?? 0, hour: d.getHours() + d.getMinutes() / 60 };
  }, [slot, p.seed, p.stars]);

  const clouds = useMemo(() => {
    const r = rng(p.seed ^ 0x77);
    return Array.from({ length: p.cloudTotal }, (_, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      return { x: -8 + col * 27 + r() * 12, y: 25 + row * 14 + r() * 6, s: 25 + r() * 15, flip: r() > 0.5, k: r() };
    }).sort((a, b) => a.k - b.k);
  }, [p.seed, p.cloudTotal]);
  const [shoved, setShoved] = useState<{ i: number; way: number } | null>(null);
  useEffect(() => {
    if (!shoved) return;
    const id = setTimeout(() => setShoved(null), 2600);
    return () => clearTimeout(id);
  }, [shoved]);

  const flakes = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: season ? FALL[season] : 0 }, (_, i) => ({ x: r() * 100, d: 9 + r() * 9, o: -r() * 18, s: 0.5 + r() * 0.8, i }));
  }, [season]);

  useEffect(() => {
    if (!sky) return;
    const cv = back.current!;
    const paint = () => {
      const f = fitCanvas(cv);
      if (f) drawSky(f.c, f.w, f.h, sky, skyOpts);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [sky, skyOpts]);

  const plan = useRef<Plan | null>(null);
  const sway = useMemo(() => (live ? new Sway(shape) : null), [live, shape]);
  const petals = useRef<Petal[]>([]);
  const loop = useRef({ raf: 0, last: 0 });
  const seatsRef = useRef<Perch[]>([]);

  /** Eldeki duruşla bir kare çizer: ağaç, uçuşan yapraklar, kuşların yeri */
  const paint = useCallback(() => {
    const f = fitCanvas(ref.current!);
    const pl = plan.current;
    if (!f || !pl) return;
    const pose = sway?.pose ?? null;
    paintTree(f.c, pl, pose);
    for (const q of petals.current) {
      f.c.save();
      f.c.globalAlpha = Math.min(1, q.life);
      f.c.translate(q.x, q.y);
      f.c.rotate(q.a);
      f.c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(q.a * 1.7)));
      f.c.fillStyle = q.fill;
      f.c.strokeStyle = INK.deep;
      f.c.lineWidth = 0.8;
      f.c.beginPath();
      f.c.ellipse(0, 0, q.s, q.s * 0.62, 0, 0, Math.PI * 2);
      f.c.fill();
      f.c.stroke();
      f.c.restore();
    }
    if (pose) root.current?.querySelectorAll<HTMLElement>('.bird').forEach((el, i) => {
      const s = seatsRef.current[i];
      if (!s || s.branch < 0) return;
      const [x, y, a] = onBranch(pl, pose, s.branch, PERCH_U);
      el.style.translate = `${x - s.x}px ${y - s.y}px`;
      el.style.rotate = `${a * 0.5}rad`;
    });
  }, [sway]);

  const wake = useCallback(() => {
    const L = loop.current;
    if (!sway || L.raf) return;
    L.last = performance.now();
    const run = (t: number) => {
      const dt = Math.min(0.04, (t - L.last) / 1000);
      L.last = t;
      const moving = sway.step(dt);
      const ground = plan.current?.ground ?? 0;
      petals.current = petals.current.filter((q) => {
        if (q.y >= ground - 2) { q.down = true; q.life -= dt * 0.5; return q.life > 0; }
        q.vx += (-q.vx * 0.9 + Math.sin(t / 420 + q.s * 9) * 26) * dt;
        q.vy += (34 - q.vy * 0.8) * dt;
        q.x += q.vx * dt;
        q.y = Math.min(ground - 1, q.y + q.vy * dt);
        q.a += q.va * dt;
        return true;
      });
      paint();
      if (moving || petals.current.length) L.raf = requestAnimationFrame(run);
      else L.raf = 0;
    };
    L.raf = requestAnimationFrame(run);
  }, [sway, paint]);

  useEffect(() => () => { cancelAnimationFrame(loop.current.raf); loop.current.raf = 0; }, [wake]);

  useEffect(() => {
    const cv = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || p.animate === false;
    let raf = 0;
    const setup = (reveal: number) => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      setBox((b) => (b && b.w === w && b.h === h ? b : { w, h }));
      const pl = planTree(w, h, { seed: p.seed, species: p.species, growth: g, count, fruits: p.fruits, knots: p.knots, tulips: p.tulips, room: p.room, season, reveal }, shape, Math.min(2.5, devicePixelRatio || 1));
      plan.current = pl;
      sway?.setTulips(pl.tulips.map((t) => (t.x - pl.cx) / pl.scale));
      paint();
    };
    if (still || played.current || document.hidden) {
      setup(1);
      played.current = true;
    } else {
      const t0 = performance.now();
      const run = (t: number) => {
        const u = Math.min(1, (t - t0) / 1300);
        setup(1 - Math.pow(1 - u, 3));
        if (u < 1) raf = requestAnimationFrame(run);
        else {
          played.current = true;
          // Sahne açılınca bir esinti: ağaç dokunulmayı beklediğini belli eder
          sway?.gust(1, 0.8);
          wake();
        }
      };
      raf = requestAnimationFrame(run);
    }
    const ro = new ResizeObserver(() => { if (played.current) setup(1); });
    ro.observe(cv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [p.seed, p.species, g, count, p.fruits, p.knots, p.tulips, p.animate, p.room, season, shape, sway, paint, wake]);

  // Arada bir kendiliğinden esinti. Görünmüyorsa esmez.
  useEffect(() => {
    if (!sway || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let seen = true, id: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(ref.current!);
    const next = () => {
      id = setTimeout(() => {
        if (seen && !document.hidden) { sway.gust(Math.random() < 0.7 ? 1 : -1, 0.35 + Math.random() * 0.5); wake(); }
        next();
      }, 9000 + Math.random() * 9000);
    };
    next();
    return () => { clearTimeout(id); io.disconnect(); };
  }, [sway, wake]);

  const birds = p.birds?.slice(0, 5) ?? [];
  const seats = useMemo(() => (box && birds.length ? perches(shape, box.w, box.h, g, p.room, birds.length) : []), [box, birds.length, shape, g, p.room]);
  seatsRef.current = seats;

  const [bubble, setBubble] = useState<(Tale & { x: number; y: number }) | null>(null);
  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), 5200);
    return () => clearTimeout(id);
  }, [bubble]);

  const finger = useRef<{ x: number; y: number; t: number; x0: number; y0: number; moved: boolean; rang: number } | null>(null);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const where = (e: React.PointerEvent): [number, number] => {
    const r = art.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const unit = (x: number, y: number): [number, number] => {
    const q = plan.current!;
    return [(x - q.cx) / q.scale, (q.ground - y) / q.scale];
  };
  const drop = (x: number, y: number, vx: number, n: number) => {
    const s = plan.current!.base;
    for (let i = 0; i < n && petals.current.length < 70; i++) {
      const fill = PETAL[p.species];
      petals.current.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 40, vx: vx * (0.3 + Math.random() * 0.4), vy: -Math.random() * 30, a: Math.random() * 6, va: (Math.random() - 0.5) * 7, s: s * (0.45 + Math.random() * 0.3), life: 1.6, fill: fill[Math.floor(Math.random() * fill.length)], down: false });
    }
  };
  /** Laleler soldan sağa ağacın makamını çıkar */
  const ring = (i: number) => {
    const t = plan.current!.tulips;
    chime(p.species, t.filter((o) => o.x < t[i].x).length);
    if (!still()) { sway?.pluck(i); wake(); }
  };
  const tulipAt = (x: number, y: number) => {
    const { tulips, ground } = plan.current!;
    let best = -1, near = 15;
    tulips.forEach((t, i) => {
      const d = Math.abs(t.x + t.lean * 0.6 - x);
      if (d < near && y > ground - t.h * 1.15 && y < ground + 12) { near = d; best = i; }
    });
    return best;
  };

  const find = (x: number, y: number): { hit: Hit; x: number; y: number } | null => {
    const q = plan.current;
    if (!q) return null;
    const pose = sway?.pose ?? null;
    const near = (d: number, px: number, py: number) => Math.hypot(px - x, py - y) < d;
    const l = tulipAt(x, y);
    if (l >= 0) return { hit: { kind: 'lale', i: l }, x: q.tulips[l].x, y: q.ground - q.tulips[l].h };
    for (let i = 0; i < q.fruits.length; i++) {
      const [fx, fy] = fruitAt(q, pose, i);
      if (near(Math.max(16, q.base * 1.8), fx, fy + q.base * 0.7)) return { hit: { kind: 'meyve', i }, x: fx, y: fy };
    }
    for (let i = 0; i < Math.min(6, q.o.knots); i++) {
      const [kx, ky] = knotAt(q, pose, i);
      if (near(16, kx, ky)) return { hit: { kind: 'budak', i }, x: kx, y: ky };
    }
    let best: { hit: Hit; x: number; y: number } | null = null, d0 = Math.max(13, q.base * 1.5);
    for (const f of q.units) {
      const [ux, uy] = onBranch(q, pose, f.branch, f.u);
      const d = Math.hypot(ux - x, uy - y);
      if (d < d0) { d0 = d; best = { hit: { kind: 'birim', i: f.order }, x: ux, y: uy }; }
    }
    if (best) return best;
    if (sky) {
      const m = skyMap(q.w, q.h, sky, skyOpts);
      if (near(m.orb.size * 1.3, m.orb.x, m.orb.y)) return { hit: { kind: m.night ? 'ay' : 'gunes' }, x: m.orb.x, y: m.orb.y };
      const st = m.stars.map((s) => ({ s, d: Math.hypot(s.x - x, s.y - y) })).sort((a, b) => a.d - b.d)[0];
      if (st && st.d < 16) return { hit: { kind: 'yildiz', i: st.s.i }, x: st.s.x, y: st.s.y };
    }
    for (let i = p.clouds - 1; i >= 0; i--) {
      const c = clouds[i], w = (c.s / 100) * q.w;
      const cx = (c.x / 100) * q.w + w / 2, cy = (c.y / 100) * q.h + w / 4;
      if (Math.abs(x - cx) < w * 0.46 && Math.abs(y - cy) < w * 0.2) return { hit: { kind: 'duman', i }, x: cx, y: cy };
    }
    return null;
  };

  const touch = !p.tell ? {} : {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button || !plan.current) return;
      const [x, y] = where(e);
      finger.current = { x, y, t: e.timeStamp, x0: x, y0: y, moved: false, rang: -1 };
      art.current!.setPointerCapture(e.pointerId);
      if (!still()) sway?.grab(...unit(x, y), (i) => plan.current!.frac[i] >= 1, 22 / plan.current.scale);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const f = finger.current;
      if (!f || !plan.current) return;
      const [x, y] = where(e);
      if (!f.moved && Math.hypot(x - f.x0, y - f.y0) < 7) return;
      if (!f.moved) { f.moved = true; p.onTouch?.(); setBubble(null); }
      const l = tulipAt(x, y);
      if (l >= 0 && l !== f.rang) ring(l);
      f.rang = l;
      if (sway && !still()) {
        const s = plan.current.scale, vx = ((x - f.x) / Math.max(4, e.timeStamp - f.t)) * 1000;
        const [ux, uy] = unit(x, y);
        if (sway.holding) sway.drag(ux, uy);
        else {
          sway.push(ux, uy, (x - f.x) / s, (f.y - y) / s);
          if (Math.abs(vx) > 380 && uy > 0.2 && Math.random() < 0.5 && plan.current.units.length && Math.abs(ux) < shape.half) drop(x, y, vx, 1);
        }
        wake();
      }
      f.x = x; f.y = y; f.t = e.timeStamp;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const f = finger.current;
      finger.current = null;
      if (sway?.holding) {
        sway.release();
        if (f?.moved) { const [x, y] = where(e); drop(x, y, 0, 4); }
        wake();
      }
      if (!f || f.moved) return;
      p.onTouch?.();
      const r = find(f.x0, f.y0);
      if (r?.hit.kind === 'lale') ring(r.hit.i);
      if (r?.hit.kind === 'duman') setShoved({ i: r.hit.i, way: f.x0 < r.x ? 1 : -1 });
      if (r?.hit.kind === 'meyve') navigator.vibrate?.(12);
      if (sway && !still()) { sway.push(...unit(f.x0, f.y0), 0.05, 0.02, 0.12); wake(); }
      const t = r && p.tell!(r.hit);
      setBubble(t ? { ...t, x: r.x, y: r.y } : null);
    },
    onPointerCancel: () => { finger.current = null; if (sway?.holding) { sway.release(); wake(); } },
  };

  const wing = box ? Math.round(Math.min(88, Math.max(54, Math.min(box.w, box.h) * 0.12))) : 54;

  return (
    <div className="scene" data-tone={sky?.tone} data-live={live || undefined} ref={root}>
      <div className="scene-art" role="img" aria-label={p.label} ref={art} {...touch}>
        {sky && <canvas ref={back} />}
        {clouds.slice(0, p.clouds).map((c, i) => <Cloud key={i} {...c} i={i} away={shoved?.i === i ? shoved.way : 0} />)}
        <canvas ref={ref} />
        {flakes.length > 0 && (
          <div className="fall" data-season={season} aria-hidden="true">
            {flakes.map((f) => <i key={f.i} style={{ left: `${f.x}%`, animationDuration: `${f.d}s`, animationDelay: `${f.o}s`, scale: `${f.s}` }} />)}
          </div>
        )}
      </div>
      {seats.map((s, i) => birds[i] && (
        <button key={birds[i].id} type="button" className="bird" data-state={birds[i].state} style={{ left: s.x, top: s.y, '--wing': `${wing}px`, '--flip': s.flip ? -1 : 1, animationDelay: `${0.5 + i * 0.25}s` } as React.CSSProperties}
          onClick={() => p.onBird?.(birds[i].id)} aria-label={birds[i].state === 'okundu' ? `${birds[i].from} yazdı, okudun` : `${birds[i].from} sana mektup gönderdi`}>
          <Bird state={birds[i].state} size={Math.round(wing * 0.86)} />
        </button>
      ))}
      {live && (
        <div role="status">
          {bubble && box && (
            <p key={bubble.title + bubble.text} className="tale" data-below={bubble.y < box.h * 0.34 || undefined}
              style={{ left: Math.min(box.w - 118, Math.max(118, bubble.x)), top: bubble.y }}><b>{bubble.title}</b>{bubble.text}</p>
          )}
        </div>
      )}
    </div>
  );
}
