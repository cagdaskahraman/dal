import { useEffect, useRef, useState } from 'react';
import { anyFit, box, deal, emptyBoard, fits, place, SIZE, stuck, type Board, type Piece } from '../engine/dizme';

export interface Game { board: Board; hand: (Piece | null)[]; lines: number; note: string }
const freshHand = (b: Board) => deal(b, Math.random, Date.now()) ?? [];
export const newGame = (): Game => { const board = emptyBoard(); return { board, hand: freshHand(board), lines: 0, note: '' }; };

const FILL = ['', '#1c3fa3', '#2fb1ae', '#fbfdfc', '#1d8a63'];
const NAMES = ['boş', 'kobalt', 'turkuaz', 'beyaz', 'zümrüt'];

/** Her rengin motifi de farklı: renk ayırt etmek gerekmez */
function Karo({ c }: { c: number }) {
  const light = c === 3;
  const a = light ? '#1c3fa3' : '#fbfdfc';
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect width="20" height="20" fill={FILL[c]} />
      {c === 1 && [0, 90, 180, 270].map((r) => <ellipse key={r} cx="10" cy="5.500" rx="2.300" ry="3.700" fill={a} transform={`rotate(${r} 10 10)`} />)}
      {c === 2 && <path d="M10 3l7 7-7 7-7-7z" fill={a} />}
      {c === 3 && [0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} cx="10" cy="5.500" rx="1.800" ry="3.200" fill={a} transform={`rotate(${r} 10 10)`} />)}
      {c === 4 && <path d="M10 17C4 14 5 9 4.500 3.500L8 7l2-4 2 4 3.500-3.500C15 9 16 14 10 17z" fill={a} />}
      {c !== 2 && <circle cx="10" cy="10" r="1.700" fill="#e2452f" />}
      {c === 2 && <circle cx="10" cy="10" r="2.400" fill="#10246b" />}
      <rect x=".5" y=".5" width="19" height="19" fill="none" stroke="#10246b" strokeOpacity=".55" />
    </svg>
  );
}

export function Dizme({ game, set }: { game: Game; set: (g: Game) => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; lift: number } | null>(null);
  const [fire, setFire] = useState<number[]>([]);
  const from = useRef({ x: 0, y: 0, moved: false });

  useEffect(() => {
    if (!fire.length) return;
    const id = setTimeout(() => setFire([]), 520);
    return () => clearTimeout(id);
  }, [fire]);

  const drop = (i: number, x: number, y: number) => {
    const p = game.hand[i];
    if (!p || !fits(game.board, p, x, y)) return false;
    const r = place(game.board, p, x, y);
    let board = r.board, note = r.lines ? (r.lines > 1 ? `${r.lines} sıra birden fırına girdi` : 'Bir sıra fırına girdi') : '';
    let hand = game.hand.map((q, k) => (k === i ? null : q));
    if (hand.every((q) => !q)) hand = freshHand(board);
    // Kaybetmek yok: yer kalmazsa tahta fırına boşaltılır
    if (stuck(board, hand.filter((q): q is Piece => !!q)) || !hand.length) {
      board = emptyBoard();
      hand = freshHand(board);
      note = 'Tahta doldu, hepsi fırına girdi. Yeni tahta.';
    }
    setFire(r.fired);
    if (r.lines) navigator.vibrate?.(18);
    setPick(null);
    set({ board, hand, lines: game.lines + r.lines, note });
    return true;
  };

  /** Dokunulan kareyi örten ilk uygun yer */
  const tap = (cell: number) => {
    if (pick === null) return;
    const p = game.hand[pick];
    if (!p) return;
    const x = cell % SIZE, y = Math.floor(cell / SIZE);
    for (const [dx, dy] of p.cells) if (drop(pick, x - dx, y - dy)) return;
    set({ ...game, note: 'Buraya sığmıyor. Başka bir yer dene.' });
  };

  const target = (p: Piece, x: number, y: number, lift: number) => {
    const r = grid.current!.getBoundingClientRect();
    const s = r.width / SIZE, b = box(p);
    // Kenardan bir kare taşan bırakış içeri çekilir
    const snap = (v: number, size: number) => { const k = Math.round(v), max = SIZE - size; return k === -1 ? 0 : k === max + 1 ? max : k; };
    return { cx: snap((x - r.left) / s - b.w / 2, b.w), cy: snap((y - lift - r.top) / s - b.h / 2, b.h), s };
  };

  const p = drag && game.hand[drag.i];
  const aim = p && drag ? target(p, drag.x, drag.y, drag.lift) : null;
  const ok = !!(p && aim && fits(game.board, p, aim.cx, aim.cy));
  const ghost = new Set(ok && p && aim ? p.cells.map(([dx, dy]) => (aim.cy + dy) * SIZE + aim.cx + dx) : []);

  return (
    <div className="dizme">
      <div className="dz-grid" ref={grid} role="group" aria-label="Tahta">
        {game.board.map((c, i) => (
          <button key={i} type="button" data-ghost={ghost.has(i) || undefined} data-fire={fire.includes(i) || undefined} tabIndex={pick === null ? -1 : 0}
            aria-label={`${Math.floor(i / SIZE) + 1}. sıra ${(i % SIZE) + 1}. sütun, ${NAMES[c]}`} onClick={() => tap(i)}>
            {c > 0 && <Karo c={c} />}
            {ghost.has(i) && p && <Karo c={p.color} />}
          </button>
        ))}
      </div>
      <div className="dz-hand" role="group" aria-label="Elindeki parçalar">
        {game.hand.map((q, i) => q ? (
          <button key={q.id} type="button" aria-pressed={pick === i} data-dead={!anyFit(game.board, q) || undefined} data-drag={drag?.i === i || undefined}
            aria-label={`${q.cells.length} karoluk ${NAMES[q.color]} parça`}
            onClick={() => { if (!from.current.moved) setPick(pick === i ? null : i); }}
            onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              if (!from.current.moved && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) < 7) return;
              from.current.moved = true;
              setPick(null);
              setDrag({ i, x: e.clientX, y: e.clientY, lift: e.pointerType === 'mouse' ? 0 : 58 });
            }}
            onPointerUp={(e) => {
              if (from.current.moved && drag) { const t = target(q, e.clientX, e.clientY, drag.lift); drop(i, t.cx, t.cy); }
              setDrag(null);
            }}
            onPointerCancel={() => setDrag(null)}>
            <Shape p={q} />
          </button>
        ) : <span key={`bos${i}`} />)}
      </div>
      <p className="dz-note" role="status">{game.note || (game.lines ? `${game.lines} sıra fırınladın` : 'Parçayı tahtaya sürükle. Dolan sıra fırına girer.')}</p>
      {p && drag && aim && (
        <div className="dz-fly" style={{ left: drag.x, top: drag.y - drag.lift, width: aim.s * box(p).w }}><Shape p={p} /></div>
      )}
    </div>
  );
}

function Shape({ p }: { p: Piece }) {
  const b = box(p);
  return (
    <div className="dz-shape" style={{ gridTemplateColumns: `repeat(${b.w}, 1fr)`, '--w': b.w } as React.CSSProperties}>
      {p.cells.map(([x, y]) => <i key={`${x}${y}`} style={{ gridColumn: x + 1, gridRow: y + 1 }}><Karo c={p.color} /></i>)}
    </div>
  );
}
