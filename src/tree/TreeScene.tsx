import { useEffect, useMemo, useRef } from 'react';
import type { Species } from '../engine/persona';
import { rng } from '../engine/rng';
import { drawTree } from './draw';
import { foliage, generate, growthOf } from './generate';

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
}

/** İznik "bulut" motifi. Burada duman: her sağlık eşiği birini dağıtır. */
function Cloud({ x, y, s, flip, i }: { x: number; y: number; s: number; flip: boolean; i: number }) {
  return (
    <svg className="cloud" viewBox="0 0 120 60" aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `${-i * 3.7}s`, '--flip': flip ? -1 : 1 } as React.CSSProperties}>
      <path d="M4 47c13 3 23 1 30-4 6 5 17 5 23-1 6 6 18 6 24 0 7 4 21 3 35-8-9 3-17 3-22-1 5-9-4-18-13-14-2-11-17-15-25-6-9-8-25-2-24 10-9-3-18 5-14 14-3 5-8 8-14 10z" />
      <path className="cloud-line" d="M27 33c-1-7 9-9 11-3 1 4-5 6-6 2M47 24c0-9 13-10 14-2 0 5-7 6-8 1M71 31c0-7 11-8 12-1 0 4-6 5-6 1" />
    </svg>
  );
}

export function TreeScene(p: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shape = useMemo(() => generate(p.seed, p.species), [p.seed, p.species]);
  const growth = growthOf(p.days);
  const { count } = foliage(shape, growth, p.avoided);
  // Büyüme gözle görülür değişmedikçe yeniden çizme
  const g = Math.round(growth * 400) / 400;
  const played = useRef(false);

  const sky = useMemo(() => {
    const r = rng(p.seed ^ 0x77);
    return Array.from({ length: p.cloudTotal }, (_, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      return { x: -8 + col * 27 + r() * 12, y: 25 + row * 14 + r() * 6, s: 25 + r() * 15, flip: r() > 0.5, k: r() };
    }).sort((a, b) => a.k - b.k);
  }, [p.seed, p.cloudTotal]);

  useEffect(() => {
    const cv = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || p.animate === false;
    let raf = 0;
    const paint = (reveal: number) => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2.5, devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const c = cv.getContext('2d')!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      drawTree(c, w, h, { seed: p.seed, species: p.species, growth: g, count, fruits: p.fruits, knots: p.knots, tulips: p.tulips, room: p.room, reveal }, shape);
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
  }, [p.seed, p.species, g, count, p.fruits, p.knots, p.tulips, p.animate, p.room, shape]);

  return (
    <div className="scene" role="img" aria-label={p.label}>
      {sky.slice(0, p.clouds).map((c, i) => <Cloud key={i} {...c} i={i} />)}
      <canvas ref={ref} />
    </div>
  );
}
