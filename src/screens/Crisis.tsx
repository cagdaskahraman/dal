import { useEffect, useRef, useState } from 'react';
import type { AppState, Craving, Stroke, Tool, Trigger } from '../engine/types';
import { MOTIVES, TRIGGERS } from '../engine/labels';
import { persona, type Pattern } from '../engine/persona';
import { computeStats } from '../engine/stats';
import { money, num } from '../engine/format';
import { DrawPad } from '../tiles/DrawPad';
import { Icon } from '../ui/kit';
import { uid, update } from '../state/store';
import { endCraving, openLetter } from '../state/actions';
import { bestTool } from '../engine/insights';
import { Bird } from '../tree/Bird';
import { Dizme, newGame } from './Dizme';
import { Ufle } from './Ufle';
import { EbruPad, newTray } from '../tiles/Ebru';
import { Golge, newShow } from './Golge';
import { sealedOne } from './Mail';

const TOTAL = 300;
const FIRST_TOOL: Record<Pattern, Tool> = { gergin: 'nefes', sabahci: 'plan', mola: 'plan', keyif: 'ebru', dalgin: 'dizme' };
export const TOOL_NAMES: Record<Tool, string> = { golge: 'Kukla', ebru: 'Ebru', cini: 'Çini', dizme: 'Karo diz', ufle: 'Üfle', nefes: 'Nefes', plan: 'Plan', sebep: 'Sebebim' };

