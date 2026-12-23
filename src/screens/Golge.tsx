import { useEffect, useRef, useState } from 'react';
import type { AppState, Trigger } from '../engine/types';
import { answer, FAREWELL, OPENING, play, stature, strong, type Reply, type Round } from '../engine/golge';
import { persona } from '../engine/persona';
import { Kukla } from '../golge/hareket';
import { chimney, drawHero, drawSmoker, INKS } from '../golge/kukla';
import { mumble, tef } from '../audio/perde';
import { Icon } from '../ui/kit';

/** Oyunun durumu Kriz ekranında tutulur: araç değiştirince perde baştan başlamaz. */
export interface Show { rounds: Round[]; i: number; won: number; fed: number; line: string; tip: string; out: string[]; best: string; over: boolean }
export const newShow = (st: AppState, trigger?: Trigger): Show => {
  const rounds = play(st, new Date(), trigger, Math.floor(Math.random() * 1e9));
  return { rounds, i: 0, won: 0, fed: 0, line: OPENING, tip: '', out: [], best: '', over: false };
};

const ROBES = [INKS.tu, INKS.em, INKS.co, INKS.tl];
const FLOWER: Record<string, string> = { nar: '#ffffff', erik: '#ffffff', badem: INKS.tl };
interface Puff { x: number; y: number; r: number; life: number; vx: number; s: number }

