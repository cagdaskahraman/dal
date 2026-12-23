import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../engine/types';
import { addTile } from '../state/actions';
import { uid, update } from '../state/store';
import { EbruPad, newTray } from '../tiles/Ebru';
import { Icon } from '../ui/kit';
import { Golge, newShow } from './Golge';

export type Play = 'ebru' | 'golge';
const TITLE: Record<Play, string> = { ebru: 'Ebru teknesi', golge: 'Gölge oyunu' };

/** Kriz olmadan oynanan atölye. Kriz sayılmaz, süre tutulmaz. */
export function Studio({ st, play, onClose }: { st: AppState; play: Play; onClose: (saved: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tray, setTray] = useState(newTray);
  const [, touch] = useState(0);
  const [show, setShow] = useState(() => newShow(st));
  const [saved, setSaved] = useState(false);
  const [lift, setLift] = useState(false);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  const hang = () => {
    update(addTile({ id: `t-${uid()}`, at: new Date().toISOString(), strokes: [], ground: 0, ebru: tray.ops }));
    setSaved(true);
    setLift(true);
    setTimeout(() => { setLift(false); setTray(newTray()); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100);
  };
  return (
    <dialog ref={ref} className="crisis studio" aria-labelledby="studio-h" onCancel={(e) => { e.preventDefault(); onClose(saved); }}>
      <header>
        <button type="button" className="icon-btn on-dark" aria-label="Kapat" onClick={() => onClose(saved)}><Icon name="kapat" /></button>
        <h2 id="studio-h">{TITLE[play]}</h2>
      </header>
      <div className="crisis-body" data-lift={lift || undefined}>
        {play === 'ebru' ? <EbruPad tray={tray} onChange={(t) => { setTray(t); touch((n) => n + 1); }} /> : <Golge st={st} show={show} set={setShow} />}
      </div>
      {play === 'ebru' && (
        <footer className="one">
          <button type="button" className="btn light" disabled={!tray.ops.length || lift} onClick={hang}>Kâğıda al, panoya as</button>
          {saved && <p role="status">Panona asıldı. Tekne yeni bir ebru için hazır.</p>}
        </footer>
      )}
    </dialog>
  );
}
