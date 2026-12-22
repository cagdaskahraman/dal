import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../engine/types';
import { listenBlow } from '../audio/blow';
import { rng } from '../engine/rng';
import { CloudShape, TreeScene } from '../tree/TreeScene';
import { sceneOf } from '../tree/useScene';

const N = 14;
/** Dumanın tamamen dağılması için gereken üfleme süresi, saniye */
const NEED = 24;
/** Tek nefes en çok bu kadar sürer; sonra yeniden nefes almaya çağırır */
const BREATH = 7;

/** Ağacın dumanla kaplı, üfledikçe açılıyor. Mikrofon isteğe bağlı: basılı tutmak da aynı işi görür. */
export function Ufle({ st }: { st: AppState }) {
  const [scene] = useState(() => sceneOf(st, new Date()).scene);
  const [done, setDone] = useState(0);
  const [power, setPower] = useState(0);
  const clear = done >= 1;
  const [mic, setMic] = useState<'kapali' | 'bekliyor' | 'acik' | 'yok'>('kapali');
  const hold = useRef(false);
  const level = useRef(0);
  const len = useRef(0);
  const [sunny] = useState(() => { const d = new Date(); d.setHours(12, 30, 0, 0); return d; });
  const stop = useRef<(() => void) | null>(null);
  const alive = useRef(true);

  const [puffs] = useState(() => {
    const r = rng(st.profile!.seed ^ 0x1f1);
    return Array.from({ length: N }, (_, i) => ({ x: -12 + (i % 4) * 25 + r() * 16, y: 4 + Math.floor(i / 4) * 21 + r() * 9, s: 34 + r() * 16, flip: r() > 0.5, way: r() * 2 - 1, o: r() })).sort((a, b) => a.o - b.o);
  });

  useEffect(() => {
    alive.current = true;
    let last = performance.now();
    const id = setInterval(() => {
      const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000);
      last = t;
      let p = Math.max(level.current, hold.current ? 0.8 : 0);
      len.current = p > 0 ? len.current + dt : 0;
      if (len.current > BREATH) { hold.current = false; p = 0; }
      setPower((v) => (Math.abs(v - p) < 0.04 && p !== 0 ? v : p));
      if (p > 0) setDone((d) => Math.min(1, d + (dt * p) / 0.8 / NEED));
    }, 60);
    const up = () => { hold.current = false; };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      alive.current = false;
      clearInterval(id);
      stop.current?.();
      stop.current = null;
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, []);

  const toggleMic = async () => {
    if (stop.current) {
      stop.current();
      stop.current = null;
      level.current = 0;
      setMic('kapali');
      return;
    }
    setMic('bekliyor');
    try {
      const end = await listenBlow((v) => { level.current = v; });
      if (!alive.current) return end();
      stop.current = end;
      setMic('acik');
    } catch {
      if (alive.current) setMic('yok');
    }
  };

  const gone = done * N;
  return (
    <div className="ufle">
      <div className="ufle-box">
        <TreeScene {...scene} at={clear ? sunny : undefined} clouds={0} room={0.8} animate={false} />
        <div className="puffs" aria-hidden="true">
          {puffs.map((c, i) => {
            const k = Math.min(1, Math.max(0, gone - i));
            const push = k + (i < gone + 3 ? power * 0.14 : 0);
            return (
              <svg key={i} viewBox="0 0 120 60" style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.s}%`, opacity: 1 - k, transform: `translate(${c.way * push * 130}%, ${-push * 150}%) scaleX(${c.flip ? -1 : 1})` }}><CloudShape /></svg>
            );
          })}
        </div>
      </div>
      <p role="status"><b>{clear ? 'Gökyüzün açıldı' : power > 0 ? 'Uzun uzun ver' : done > 0 ? 'Yavaşça al, yine üfle' : 'Burnundan al, dumana üfle'}</b></p>
      {clear ? (
        <button type="button" className="btn ghost" onClick={() => setDone(0)}>Yeniden</button>
      ) : (
        <div className="btns ufle-btns">
          {mic !== 'acik' && (
            <button type="button" className="btn ghost hold" data-on={power > 0 || undefined}
              onPointerDown={(e) => { e.preventDefault(); hold.current = true; }}
              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold.current = true; } }} onKeyUp={() => { hold.current = false; }} onBlur={() => { hold.current = false; }}
              onContextMenu={(e) => e.preventDefault()}>Üflerken basılı tut</button>
          )}
          {'mediaDevices' in navigator && mic !== 'yok' && (
            <button type="button" className="btn ghost" aria-pressed={mic === 'acik'} disabled={mic === 'bekliyor'} onClick={toggleMic}>{mic === 'acik' ? 'Mikrofonu kapat' : 'Mikrofona üfle'}</button>
          )}
        </div>
      )}
      <p className="ufle-note">
        {mic === 'yok' ? 'Mikrofon açılamadı. Üflerken düğmeyi basılı tutabilirsin.'
          : mic === 'acik' ? 'Telefonun altına doğru üfle. Sesin kaydedilmez, yalnız gücü ölçülür.'
            : 'Zorlama, yavaş üfle. Başın dönerse dur ve normal nefes al.'}
      </p>
    </div>
  );
}
