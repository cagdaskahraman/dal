import { useEffect, useRef } from 'react';
import type { AppState } from '../engine/types';
import { ahead, STOPS, vision } from '../engine/travel';
import { date, money, num } from '../engine/format';

const MAX = STOPS.at(-1)!.days;
const K = Math.log1p(MAX);
/** Kaydırıcı logaritmiktir: ilk haftalar da on yıl da rahat seçilir. */
const toPos = (days: number) => (Math.log1p(days) / K) * 1000;
const toDays = (pos: number) => Math.expm1((pos / 1000) * K);
const JUMPS = STOPS.filter((s) => ['1a', '1y', '5y', '10y'].includes(s.id));

export interface Trip { days: number; other: boolean }
export const HOME_TRIP: Trip = { days: 0, other: false };


export function TravelPanel({ st, now, trip, set }: { st: AppState; now: Date; trip: Trip; set: (t: Trip) => void }) {
  const p = st.profile!;
  const raf = useRef(0);
  const cur = useRef(trip);
  cur.current = trip;
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const glide = (days: number) => {
    cancelAnimationFrame(raf.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return set({ ...cur.current, days });
    const a = toPos(cur.current.days), b = toPos(days), t0 = performance.now();
    const len = 500 + Math.abs(b - a) * 1.7;
    const run = (t: number) => {
      const u = Math.min(1, Math.max(0, (t - t0) / len));
      const e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      set({ ...cur.current, days: u === 1 ? days : toDays(a + (b - a) * e) });
      if (u < 1) raf.current = requestAnimationFrame(run);
    };
    raf.current = requestAnimationFrame(run);
  };

  const on = trip.days >= 0.5;
  const v = vision(st, now, trip.days);
  const m = (n: number) => money(n, p.currency, 0);
  return (
    <section className="travel" aria-label="Zaman yolculuğu">
      <div className="travel-bar">
        <label htmlFor="zaman">Zamanı ileri sar</label>
        {on && <button type="button" className="inline" onClick={() => glide(0)}>Bugüne dön</button>}
        <input id="zaman" type="range" min="0" max="1000" value={toPos(trip.days)} aria-valuetext={ahead(trip.days)}
          onChange={(e) => { cancelAnimationFrame(raf.current); const d = toDays(Number(e.target.value)); set({ ...trip, days: d < 0.5 ? 0 : d }); }} />
        <div className="travel-jumps">{JUMPS.map((s) => <button key={s.id} type="button" onClick={() => glide(s.days)}>{s.label}</button>)}</div>
      </div>
      {on && (
        <div className="travel-out">
          <div className="seg" role="group" aria-label="Hangi yol?">
            <button type="button" aria-pressed={!trip.other} onClick={() => set({ ...trip, other: false })}>Bu yol</button>
            <button type="button" aria-pressed={trip.other} onClick={() => set({ ...trip, other: true })}>İçseydin</button>
          </div>
          {trip.other ? (
            <p>Bugünden {date(v.at)} gününe kadar <b className="tnum">{num(v.other.smoked)} dal</b> daha yakar, <b className="tnum">{m(v.other.spent)}</b> daha verirdin. Bu yolda değilsin.</p>
          ) : (
            <p><b className="tnum">{num(v.avoided)} dal</b> içmemiş olacaksın, <b className="tnum">{m(v.saved)}</b> cebinde kalacak.{v.gained > 0 && <> Bedenin {v.gained} eşik daha geçecek. Sonuncusu: <b>{v.last}</b>.</>}</p>
          )}
          <p className="note">Bugünkü fiyat ve alışkanlığınla hesaplandı.</p>
        </div>
      )}
    </section>
  );
}

