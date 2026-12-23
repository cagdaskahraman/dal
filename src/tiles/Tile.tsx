import { useId } from 'react';
import type { Family } from '../engine/achievements';
import type { Stroke, Tile } from '../engine/types';
import { hash } from '../engine/rng';
import { EbruArt } from './Ebru';

const C = { co: '#1c3fa3', de: '#10246b', wh: '#fbfdfc', tu: '#2fb1ae', tl: '#8fdcd3', cr: '#e2452f', em: '#1d8a63' };

/** Çizim paleti ve zeminler. Sıra kayıtlarda saklanır, değiştirme. */
export const PAINTS = [C.co, C.tu, C.cr, C.em, C.wh, C.de];
export const PAINT_NAMES = ['Kobalt', 'Turkuaz', 'Mercan', 'Zümrüt', 'Beyaz', 'Lacivert'];
export const GROUNDS = [C.wh, C.co, C.tl, C.cr];
export const GROUND_NAMES = ['Beyaz', 'Kobalt', 'Açık turkuaz', 'Mercan'];

const petal = (l: number, w: number, b = 0) =>
  `M0 ${-b}C${w} ${-b - l * 0.3} ${w * 0.8} ${-b - l * 0.75} 0 ${-b - l}C${-w * 0.8} ${-b - l * 0.75} ${-w} ${-b - l * 0.3} 0 ${-b}Z`;
const tulipPath = 'M0 0C9 -2 6 -13 8 -24C3 -18 2 -20 0 -25C-2 -20 -3 -18 -8 -24C-6 -13 -9 -2 0 0Z';

function Ring({ n, d, fill, stroke, off = 0, sw = 1 }: { n: number; d: string; fill: string; stroke: string; off?: number; sw?: number }) {
  return (
    <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
      {Array.from({ length: n }, (_, i) => <path key={i} d={d} transform={`rotate(${(360 / n) * (i + off)})`} />)}
    </g>
  );
}

function Corners({ a, b, line }: { a: string; b: string; line: string }) {
  return (
    <>
      {[[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
          <Ring n={12} d={petal(19, 6)} fill={a} stroke={line} off={0.5} />
          <circle r="7" fill={b} stroke={line} />
        </g>
      ))}
    </>
  );
}

