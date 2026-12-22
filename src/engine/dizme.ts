/** "Karo diz": süresiz, kaybetmesi olmayan yerleştirme oyunu. Satır ya da sütun dolunca karolar fırına girer. */
export const SIZE = 8;
export type Cell = number;
export type Board = Cell[];
export interface Piece { id: number; cells: [number, number][]; color: number }

const SHAPES: [number, number][][] = [
  [[0, 0]],
  [[0, 0], [1, 0]], [[0, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
];

export const COLORS = 4;
export const emptyBoard = (): Board => Array<Cell>(SIZE * SIZE).fill(0);

export const box = (p: Piece) => ({ w: Math.max(...p.cells.map((c) => c[0])) + 1, h: Math.max(...p.cells.map((c) => c[1])) + 1 });

export function fits(b: Board, p: Piece, x: number, y: number): boolean {
  return p.cells.every(([dx, dy]) => {
    const cx = x + dx, cy = y + dy;
    return cx >= 0 && cy >= 0 && cx < SIZE && cy < SIZE && !b[cy * SIZE + cx];
  });
}

export function anyFit(b: Board, p: Piece): boolean {
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (fits(b, p, x, y)) return true;
  return false;
}

/** Yerleştirir, dolan satır ve sütunları boşaltır. `fired`: fırına giren hücreler */
export function place(b: Board, p: Piece, x: number, y: number): { board: Board; fired: number[]; lines: number } {
  const next = [...b];
  for (const [dx, dy] of p.cells) next[(y + dy) * SIZE + x + dx] = p.color;
  const fired = new Set<number>();
  let lines = 0;
  for (let i = 0; i < SIZE; i++) {
    const row = Array.from({ length: SIZE }, (_, k) => i * SIZE + k);
    const col = Array.from({ length: SIZE }, (_, k) => k * SIZE + i);
    for (const line of [row, col]) if (line.every((c) => next[c])) { lines++; line.forEach((c) => fired.add(c)); }
  }
  for (const c of fired) next[c] = 0;
  return { board: next, fired: [...fired], lines };
}

/** Üç parça verir. En az biri mutlaka sığar, tahta tamamen doluysa null. */
export function deal(b: Board, rand: () => number, id = 0): Piece[] | null {
  // Elde üç ayrı renk olur
  const first = Math.floor(rand() * COLORS);
  const make = (k: number, i: number): Piece => ({ id: id + i, cells: SHAPES[k], color: 1 + ((first + i) % COLORS) });
  const out = [0, 1, 2].map((i) => make(Math.floor(rand() * SHAPES.length), i));
  if (out.some((p) => anyFit(b, p))) return out;
  const ok = SHAPES.map((_, k) => k).filter((k) => anyFit(b, make(k, 0)));
  if (!ok.length) return null;
  out[0] = make(ok[Math.floor(rand() * ok.length)], 0);
  return out;
}

export const stuck = (b: Board, ps: Piece[]) => ps.length > 0 && !ps.some((p) => anyFit(b, p));
