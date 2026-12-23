import { useEffect, useRef, useState } from 'react';
import type { AppState, Mood } from '../engine/types';
import { goalProgress } from '../engine/stats';
import { healthStatus } from '../engine/health';
import { birds, letterState } from '../engine/letters';
import { growthOf } from '../tree/generate';
import { MAKAMS } from '../audio/makam';
import { startTune } from '../audio/player';
import { dailyLine, greeting, shareLine } from '../engine/copy';
import { PREP_STEPS, questsFor } from '../engine/quests';
import { cardOfDay } from '../engine/cards';
import { SOURCES } from '../engine/sources';
import { levelFor, xpOf } from '../engine/levels';
import { clock, date, duration, money, num } from '../engine/format';
import { DAY, dayKey } from '../engine/time';
import { TreeScene } from '../tree/TreeScene';
import { sceneOf } from '../tree/useScene';
import { tell } from '../engine/hikaye';
import { moonPhase } from '../engine/sky';
import { ahead } from '../engine/travel';
import { HOME_TRIP, TravelPanel, type Trip } from './Travel';
import { Weather } from './Weather';
import { News } from './News';
import { LetterSheet, MailSheet } from './Mail';
import { update } from '../state/store';
import { setCheckin, togglePrep, toggleQuest } from '../state/actions';
import { Icon, Meter, Sheet } from '../ui/kit';
import { InstallBlock } from '../ui/Install';
import { shareTree } from '../tree/share';

function elapsed(ms: number, slipped: number): { main: string; sub: string } {
  const days = Math.floor(ms / DAY);
  if (days < 1) return { main: clock(ms), sub: slipped ? 'bıraktığından beri' : 'dumansız' };
  if (days < 365) return { main: `${days} gün`, sub: clock(ms) };
  return { main: duration(ms, 2), sub: clock(ms) };
}

const MOODS: [Mood, string][] = [[1, 'Çok zor'], [2, 'Zor'], [3, 'İdare eder'], [4, 'İyi'], [5, 'Çok iyi']];

