import { useEffect, useRef, useState } from 'react';
import { recipe, RECIPES, sprinkle, stroke, steps, Tray, type Op, type Recipe } from '../engine/ebru';
import { PAINTS, PAINT_NAMES } from './Tile';

/** Kitreli su */
const WATER = '#eaf0ee';

export function paintTray(c: CanvasRenderingContext2D, size: number, t: Tray) {
  const k = size / 2000;
  c.save();
  c.fillStyle = WATER;
  c.fillRect(0, 0, size, size);
  c.scale(k, k);
  c.translate(1000, 1000);
  c.lineJoin = 'round';
  // Komşu boyaların arasından su sızmasın diye her leke kendi rengiyle bir tel kalın
  c.lineWidth = 1.1 / k;
  for (const b of t.blobs) {
    c.fillStyle = c.strokeStyle = PAINTS[b.c] ?? PAINTS[0];
    c.beginPath();
    c.moveTo(b.p[0], b.p[1]);
    for (let i = 1; i < b.n; i++) c.lineTo(b.p[i * 2], b.p[i * 2 + 1]);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

const pics = new Map<string, HTMLCanvasElement>();
function picture(id: string, ops: Op[]): HTMLCanvasElement {
  let cv = pics.get(id);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = cv.height = 520;
    paintTray(cv.getContext('2d')!, 520, Tray.from(ops, 34, 14_000));
    pics.set(id, cv);
  }
  return cv;
}

/** Panodaki ebru. Görünene kadar hesaplanmaz, bir kez hesaplanınca saklanır. */
export function EbruArt({ id, ops, label }: { id: string; ops: Op[]; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(() => cv.getContext('2d')!.drawImage(picture(id, ops), 0, 0));
    }, { rootMargin: '200px' });
    io.observe(cv);
    return () => io.disconnect();
  }, [id, ops]);
  return <canvas ref={ref} width={520} height={520} className="tile" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** Duvar kâğıdı olacak kadar büyük görsel */
export function ebruBlob(ops: Op[], size = 2048): Promise<Blob | null> {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  paintTray(cv.getContext('2d')!, size, Tray.from(ops, 7, 200_000));
  return new Promise((r) => cv.toBlob(r, 'image/png'));
}

type Mode = 'damla' | 'biz' | 'tarak';
const MODES: [Mode, string][] = [['damla', 'Damlat'], ['biz', 'Biz'], ['tarak', 'Tarak']];
const SAY: Record<Mode, string> = {
  damla: 'Dokun, damlasın. Basılı tut, büyüsün.',
  biz: 'Boyanın içinden çizgi çek.',
  tarak: 'Tekneyi boydan boya tara.',
};

/** Teknenin durumu üstteki ekranda durur: araç değiştirince ebru kaybolmaz. */
export const newTray = () => new Tray();