export function Crisis({ st, onClose, onSmoked }: { st: AppState; onClose: (won: boolean) => void; onSmoked: (t?: Trigger) => void }) {
  const p = st.profile!;
  const [start] = useState(() => Date.now());
  const [left, setLeft] = useState(TOTAL);
  const [tool, setTool] = useState<Tool>(() => bestTool(st)?.tool ?? FIRST_TOOL[persona(p).pattern]);
  const [trigger, setTrigger] = useState<Trigger | undefined>();
  const [intensity, setIntensity] = useState(3);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [ground, setGround] = useState(0);
  const [game, setGame] = useState(newGame);
  const [tray, setTray] = useState(newTray);
  const [show, setShow] = useState(() => newShow(st));
  // Kriz açılırken bekleyen mühürlü mektup; okununca ekranda kalır
  const [mail] = useState(() => sealedOne(st, new Date())?.id);
  const letter = st.letters.find((l) => l.id === mail);
  const others = st.letters.filter((l) => l.openedAt && l.id !== mail).reverse();
  const ref = useRef<HTMLDialogElement>(null);
  const s = computeStats(st, new Date());

  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    // Süre duvar saatinden hesaplanır: ekran kilitlense de doğru kalır
    const id = setInterval(() => setLeft(Math.max(0, TOTAL - Math.floor((Date.now() - start) / 1000))), 250);
    return () => { clearInterval(id); d.close(); };
  }, [start]);

  const finish = (outcome: Craving['outcome']) => {
    const c: Craving = { id: uid(), at: new Date(start).toISOString(), trigger, intensity, outcome, seconds: Math.round((Date.now() - start) / 1000), tool };
    if (outcome === 'gecti') {
      // İkisi de yapıldıysa elde son duran asılır
      update(endCraving(c, tray.ops.length && (tool === 'ebru' || !strokes.length) ? { strokes: [], ground: 0, ebru: tray.ops } : { strokes, ground }));
      onClose(true);
    } else {
      update(endCraving(c));
      onSmoked(trigger);
    }
  };

  const triggers = [...p.triggers, ...(Object.keys(TRIGGERS) as Trigger[]).filter((t) => !p.triggers.includes(t))];
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <dialog ref={ref} className="crisis" aria-labelledby="crisis-h" onCancel={(e) => { e.preventDefault(); onClose(false); }}>
      <header>
        <button type="button" className="icon-btn on-dark" aria-label="Kapat, kaydetme" onClick={() => onClose(false)}><Icon name="kapat" /></button>
        <div className="crisis-time" aria-live="off">
          <h2 id="crisis-h">{left > 0 ? 'Bu istek geçecek' : 'Beş dakika doldu'}</h2>
          <p className="tnum">{left > 0 ? mm : 'Hâlâ buradasın.'}</p>
        </div>
      </header>
      <div className="crisis-bar"><i style={{ width: `${(1 - left / TOTAL) * 100}%` }} /></div>

      <nav className="tools" aria-label="Yardımcılar">
        {(Object.keys(TOOL_NAMES) as Tool[]).map((t) => (
          <button key={t} type="button" aria-pressed={tool === t} onClick={() => setTool(t)}>{TOOL_NAMES[t]}</button>
        ))}
      </nav>

      <div className="crisis-body">
        {letter && (letter.openedAt ? (
          <blockquote className="letter">{letter.text}<cite>{letter.from}</cite></blockquote>
        ) : (
          <button type="button" className="mail-bar" onClick={() => update(openLetter(letter.id, new Date()))}>
            <Bird state="muhurlu" size={40} /><span><b>{letter.from} bu an için bir mektup yazdı</b>Mührü aç</span>
          </button>
        ))}
        {tool === 'golge' && <Golge st={st} show={show} set={setShow} />}
        {tool === 'ebru' && <EbruPad tray={tray} onChange={setTray} />}
        {tool === 'cini' && <DrawPad strokes={strokes} ground={ground} onChange={(a, b) => { setStrokes(a); setGround(b); }} />}
        {tool === 'dizme' && <Dizme game={game} set={setGame} />}
        {tool === 'ufle' && <Ufle st={st} />}
        {tool === 'nefes' && <Breath />}
        {tool === 'sebep' && (
          <div className="reasons">
            {st.letter && <blockquote>{st.letter}<cite>Kendine yazdığın not</cite></blockquote>}
            {others.slice(0, 3).map((l) => <blockquote key={l.id}>{l.text}<cite>{l.from}</cite></blockquote>)}
            <ul>
              {p.motives.map((m) => <li key={m}><b>{MOTIVES[m].label}</b><span>{MOTIVES[m].line}</span></li>)}
              {!s.prep && s.avoided > 0 && <li><b className="tnum">{num(s.avoided)} dal</b><span>içmeden geldin buraya</span></li>}
              {!s.prep && s.saved >= 1 && <li><b className="tnum">{money(s.saved, p.currency, 0)}</b><span>cebinde kaldı</span></li>}
            </ul>
          </div>
        )}
        {tool === 'plan' && (
          <div className="reasons">
            <ul>
              {(trigger ? [trigger] : p.triggers.slice(0, 3)).map((t) => <li key={t}><b>{TRIGGERS[t].label}</b><span>{TRIGGERS[t].plan}</span></li>)}
              <li><b>Bekle</b><span>Kararı beş dakika ertele. İstek genelde 3-5 dakikada geçer.</span></li>
              <li><b>Su iç</b><span>Bir bardağı yudum yudum bitir.</span></li>
              <li><b>Yer değiştir</b><span>Başka bir odaya geç, merdiven in çık, dışarı çık ve yürü.</span></li>
              <li><b>Birini ara</b><span>ALO 171, 7 gün 24 saat açık. <a href="tel:171">171’i ara</a></span></li>
            </ul>
          </div>
        )}

        <div className="crisis-log">
          <div className="chips" role="group" aria-label="Ne tetikledi?">
            <span className="chips-label">Ne tetikledi?</span>
            {triggers.map((t) => <button key={t} type="button" className="chip" aria-pressed={trigger === t} onClick={() => setTrigger(trigger === t ? undefined : t)}>{TRIGGERS[t].label}</button>)}
          </div>
          <label className="intensity" htmlFor="intensity">Ne kadar güçlü?
            <input id="intensity" type="range" min="1" max="5" value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} aria-valuetext={['Hafif', 'Orta altı', 'Orta', 'Güçlü', 'Çok güçlü'][intensity - 1]} />
            <span>{['Hafif', 'Orta altı', 'Orta', 'Güçlü', 'Çok güçlü'][intensity - 1]}</span>
          </label>
        </div>
      </div>

      <footer>
        <button type="button" className="btn light" onClick={() => finish('gecti')}>Geçti</button>
        <button type="button" className="btn outline" onClick={() => finish('ictim')}>İçtim</button>
      </footer>
    </dialog>
  );
}

const IN = 5, OUT = 7;
function Breath() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setT((Date.now() - t0) / 1000), 100);
    return () => clearInterval(id);
  }, []);
  const c = t % (IN + OUT);
  const inhale = c < IN;
  const round = Math.floor(t / (IN + OUT)) + 1;
  const count = Math.floor(inhale ? c : c - IN) + 1;
  return (
    <div className="breath">
      <svg viewBox="-100 -100 200 200" aria-hidden="true">
        <g className="breath-flower" data-in={inhale || undefined}>
          {Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 0C24 -26 20 -66 0 -88C-20 -66 -24 -26 0 0Z" transform={`rotate(${i * 36})`} />)}
          <circle r="16" />
        </g>
      </svg>
      <p role="status"><b>{inhale ? 'Burnundan al' : 'Ağzından ver'}</b></p>
      <p className="tnum">{count} / {inhale ? IN : OUT}. {round}. nefes</p>
    </div>
  );
}
