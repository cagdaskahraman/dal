import { useEffect, useMemo, useRef, useState } from 'react';
import type { Species } from '../engine/persona';
import type { LetterState } from '../engine/letters';
import { skyFor } from '../engine/sky';
import { rng } from '../engine/rng';
import { drawTree, perches } from './draw';
import { drawSky } from './sky';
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

function Cloud({ x, y, s, flip, i }: { x: number; y: number; s: number; flip: boolean; i: number }) {
  return (
    <svg className="cloud" viewBox="0 0 120 60" aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `${-i * 3.7}s`, '--flip': flip ? -1 : 1 } as React.CSSProperties}>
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

export function TreeScene(p: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const shape = useMemo(() => generate(p.seed, p.species), [p.seed, p.species]);
  const growth = growthOf(p.days);
  const { count } = foliage(shape, growth, p.avoided);
  // Büyüme gözle görülür değişmedikçe yeniden çizme
  const g = Math.round(growth * 400) / 400;
  const played = useRef(false);

  // Gökyüzü on dakikada bir yenilenir, her saniye değil
  const slot = p.at ? Math.floor(p.at.getTime() / 600_000) : null;
  const sky = useMemo(() => (slot === null ? null : skyFor(new Date(slot * 600_000))), [slot]);
  const season = sky?.season;

  const clouds = useMemo(() => {
    const r = rng(p.seed ^ 0x77);
    return Array.from({ length: p.cloudTotal }, (_, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      return { x: -8 + col * 27 + r() * 12, y: 25 + row * 14 + r() * 6, s: 25 + r() * 15, flip: r() > 0.5, k: r() };
    }).sort((a, b) => a.k - b.k);
  }, [p.seed, p.cloudTotal]);

  const flakes = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: season ? FALL[season] : 0 }, (_, i) => ({ x: r() * 100, d: 9 + r() * 9, o: -r() * 18, s: 0.5 + r() * 0.8, i }));
  }, [season]);

  useEffect(() => {
    if (!sky || slot === null) return;
    const cv = back.current!;
    const d = new Date(slot * 600_000);
    const paint = () => {
      const f = fitCanvas(cv);
      if (f) drawSky(f.c, f.w, f.h, sky, { seed: p.seed, stars: p.stars ?? 0, hour: d.getHours() + d.getMinutes() / 60 });
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [sky, slot, p.seed, p.stars]);

  useEffect(() => {
    const cv = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || p.animate === false;
    let raf = 0;
    const paint = (reveal: number) => {
      const f = fitCanvas(cv);
      if (!f) return;
      setBox((b) => (b && b.w === f.w && b.h === f.h ? b : { w: f.w, h: f.h }));
      drawTree(f.c, f.w, f.h, { seed: p.seed, species: p.species, growth: g, count, fruits: p.fruits, knots: p.knots, tulips: p.tulips, room: p.room, season, reveal }, shape);
    };
    if (still || played.current || document.hidden) {
      paint(1);
      played.current = true;
    } else {
      const t0 = performance.now();
      const run = (t: number) => {
        const u = Math.min(1, (t - t0) / 1300);
        paint(1 - Math.pow(1 - u, 3));
        if (u < 1) raf = requestAnimationFrame(run);
        else played.current = true;
      };
      raf = requestAnimationFrame(run);
    }
    const ro = new ResizeObserver(() => { if (played.current) paint(1); });
    ro.observe(cv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [p.seed, p.species, g, count, p.fruits, p.knots, p.tulips, p.animate, p.room, season, shape]);

  const birds = p.birds?.slice(0, 5) ?? [];
  const seats = useMemo(() => (box && birds.length ? perches(shape, box.w, box.h, g, p.room, birds.length) : []), [box, birds.length, shape, g, p.room]);

  const wing = box ? Math.round(Math.min(88, Math.max(54, Math.min(box.w, box.h) * 0.12))) : 54;

  return (
    <div className="scene" data-tone={sky?.tone}>
      <div className="scene-art" role="img" aria-label={p.label}>
        {sky && <canvas ref={back} />}
        {clouds.slice(0, p.clouds).map((c, i) => <Cloud key={i} {...c} i={i} />)}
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
    </div>
  );
}
