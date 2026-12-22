import { useState } from 'react';
import type { AppState, Tile } from '../engine/types';
import { achievements, FAMILY_NAMES, type Achievement, type Family } from '../engine/achievements';
import { TRIGGERS } from '../engine/labels';
import { dateTime, pct } from '../engine/format';
import { AwardTile, DrawnTile, Fillers } from '../tiles/Tile';
import { Meter, Sheet } from '../ui/kit';
import { update } from '../state/store';
import { removeTile } from '../state/actions';

export function Wall({ st, now, onDraw }: { st: AppState; now: Date; onDraw: () => void }) {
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
        <p>{list.length - done} karo daha fırında bekliyor. Atlattığın her krizde çizdiğin çini de buraya asılır.</p>
      </header>
      <div className="page">
        <section className="block">
          <h2>Kendi çinilerin</h2>
          {st.tiles.length ? (
            <div className="wall">
              {[...st.tiles].reverse().map((t) => (
                <button key={t.id} type="button" onClick={() => setMine(t)}><DrawnTile tile={t} label={`${dateTime(t.at)} çinisi`} /></button>
              ))}
              <Fillers count={st.tiles.length} />
            </div>
          ) : (
            <div className="empty">
              <p>Henüz çinin yok. İstek geldiğinde Krizdeyim’e bas, geçene kadar çiz. Alıştırmak için şimdi de deneyebilirsin.</p>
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
        <Sheet title="Senin çinin" onClose={() => setMine(null)}>
          <div className="tile-big"><DrawnTile tile={mine} /></div>
          <p>{dateTime(mine.at)}.{craving?.trigger ? ` Seni zorlayan: ${TRIGGERS[craving.trigger].label.toLocaleLowerCase('tr-TR')}.` : ''} {craving ? `${Math.max(1, Math.round(craving.seconds / 60))} dakikada geçti.` : ''}</p>
          <button type="button" className="btn small ghost" onClick={() => { update(removeTile(mine.id)); setMine(null); }}>Çiniyi panodan kaldır</button>
        </Sheet>
      )}
    </div>
  );
}
