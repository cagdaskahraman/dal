import { useRef, useState } from 'react';
import type { Stroke } from '../engine/types';
import { GROUNDS, GROUND_NAMES, PAINTS, PAINT_NAMES, StrokeArt } from './Tile';

interface Props {
  strokes: Stroke[];
  ground: number;
  onChange: (s: Stroke[], ground: number) => void;
}

const MAX_STROKES = 60;
const WIDTHS = [18, 40, 80];

/** Hazır bir çizgi: klavyeyle ya da eli yorgunken de çini yapılabilsin. */
function readyStroke(c: number, w: number): Stroke {
  const r = Math.random;
  const a = r() * 0.7;
  const d0 = 120 + r() * 420;
  const len = 180 + r() * 420;
  const bow = (r() - 0.5) * 300;
  const p: number[] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const d = d0 + len * u;
    const s = Math.sin(u * Math.PI) * bow;
    p.push(Math.round(Math.sin(a) * d + Math.cos(a) * s), Math.round(-Math.cos(a) * d + Math.sin(a) * s));
  }
  return { c, w, p };
}

export function DrawPad({ strokes, ground, onChange }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [live, setLive] = useState<Stroke | null>(null);
  const liveRef = useRef<Stroke | null>(null);
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);

  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = svg.current!.getBoundingClientRect();
    const f = (v: number, o: number, s: number) => Math.max(-1000, Math.min(1000, Math.round(((v - o) / s) * 2000 - 1000)));
    return [f(e.clientX, b.left, b.width), f(e.clientY, b.top, b.height)];
  };

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || strokes.length >= MAX_STROKES) return;
    svg.current!.setPointerCapture(e.pointerId);
    liveRef.current = { c: color, w: WIDTHS[width], p: point(e) };
    setLive(liveRef.current);
  };
  const move = (e: React.PointerEvent) => {
    const cur = liveRef.current;
    if (!cur) return;
    const p = [...cur.p];
    for (const ev of e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) {
      const [x, y] = point(ev);
      const n = p.length;
      if (Math.hypot(x - p[n - 2], y - p[n - 1]) > 22 && n < 600) p.push(x, y);
    }
    liveRef.current = { ...cur, p };
    setLive(liveRef.current);
  };
  const up = () => {
    if (!liveRef.current) return;
    onChange([...strokes, liveRef.current], ground);
    liveRef.current = null;
    setLive(null);
  };

  return (
    <div className="pad">
      <svg ref={svg} viewBox="-1000 -1000 2000 2000" className="pad-tile" role="img"
        aria-label={`Çini tuvali, ${strokes.length} çizgi. Klavyeyle çizmek için “Hazır motif ekle” düğmesini kullan.`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <StrokeArt strokes={live ? [...strokes, live] : strokes} ground={ground} />
        {!strokes.length && !live && <text className="pad-hint" textAnchor="middle" y="40" fill={ground === 1 ? '#fbfdfc' : '#10246b'}>Parmağınla çiz</text>}
      </svg>
      <div className="pad-tools">
        <div className="swatches" role="radiogroup" aria-label="Boya">
          {PAINTS.map((c, i) => (
            <button key={c} type="button" role="radio" aria-checked={color === i} aria-label={PAINT_NAMES[i]} className="swatch" style={{ background: c }} onClick={() => setColor(i)} />
          ))}
        </div>
        <div className="pad-row">
          <div className="brushes" role="radiogroup" aria-label="Fırça kalınlığı">
            {WIDTHS.map((w, i) => (
              <button key={w} type="button" role="radio" aria-checked={width === i} aria-label={['İnce fırça', 'Orta fırça', 'Kalın fırça'][i]} className="brush" onClick={() => setWidth(i)}>
                <i style={{ width: 6 + i * 7, height: 6 + i * 7 }} />
              </button>
            ))}
          </div>
          <button type="button" className="btn ghost" onClick={() => onChange(strokes, (ground + 1) % GROUNDS.length)} aria-label={`Zemini değiştir, şimdi ${GROUND_NAMES[ground]}`}>Zemin</button>
          <button type="button" className="btn ghost" disabled={strokes.length >= MAX_STROKES} onClick={() => onChange([...strokes, readyStroke(color, WIDTHS[width])], ground)} aria-label="Hazır motif ekle">Motif</button>
          <button type="button" className="btn ghost" disabled={!strokes.length} onClick={() => onChange(strokes.slice(0, -1), ground)}>Geri al</button>
        </div>
      </div>
    </div>
  );
}