function Motif({ id, family, raw }: { id: string; family: Family; raw: boolean }) {
  const h = hash(id);
  const v = h % 3;
  const p = (c: string) => (raw ? 'none' : c);
  const line = raw ? 'var(--raw-line)' : C.de;
  const ground = raw ? 'var(--raw)' : family === 'dal' ? C.co : family === 'kriz' ? C.tl : family === 'ozel' ? C.de : C.wh;
  const n = [8, 6, 10][v];
  const lightLine = raw ? line : family === 'dal' || family === 'ozel' ? C.tl : C.de;
  return (
    <>
      <rect width="100" height="100" fill={ground} />
      <Corners a={p(family === 'dal' || family === 'ozel' ? C.tu : family === 'kriz' ? C.wh : C.tl)} b={p(C.cr)} line={lightLine} />
      <g transform="translate(50 50)">
        {family === 'saglik' && (
          <>
            <Ring n={n} d={petal(18, 5, 19)} fill={p(C.em)} stroke={line} off={0.5} />
            <Ring n={n} d={petal(30, 10)} fill={p(C.co)} stroke={line} />
            <Ring n={n} d={petal(19, 6)} fill={p(C.tl)} stroke={line} off={0.5} />
            <circle r="6.5" fill={p(C.cr)} stroke={line} />
          </>
        )}
        {family === 'dal' && (
          <>
            <circle r="25" fill="none" stroke={raw ? line : C.tl} strokeWidth="2" />
            {Array.from({ length: n - 2 }, (_, i) => (
              <g key={i} transform={`rotate(${(360 / (n - 2)) * i}) translate(0 -25)`}>
                <path d={petal(12, 3.4)} transform="rotate(70)" fill={p(C.em)} stroke={line} />
                <Ring n={5} d={petal(9.5, 5)} fill={p(C.wh)} stroke={line} />
                <circle r="2.6" fill={p(C.cr)} stroke={line} strokeWidth=".6" />
              </g>
            ))}
            <Ring n={5} d={petal(14, 7.5)} fill={p(v === 1 ? C.tl : C.wh)} stroke={line} />
            <circle r="4" fill={p(C.cr)} stroke={line} />
          </>
        )}
        {family === 'para' && (
          <>
            <Ring n={8} d={petal(23, 6, 14)} fill={p(v === 1 ? C.tu : C.em)} stroke={line} off={0.5} />
            <circle r="18" fill={p(C.cr)} stroke={line} strokeWidth="1.4" />
            <path d="M-6 -17L-9 -28L-3 -22L0 -30L3 -22L9 -28L6 -17Z" fill={p(C.cr)} stroke={line} strokeLinejoin="round" />
            <ellipse rx="9" ry="12" cy="1" fill={p(C.wh)} stroke={line} />
            {[[0, -6], [-4, -1], [4, -1], [0, 3], [-3, 7], [3, 7]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" fill={p(C.cr)} stroke={line} strokeWidth=".5" />)}
          </>
        )}
        {family === 'kriz' && (
          <>
            {[[0, -14], [-15, 10], [15, 10]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="11.5" fill={p(i === v ? C.cr : C.co)} stroke={line} />
                <circle r="7.5" cy="2.6" fill={p(C.wh)} stroke={line} />
                <circle r="3.6" cy="4.8" fill={p(i === v ? C.co : C.cr)} stroke={line} />
              </g>
            ))}
            <path d="M-34 30C-22 22 -12 38 0 30S22 22 34 30M-34 -30C-22 -38 -12 -22 0 -30S22 -38 34 -30" fill="none" stroke={raw ? line : C.cr} strokeWidth="4" strokeLinecap="round" />
          </>
        )}
        {family === 'ozel' && (
          <>
            <Ring n={8} d={petal(26, 4.5, 6)} fill={p(C.em)} stroke={lightLine} off={0.5} sw={0.7} />
            {[0, 90, 180, 270].map((a, i) => (
              <path key={a} d={tulipPath} transform={`rotate(${a + (v === 1 ? 45 : 0)}) translate(0 -8) scale(1.15)`} fill={p(i % 2 ? C.wh : C.cr)} stroke={lightLine} strokeWidth=".8" />
            ))}
            <circle r="6" fill={p(C.tl)} stroke={lightLine} />
          </>
        )}
      </g>
    </>
  );
}

/** Duvarın son sırasını tamamlayan boş karolar. Dar ekranda 4, geniş ekranda 8 sütun. */
export function Fillers({ count }: { count: number }) {
  const narrow = (4 - (count % 4)) % 4;
  const wide = (8 - (count % 8)) % 8;
  return (
    <>
      {Array.from({ length: wide }, (_, i) => (
        <svg key={i} viewBox="0 0 100 100" className={i < narrow ? 'tile' : 'tile wide-only'} aria-hidden="true">
          <rect width="100" height="100" fill="var(--raw)" />
          <Corners a="none" b="none" line="var(--raw-line)" />
        </svg>
      ))}
    </>
  );
}

/** Kazanılmamış karo çizgi halindedir, ilerledikçe alttan yukarı sırlanır. */
export function AwardTile({ id, family, ratio, done }: { id: string; family: Family; ratio: number; done: boolean }) {
  const clip = useId();
  const r = done ? 1 : Math.min(0.96, ratio);
  return (
    <svg viewBox="0 0 100 100" className="tile" aria-hidden="true">
      {!done && <Motif id={id} family={family} raw />}
      {r > 0.02 && (
        <>
          {!done && <clipPath id={clip}><rect x="0" y={100 - r * 100} width="100" height={r * 100} /></clipPath>}
          <g clipPath={done ? undefined : `url(#${clip})`}><Motif id={id} family={family} raw={false} /></g>
        </>
      )}
    </svg>
  );
}

export const FOLD = 8;

/** Bir çizgiyi yumuşatılmış SVG yoluna çevirir. */
export function strokePath(p: number[]): string {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

export function StrokeArt({ strokes, ground }: { strokes: Stroke[]; ground: number }) {
  const id = useId();
  return (
    <>
      <rect x="-1000" y="-1000" width="2000" height="2000" fill={GROUNDS[ground] ?? GROUNDS[0]} />
      <defs>
        <g id={id} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => <path key={i} d={strokePath(s.p)} stroke={PAINTS[s.c] ?? PAINTS[0]} strokeWidth={s.w} />)}
        </g>
      </defs>
      {Array.from({ length: FOLD }, (_, i) => (
        <g key={i} transform={`rotate(${(360 / FOLD) * i})`}>
          <use href={`#${id}`} />
          <use href={`#${id}`} transform="scale(-1 1)" />
        </g>
      ))}
    </>
  );
}

export function DrawnTile({ tile, label }: { tile: Tile; label?: string }) {
  if (tile.ebru) return <EbruArt id={tile.id} ops={tile.ebru} label={label} />;
  return (
    <svg viewBox="-1000 -1000 2000 2000" className="tile" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <StrokeArt strokes={tile.strokes} ground={tile.ground} />
    </svg>
  );
}