export function Golge({ st, show, set }: { st: AppState; show: Show; set: (s: Show) => void }) {
  const p = st.profile!;
  const cv = useRef<HTMLCanvasElement>(null);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const [cry, setCry] = useState<{ text: string; k: number; mine?: boolean } | null>(null);
  const tall = show.over ? 0.16 : stature(show.won, show.fed, show.rounds.length);
  const cast = useRef<{ me: Kukla; him: Kukla } | null>(null);
  cast.current ??= { me: new Kukla(0.62, 1, 1), him: new Kukla(1.9, show.over ? 0.16 : tall, -1) };
  const width = useRef(2.4);
  const over = useRef(show.over);
  over.current = show.over;
  const wake = useRef<() => void>(() => {});

  useEffect(() => { cast.current!.him.target = tall; wake.current(); }, [tall]);
  useEffect(() => {
    if (!cry) return;
    const id = setTimeout(() => setCry(null), cry.mine ? 2600 : 1300);
    return () => clearTimeout(id);
  }, [cry]);

  const speak = (text: string, who: 'sen' | 'efendi') => {
    const k = who === 'sen' ? cast.current!.me : cast.current!.him;
    k.say(Math.min(2.6, 0.5 + text.length * 0.035));
    if (soundRef.current) mumble(text, who);
    wake.current();
  };

  useEffect(() => {
    const el = cv.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { me, him } = cast.current!;
    const robe = ROBES[p.seed % ROBES.length], flower = FLOWER[persona(p).species] ?? INKS.em;
    let raf = 0, last = performance.now(), hit = 0;
    let smoke: Puff[] = [], owe = 0;
    const draw = (t: number) => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2.5, devicePixelRatio || 1);
      if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      const c = el.getContext('2d')!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const floor = h * 0.93, unit = h * 0.74;
      width.current = w / unit;
      me.home = width.current * 0.27;
      him.home = over.current ? width.current + 0.6 : width.current * 0.73;
      // Bez perde: arkadaki kandilin ışığı üç halkada söner
      const flick = calm ? 0 : Math.sin(t / 140) * 0.006 + Math.sin(t / 53) * 0.004;
      c.fillStyle = '#e9b765';
      c.fillRect(0, 0, w, h);
      for (const [r, f] of [[0.74, '#f4cd83'], [0.56, '#fbe0a6'], [0.36, '#fff1cb']] as const) {
        c.fillStyle = f;
        c.beginPath();
        c.ellipse(w / 2, h * 0.52, w * (r + flick), h * (r * 1.16 + flick), 0, 0, 7);
        c.fill();
      }
      // Perde gazeli yazılan yer: zeminde lale sırası
      c.fillStyle = INKS.de;
      c.fillRect(0, floor, w, h - floor);
      const sticks = (k: Kukla) => {
        // Değnek: ışıkta soluk bir gölge
        c.strokeStyle = 'rgb(120 70 20 / 0.35)';
        c.lineWidth = 3;
        c.beginPath();
        const y = floor + (k.y - 0.52 * k.size) * unit;
        c.moveTo(k.x * unit, y);
        c.lineTo(k.x * unit - k.face * unit * 0.12, h + 20);
        c.stroke();
      };
      sticks(me);
      sticks(him);
      for (const q of smoke) {
        c.globalAlpha = Math.min(0.55, q.life * 0.5);
        c.strokeStyle = '#7c6f66';
        c.lineWidth = Math.max(2, q.r * 0.34);
        c.lineCap = 'round';
        c.beginPath();
        // Duman, bulut motifinin kıvrımı
        for (let a = 0; a < 5; a += 0.35) c.lineTo(q.x + Math.cos(a + q.s) * q.r * (1 - a * 0.15), q.y + Math.sin(a + q.s) * q.r * (1 - a * 0.15));
        c.stroke();
      }
      c.globalAlpha = 1;
      drawSmoker(c, him, unit, floor, calm ? 0.5 : 0.5 + Math.sin(t / 230) * 0.5);
      drawHero(c, me, unit, floor, robe, flower);
    };
    const run = (t: number) => {
      const dt = Math.min(0.04, (t - last) / 1000);
      last = t;
      const h = el.clientHeight, floor = h * 0.93, unit = h * 0.74;
      me.step(dt, t / 1000);
      him.step(dt, t / 1000);
      // Çarpışma: hızlı gelen öbürünü sendeletir
      const gap = 0.26 + 0.14 * him.size;
      if (him.x - me.x < gap && !over.current) {
        const rel = me.vx - him.vx;
        const push = gap - (him.x - me.x);
        if (him.hold) me.x -= push; else him.x += push;
        if (rel > 0.9 && t - hit > 260) {
          hit = t;
          him.shove(Math.min(3.4, rel * 0.9));
          me.vx *= 0.3;
          navigator.vibrate?.(14);
          if (soundRef.current) tef(Math.min(1, rel / 3));
          setCry({ text: ['Vay başım!', 'Fesim!', 'Yavaş canım!', 'İtme beni!', 'Ay, külüm döküldü!'][Math.floor(Math.random() * 5)], k: t });
        }
      }
      owe += dt * (over.current ? 9 : 2.4 + him.size * 3);
      while (owe > 1 && !calm) {
        owe--;
        const [x, y] = chimney(him, unit, floor);
        smoke.push({ x, y, r: (4 + Math.random() * 5) * (0.5 + him.size * 0.7), life: 1.4, vx: (Math.random() - 0.5) * 14 - him.vx * 12, s: Math.random() * 6 });
      }
      smoke = smoke.filter((q) => { q.life -= dt * 0.62; q.y -= dt * 34; q.x += (q.vx + Math.sin(t / 500 + q.s) * 9) * dt; q.r += dt * 5; return q.life > 0; });
      draw(t);
      const busy = !calm || me.hold || him.hold || me.talk > 0 || him.talk > 0
        || [me, him].some((k) => Math.abs(k.vx) + Math.abs(k.x - k.home) + Math.abs(k.size - k.target) + Math.abs(k.tilt) + Math.abs(k.vt) > 0.01);
      raf = busy ? requestAnimationFrame(run) : 0;
    };
    wake.current = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
    wake.current();
    const ro = new ResizeObserver(() => { draw(performance.now()); wake.current(); });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); raf = 0; wake.current = () => {}; ro.disconnect(); };
  }, [p.seed]);

  const grip = useRef<{ k: Kukla; dx: number; dy: number } | null>(null);
  const spot = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect(), unit = r.height * 0.74;
    return { x: (e.clientX - r.left) / unit, y: (e.clientY - r.top - r.height * 0.93) / unit };
  };
  const grab = (e: React.PointerEvent) => {
    if (e.button) return;
    const s = spot(e), { me, him } = cast.current!;
    const k = !show.over && Math.abs(s.x - him.x) < Math.abs(s.x - me.x) ? him : me;
    cv.current!.setPointerCapture(e.pointerId);
    grip.current = { k, dx: k.x - s.x, dy: k.y - s.y };
    k.hold = { x: k.x, y: k.y };
    if (k === him) setCry({ text: 'Bırak yakamı!', k: e.timeStamp });
    wake.current();
  };
  const pull = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    const s = spot(e);
    g.k.hold = { x: Math.max(0.12, Math.min(width.current - 0.12, s.x + g.dx)), y: Math.max(-0.55, Math.min(0, s.y + g.dy)) };
  };
  const letGo = () => { if (grip.current) { grip.current.k.hold = null; grip.current = null; } };

  const round = show.rounds[show.i];
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const say = (r: Reply) => {
    const o = answer(r.stance, show.i);
    const { him, me } = cast.current!;
    speak(r.text, 'sen');
    setCry({ text: r.text, k: Date.now(), mine: true });
    if (o.won) { me.shove(1.1); him.shove(2.2); navigator.vibrate?.(16); if (sound) tef(0.8); }
    const last = o.won && show.i === show.rounds.length - 1;
    const line = last ? FAREWELL : o.line;
    timers.current.push(setTimeout(() => speak(line, 'efendi'), sound ? 1500 : 700));
    set({
      ...show, line, tip: o.tip ?? '',
      best: r.stance === 'icmem' ? r.text : show.best,
      won: show.won + (o.won ? 1 : 0), fed: o.won ? 0 : show.fed + 1,
      out: o.won ? [] : [...show.out, r.text], i: o.won && !last ? show.i + 1 : show.i, over: last,
    });
  };

  return (
    <div className="golge">
      <div className="perde">
        <canvas ref={cv} role="img" aria-label={show.over ? 'Gölge perdesi: Nikotin Efendi küçülüp gitti.' : 'Gölge perdesi: solda senin kuklan, sağda Nikotin Efendi.'}
          onPointerDown={grab} onPointerMove={pull} onPointerUp={letGo} onPointerCancel={letGo} />
        <button type="button" className="icon-btn perde-ses" aria-pressed={sound} aria-label={sound ? 'Kukla seslerini kapat' : 'Kukla seslerini aç'}
          onClick={() => { setSound(!sound); if (!sound) { soundRef.current = true; speak(show.line, 'efendi'); } }}><Icon name={sound ? 'ses' : 'sessiz'} /></button>
        {cry && <p key={cry.k} className="perde-cry" data-mine={cry.mine} aria-hidden={cry.mine ? undefined : true}>{cry.text}</p>}
      </div>
      <div className="perde-talk" role="status">
        <p><b>Nikotin Efendi</b>{show.line}{!show.over && !show.tip && <> {show.line !== round.bait && round.bait}</>}</p>
        {show.tip && <p className="tip">{show.tip}</p>}
      </div>
      {show.over ? (
        <div className="perde-end">
          <p className="perde-word">{show.best ? <>Sana kalan söz: <b>{show.best}</b></> : 'Perde kapandı. Bir daha gelirse ne diyeceğini biliyorsun.'}</p>
          <button type="button" className="btn ghost" onClick={() => { cast.current!.him.x = width.current + 0.5; set(newShow(st)); }}>Bir perde daha</button>
        </div>
      ) : (
        <div className="replies" role="group" aria-label="Cevabın">
          {round.replies.filter((r) => strong(r.stance) || !show.out.includes(r.text)).map((r) => <button key={r.text} type="button" onClick={() => say(r)}>{r.text}</button>)}
        </div>
      )}
    </div>
  );
}