export function EbruPad({ tray, onChange }: { tray: Tray; onChange: (t: Tray) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('damla');
  const [color, setColor] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const cur = useRef(tray);
  cur.current = tray;
  const hand = useRef<{ x: number; y: number; hx: number; hy: number; deg: number | null; from: number } | null>(null);
  const raf = useRef(0);
  const queue = useRef<Op[]>([]);
  const dirty = useRef(true);

  useEffect(() => {
    const el = cv.current!;
    let last = performance.now();
    const fit = () => {
      const s = Math.round(el.clientWidth * Math.min(2.5, devicePixelRatio || 1));
      if (s && el.width !== s) { el.width = el.height = s; dirty.current = true; }
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const run = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const h = hand.current, tr = cur.current;
      // Basılı tutulan damla sabit debiyle büyür
      if (h && h.deg === null && h.from >= 0 && !tr.full) {
        tr.apply(['d', colorRef.current, h.x, h.y, Math.sqrt(dt * 21_000)], true);
        dirty.current = true;
      }
      if (queue.current.length) {
        const n = queue.current[0][0] === 'd' ? 1 : 2;
        for (const op of queue.current.splice(0, n)) tr.apply(op, op[0] !== 'd');
        dirty.current = true;
        if (!queue.current.length) { setBusy(false); onChangeRef.current(tr); }
      }
      if (dirty.current && el.width) { paintTray(el.getContext('2d')!, el.width, tr); dirty.current = false; }
      raf.current = requestAnimationFrame(run);
    };
    raf.current = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(raf.current); ro.disconnect(); };
  }, []);
  const colorRef = useRef(color);
  colorRef.current = color;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => { dirty.current = true; }, [tray]);

  // Ekrandan çıkarken ustanın yarım bıraktığı hareketler tamamlanır
  useEffect(() => () => { for (const op of queue.current) cur.current.apply(op, op[0] !== 'd'); queue.current = []; }, []);

  const mark = () => setMarks((m) => [...m, tray.ops.length]);
  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = cv.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - b.left) / b.width) * 2000 - 1000), Math.round(((e.clientY - b.top) / b.height) * 2000 - 1000)];
  };
  const down = (e: React.PointerEvent) => {
    if (e.button || busy || tray.full) return;
    cv.current!.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    mark();
    if (mode === 'damla') tray.apply(['d', color, x, y, 42]);
    hand.current = { x, y, hx: x, hy: y, deg: mode === 'damla' ? null : -1, from: mode === 'damla' ? 0 : -1 };
    dirty.current = true;
  };
  const move = (e: React.PointerEvent) => {
    const h = hand.current;
    if (!h || tray.full) return;
    for (const ev of e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) {
      const [x, y] = point(ev);
      const d = Math.hypot(x - h.x, y - h.y);
      if (mode === 'damla') {
        // Kayan parmak ardında damla dizisi bırakır
        if (d < 130) continue;
        tray.apply(['d', color, x, y, 42]);
      } else if (mode === 'biz') {
        if (d < 26) continue;
        tray.apply(stroke(46, h.x, h.y, x, y), true);
      } else {
        if (h.deg === -1) {
          if (d < 50) continue;
          // Tarak ilk çekildiği yönde gider; dörtte bir turun yakınına oturur
          const a = (Math.atan2(y - h.y, x - h.x) * 180) / Math.PI;
          h.deg = Math.abs(a - Math.round(a / 90) * 90) < 14 ? ((Math.round(a / 90) * 90) + 360) % 360 : Math.round(a + 360) % 360;
        }
        const r = (h.deg! * Math.PI) / 180;
        const pull = (x - h.x) * Math.cos(r) + (y - h.y) * Math.sin(r);
        if (pull < 14) continue;
        const op: Op = ['t', h.hx, h.hy, h.deg!, Math.round(pull * 0.45 * 10) / 10, 190];
        tray.apply(op, h.from === 1);
        h.from = 1;
      }
      h.x = x;
      h.y = y;
      dirty.current = true;
    }
  };
  const up = () => { if (hand.current) { hand.current = null; onChange(tray); } };

  const undo = () => {
    const at = marks[marks.length - 1];
    if (at === undefined) return;
    setMarks(marks.slice(0, -1));
    onChange(Tray.from(tray.ops.slice(0, at)));
  };
  const play = (ops: Op[], fresh: boolean) => {
    const t = fresh ? new Tray() : tray;
    if (fresh) setMarks([0]); else mark();
    cur.current = t;
    onChange(t);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ops.forEach((o) => t.apply(o)); dirty.current = true; return; }
    setBusy(true);
    queue.current = ops.flatMap(steps);
  };

  return (
    <div className="pad ebru">
      <div className="pad-tray">
        <canvas ref={cv} className="pad-tile" role="img" aria-label={`Ebru teknesi, ${tray.ops.length} hareket. Klavyeyle yapmak için ustanın desenlerinden birini seç.`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {!tray.ops.length && !busy && <p className="tray-hint">{SAY[mode]}</p>}
      </div>
      <div className="pad-tools">
        <div className="seg three" role="group" aria-label="El aleti">
          {MODES.map(([k, t]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}>{t}</button>)}
        </div>
        <div className="swatches" role="radiogroup" aria-label="Boya">
          {PAINTS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={color === i} aria-label={PAINT_NAMES[i]} className="swatch" style={{ background: c }} onClick={() => { setColor(i); setMode('damla'); }} />)}
        </div>
        <div className="pad-row">
          <button type="button" className="btn ghost" disabled={busy || tray.full} onClick={() => play(sprinkle(color, 14, Math.random), false)}>Fırçayla serp</button>
          <button type="button" className="btn ghost" disabled={busy || !marks.length} onClick={undo}>Geri al</button>
          <button type="button" className="btn ghost" disabled={busy || !tray.ops.length} onClick={() => { setMarks([]); onChange(new Tray()); }}>Tekneyi boşalt</button>
        </div>
        <p className="pad-say" role="status">{tray.full ? 'Tekne doldu. Bu haliyle panoya asabilir ya da boşaltabilirsin.' : SAY[mode]}</p>
        <div className="pad-row" role="group" aria-label="Usta göstersin">
          <span className="chips-label">Usta göstersin</span>
          {(Object.keys(RECIPES) as Recipe[]).map((k) => <button key={k} type="button" className="btn ghost" disabled={busy} onClick={() => play(recipe(k, Math.floor(Math.random() * 1e9)), true)}>{RECIPES[k]}</button>)}
        </div>
      </div>
    </div>
  );
}