export function Home({ st, now, go, onSlip }: { st: AppState; now: Date; go: (t: string) => void; onSlip: () => void }) {
  const p = st.profile!;
  const { scene, s, who, unit, unitSize, wins, tulips } = sceneOf(st, now);
  const [trip, setTrip] = useState<Trip>(HOME_TRIP);
  const away = trip.days >= 0.5;
  const then = away ? new Date(now.getTime() + trip.days * DAY) : now;
  // Öbür yolda bugünkü ağaç durur ama yapraksız ve duman altında
  const view = !away ? scene : trip.other
    ? { ...scene, avoided: 0, fruits: 0, tulips: 0, stars: 0, clouds: scene.cloudTotal, at: then, label: 'İçmeye devam etseydin: duman altında yapraksız bir ağaç.' }
    : { ...sceneOf(st, then).scene, label: `${ahead(trip.days)} ağacın.` };
  const flock = birds(st, now).map((l) => ({ id: l.id, from: l.from, state: letterState(l, now) }));
  const [touched, setTouched] = useState(false);
  const [mail, setMail] = useState(false);
  const [read, setRead] = useState<string | null>(null);
  const reading = st.letters.find((l) => l.id === read);
  const [playing, setPlaying] = useState(false);
  const [notes, setNotes] = useState<{ id: number; x: number; y: number }[]>([]);
  const tune = useRef<(() => void) | null>(null);
  useEffect(() => () => tune.current?.(), []);
  const toggleTune = () => {
    if (tune.current) { tune.current(); tune.current = null; setPlaying(false); setNotes([]); return; }
    let n = 0;
    tune.current = startTune({ seed: p.seed, species: who.species, growth: growthOf(s.days), layers: tulips,
      onNote: () => setNotes((a) => [...a.slice(-9), { id: n++, x: 24 + Math.random() * 52, y: 34 + Math.random() * 34 }]) });
    setPlaying(true);
  };
  const [legend, setLegend] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const next = healthStatus(st, now).find((h) => !h.done);
  const quests = questsFor(st, now);
  const key = dayKey(now);
  const doneToday = st.quests[key] ?? [];
  const goals = goalProgress(st, now);
  const goal = goals.items[0];
  const xp = xpOf(st, now);
  const lvl = levelFor(xp);
  const card = cardOfDay(st, now);
  const checked = st.checkins.find((c) => c.day === key);
  const e = elapsed(s.elapsedMs, s.slipped);
  const until = s.untilQuitMs;

  return (
    <div className="home">
      <section className="hero" aria-label="Ağacın">
        <div className="hero-scene" data-other={(away && trip.other) || undefined}><TreeScene {...view} room={0.64} birds={away ? [] : flock} onBird={setRead}
          tell={(h) => (away ? null : tell(st, now, h, { name: unit, size: unitSize }, moonPhase(now)))} onTouch={() => setTouched(true)} /></div>
        {playing && <div className="notes" aria-hidden="true">{notes.map((n) => <i key={n.id} style={{ left: `${n.x}%`, top: `${n.y}%` }} />)}</div>}
        <div className="hero-top">
          <p className="hello">{away ? date(then) : greeting(st, now)}</p>
          {away ? (
            <>
              <h1 className="big far">{ahead(trip.days)}</h1>
              <p className="hero-sub">{trip.other ? 'içmeye devam etseydin' : `${then.getFullYear() - p.birthYear} yaşındasın`}</p>
            </>
          ) : s.prep ? (
            <>
              <h1 className="big">{until > DAY ? `${Math.ceil(until / DAY)} gün` : clock(until)}</h1>
              <p className="hero-sub">kaldı, {date(p.quitAt)}</p>
            </>
          ) : (
            <>
              <h1 className="big">{e.main}</h1>
              <p className="hero-sub tnum">{e.sub}</p>
              {!touched && s.days >= 1 && <p className="hero-hint">Ağacına dokun.<br />Dalını çek, bırak.</p>}
            </>
          )}
        </div>
        <div className="hero-foot">
          <button type="button" className="hero-fact" onClick={() => setLegend(true)}>
            {away ? (trip.other ? <span>Bu ağaç senin değil.</span> : <><strong className="tnum">{num(view.avoided)}</strong><span>dal içmemiş olacaksın.</span></>) : s.prep ? <span>Bıraktığında her gün {p.cpd} {unit} açacak.</span> : (
              <>
                <strong className="tnum">{num(s.avoided)}</strong>
                <span>dal içmedin.<span className="unit"> Her {unit} {unitSize === 1 ? 'bir dal' : `${num(unitSize)} dal`}.</span></span>
              </>
            )}
          </button>
          {!away && <div className="hero-btns">
            <button type="button" className="icon-btn on-dark" aria-pressed={playing} aria-label={playing ? 'Ezgiyi durdur' : 'Ağacının ezgisini çal'} onClick={toggleTune}><Icon name={playing ? 'dur' : 'nota'} /></button>
            {!s.prep && <button type="button" className="icon-btn on-dark" aria-label="Ağacını paylaş" onClick={async () => setShareMsg(await shareTree(scene, e.main, shareLine(s)))}><Icon name="paylas" /></button>}
          </div>}
        </div>
      </section>

      <div className="page">
        <TravelPanel st={st} now={now} trip={trip} set={setTrip} />
        {playing && <p className="note" role="status">{MAKAMS[who.species].name} makamında, yalnız senin ağacının ezgisi. Sağlık eşiklerini geçtikçe yeni çalgılar katılır. Duymuyorsan telefonun sessiz tuşuna bak.</p>}
        <News st={st} />
        <p className="line">{dailyLine(st, now)}</p>
        {shareMsg && <p className="note" role="status">{shareMsg}</p>}

        {s.prep && (
          <section className="block">
            <h2>Hazırlık</h2>
            <ul className="tasks">
              {PREP_STEPS.map((q) => (
                <Task key={q.id} title={q.title} why={q.why} xp={10} done={st.prep.includes(q.id)} onToggle={() => update(togglePrep(q.id))} />
              ))}
            </ul>
          </section>
        )}

        {!s.prep && <Weather st={st} now={now} />}

        {!s.prep && next && (
          <button type="button" className="next" onClick={() => go('saglik')}>
            <span className="next-head"><b>{next.m.title}</b><em>{duration(next.at.getTime() - now.getTime())} sonra</em></span>
            <Meter ratio={next.ratio} label={`Sıradaki sağlık eşiği: ${next.m.when}`} />
          </button>
        )}

        {!s.prep && (
          <button type="button" className="next money" onClick={() => go('para')}>
            <span className="next-head"><b className="tnum">{money(s.saved, p.currency, 2)}</b><em>{goal ? (goal.ratio >= 1 ? `${goal.goal.name} hazır` : `${goal.goal.name} için ${goal.daysLeft} gün`) : 'cebinde kaldı'}</em></span>
            {goal && <Meter ratio={goal.ratio} label={`Birikim hedefi: ${goal.goal.name}`} />}
          </button>
        )}

        {!s.prep && (
          <section className="block">
            <h2>Bugün üç iş</h2>
            <ul className="tasks">
              {quests.map((q) => (
                <Task key={q.id} title={q.title} why={q.why} xp={q.xp} done={doneToday.includes(q.id)} onToggle={() => update(toggleQuest(q.id, now))} />
              ))}
            </ul>
          </section>
        )}

        <section className="block">
          <h2>Kuş postası</h2>
          <p>{flock.length ? `Ağacında ${flock.length} kuş var. Dokun, mektubunu oku.` : 'Sevdiğin birinden mektup iste. Zor bir anında karşına çıksın.'}</p>
          <button type="button" className="btn ghost" onClick={() => setMail(true)}>{st.letters.length ? 'Mektuplarını aç' : 'Mektup iste'}</button>
        </section>

        {!s.prep && (
          <section className="block">
            <h2>Bugün nasılsın?</h2>
            <div className="moods" role="group" aria-label="Bugünkü halin">
              {MOODS.map(([v, t]) => (
                <button key={v} type="button" aria-pressed={checked?.mood === v} onClick={() => update(setCheckin(v, checked?.craving ?? 0, now))}>
                  <svg viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(20 20)">{Array.from({ length: 5 }, (_, i) => <ellipse key={i} cy={-4 - v * 1.6} rx={2.4 + v * 0.75} ry={3 + v} transform={`rotate(${i * 72})`} />)}<circle r="3" /></g></svg>
                  {t}
                </button>
              ))}
            </div>
            {checked && checked.mood <= 2 && (
              <p className="note">{s.days < 28 ? 'Bu günlerde böyle hissetmek beklenen bir şey, haftalar içinde hafifler.' : 'Zor bir gün olmuş.'} Konuşmak istersen ALO 171 günün her saati açık. Haftalardır böyleysen bir doktora danış.</p>
            )}
          </section>
        )}

        <section className="block fact">
          <h2>{card.title}</h2>
          <p>{card.body}</p>
          {card.sources && <Sources ids={card.sources} />}
        </section>

        <section className="block level">
          <h2>{lvl.name}</h2>
          <Meter ratio={lvl.ratio} label="Seviye ilerlemesi" />
          <p className="note tnum">{lvl.next ? `${num(xp)} puan. ${lvl.next.name} için ${num(lvl.next.xp - xp)} puan daha.` : `${num(xp)} puan. En üst seviyedesin.`}</p>
        </section>

        <InstallBlock st={st} />

        {!s.prep && <button type="button" className="btn quiet" onClick={onSlip}>Bir tane içtim</button>}
      </div>

      {mail && !reading && <MailSheet st={st} now={now} onRead={setRead} onClose={() => setMail(false)} />}
      {reading && <LetterSheet key={reading.id} l={reading} now={now} onClose={() => setRead(null)} />}
      {legend && (
        <Sheet title="Ağacını oku" onClose={() => setLegend(false)}>
          <p>Senin ağacın bir {who.speciesName.toLocaleLowerCase('tr-TR')}. {who.speciesWhy} Dallarının biçimi yalnız sana ait.</p>
          <dl className="legend">
            <div><dt>{num(s.avoided)} dal</dt><dd>İçmediğin sigaralar. Ağaçta her {unit} {unitSize === 1 ? 'bir dal' : `${num(unitSize)} dal`} eder.</dd></div>
            <div><dt>{wins} meyve</dt><dd>Atlattığın krizler.</dd></div>
            <div><dt>{tulips} lale</dt><dd>Bedeninin geçtiği sağlık eşikleri.</dd></div>
            <div><dt>{scene.clouds} duman</dt><dd>İlk yılın kalan eşikleri. Her eşikte bir duman dağılır, birinci yılda gök açılır.</dd></div>
            <div><dt>{scene.knots} budak</dt><dd>Kaçamakların izi. Ağaç budağın çevresinden büyümeye devam eder.</dd></div>
            <div><dt>{scene.stars} yıldız</dt><dd>Hiç içmeden biten günlerin. Gece olunca göğünde parlar.</dd></div>
            <div><dt>Dokun</dt><dd>Her çiçek, meyve, lale ve yıldız dokununca hangi günden kaldığını söyler. Dalları çekebilir, laleleri çalabilirsin.</dd></div>
            <div><dt>Gökyüzü</dt><dd>Güneş, ay ve mevsim o anki saate göre değişir. Kışın kar yağar, baharda çiçek uçuşur.</dd></div>
          </dl>
        </Sheet>
      )}
    </div>
  );
}

function Task({ title, why, xp, done, onToggle }: { title: string; why: string; xp: number; done: boolean; onToggle: () => void }) {
  return (
    <li>
      <button type="button" className="task" aria-pressed={done} onClick={onToggle}>
        <span className="box">{done && <Icon name="ok" size={20} />}</span>
        <span><b>{title}</b><small>{why}</small></span>
        <em className="tnum">+{xp}</em>
      </button>
    </li>
  );
}

export function Sources({ ids }: { ids: string[] }) {
  return (
    <p className="sources">
      Kaynak:{' '}
      {ids.map((id, i) => (
        <span key={id}>{i > 0 && ', '}<a href={SOURCES[id].url} target="_blank" rel="noreferrer" title={SOURCES[id].detail}>{SOURCES[id].name}</a></span>
      ))}
    </p>
  );
}
