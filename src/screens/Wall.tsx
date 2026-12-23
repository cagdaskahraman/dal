import { useEffect, useRef, useState } from 'react';
import type { AppState, Tile } from '../engine/types';
import { achievements, FAMILY_NAMES, type Achievement, type Family } from '../engine/achievements';
import { TRIGGERS } from '../engine/labels';
import { dateTime, pct } from '../engine/format';
import { AwardTile, DrawnTile, Fillers } from '../tiles/Tile';
import { Meter, Sheet } from '../ui/kit';
import { update } from '../state/store';
import { removeTile } from '../state/actions';
import { ebruBlob, EbruArt } from '../tiles/Ebru';
import { recipe } from '../engine/ebru';
import { Kukla } from '../golge/hareket';
import { drawHero, drawSmoker, INKS } from '../golge/kukla';
import { shareImage } from '../tree/share';
import type { Play } from './Studio';

export function Wall({ st, now, onDraw, onPlay }: { st: AppState; now: Date; onDraw: () => void; onPlay: (p: Play) => void }) {
  const [note, setNote] = useState('');
  const list = achievements(st, now);
  const done = list.filter((a) => a.done).length;
  const [open, setOpen] = useState<Achievement | null>(null);
  const [mine, setMine] = useState<Tile | null>(null);
  const fams = [...new Set(list.map((a) => a.family))] as Family[];
  const craving = mine && st.cravings.find((c) => c.tileId === mine.id);

  return (
    <div className="screen">
      <header className="band cobalt">
        <p>Çini panon</p>
        <h1 className="tnum">{done + st.tiles.length} karo</h1>
        <p>{list.length - done} karo daha fırında bekliyor. Çizdiğin çiniler ve ebrular da buraya asılır.</p>
      </header>
      <div className="page">
        <section className="block">
          <h2>Atölye</h2>
          <p>Kriz beklemeden oyna. Elin alışsın, zor anda ne yapacağını bilsin.</p>
          <div className="studio-picks">
            <button type="button" onClick={() => onPlay('ebru')}><EbruThumb /><b>Ebru teknesi</b><span>Boya damlat, tara, kâğıda al.</span></button>
            <button type="button" onClick={() => onPlay('golge')}><PerdeThumb /><b>Gölge oyunu</b><span>Nikotin Efendi’ye haddini bildir.</span></button>
          </div>
        </section>
        <section className="block">
          <h2>Kendi yaptıkların</h2>
          {st.tiles.length ? (
            <div className="wall">
              {[...st.tiles].reverse().map((t) => (
                <button key={t.id} type="button" onClick={() => setMine(t)}><DrawnTile tile={t} label={`${dateTime(t.at)} ${t.ebru ? 'ebrusu' : 'çinisi'}`} /></button>
              ))}
              <Fillers count={st.tiles.length} />
            </div>
          ) : (
            <div className="empty">
              <p>Henüz bir şey asmadın. İstek geldiğinde Krizdeyim’e bas, geçene kadar çiz.</p>
              <button type="button" className="btn ghost" onClick={onDraw}>Kriz ekranını aç</button>
            </div>
          )}
        </section>
        {fams.map((f) => {
          const items = list.filter((a) => a.family === f);
          return (
            <section className="block" key={f}>
              <h2>{FAMILY_NAMES[f]} <span className="count tnum">{items.filter((a) => a.done).length}/{items.length}</span></h2>
              <div className="wall">
                {items.map((a) => (
                  <button key={a.id} type="button" onClick={() => setOpen(a)} aria-label={`${a.title}, ${a.done ? 'kazanıldı' : pct(a.ratio)}`}>
                    <AwardTile {...a} />
                  </button>
                ))}
                <Fillers count={items.length} />
              </div>
            </section>
          );
        })}
      </div>
      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)}>
          <div className="tile-big"><AwardTile {...open} /></div>
          <p>{open.how}</p>
          {open.done ? <p className="note">Bu karo senin.</p> : <><Meter ratio={open.ratio} label={open.title} /><p className="note tnum">{pct(open.ratio)} sırlandı.</p></>}
        </Sheet>
      )}
      {mine && (
        <Sheet title={mine.ebru ? 'Senin ebrun' : 'Senin çinin'} onClose={() => { setMine(null); setNote(''); }}>
          <div className="tile-big"><DrawnTile tile={mine} /></div>
          <p>{dateTime(mine.at)}.{craving?.trigger ? ` Seni zorlayan: ${TRIGGERS[craving.trigger].label.toLocaleLowerCase('tr-TR')}.` : ''} {craving ? `${Math.max(1, Math.round(craving.seconds / 60))} dakikada geçti.` : ''}</p>
          {mine.ebru && <button type="button" className="btn" onClick={async () => setNote(await shareImage(ebruBlob(mine.ebru!), 'ebrum.png', 'Ebrun indirildi. Duvar kâğıdı yapacak kadar büyük.'))}>Büyük görselini al</button>}
          {note && <p className="note" role="status">{note}</p>}
          <button type="button" className="btn small ghost" onClick={() => { update(removeTile(mine.id)); setMine(null); }}>Panodan kaldır</button>
        </Sheet>
      )}
    </div>
  );
}

const SAMPLE = recipe('tarakli', 11);
const EbruThumb = () => <EbruArt id="ornek" ops={SAMPLE} />;

function PerdeThumb() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.fillStyle = '#f4cd83';
    c.fillRect(0, 0, 520, 520);
    c.fillStyle = '#fff1cb';
    c.beginPath();
    c.ellipse(260, 250, 215, 215, 0, 0, 7);
    c.fill();
    c.fillStyle = INKS.de;
    c.fillRect(0, 478, 520, 42);
    const me = new Kukla(0.42, 1, 1), him = new Kukla(0.93, 1, -1);
    me.arm.a = 1.3;
    him.tilt = 0.12;
    drawSmoker(c, him, 390, 478, 0.6);
    drawHero(c, me, 390, 478, INKS.tu, '#ffffff');
  }, []);
  return <canvas ref={ref} width={520} height={520} className="tile" aria-hidden="true" />;
}
