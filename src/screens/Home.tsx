import { useState } from 'react';
import type { AppState, Mood } from '../engine/types';
import { computeStats, goalProgress } from '../engine/stats';
import { healthStatus, smokeClouds } from '../engine/health';
import { dailyLine, greeting, shareLine } from '../engine/copy';
import { persona } from '../engine/persona';
import { PREP_STEPS, questsFor } from '../engine/quests';
import { cardOfDay } from '../engine/cards';
import { SOURCES } from '../engine/sources';
import { levelFor, xpOf } from '../engine/levels';
import { clock, date, duration, money, num } from '../engine/format';
import { DAY, dayKey } from '../engine/time';
import { TreeScene } from '../tree/TreeScene';
import { foliage, generate, growthOf, SPEC } from '../tree/generate';
import { update } from '../state/store';
import { setCheckin, togglePrep, toggleQuest } from '../state/actions';
import { Icon, Meter, Sheet } from '../ui/kit';
import { InstallBlock } from '../ui/Install';
import { shareTree } from '../tree/share';

export function useScene(st: AppState, now: Date) {
  const p = st.profile!;
  const s = computeStats(st, now);
  const who = persona(p);
  const health = healthStatus(st, now);
  const smoke = smokeClouds(st, now);
  const wins = st.cravings.filter((c) => c.outcome === 'gecti').length;
  const f = foliage(generate(p.seed, who.species), growthOf(s.days), s.avoided);
  const unit = SPEC[who.species].unit === 'cicek' ? 'çiçek' : 'yaprak';
  return {
    unit, unitSize: f.unit, who, s, wins,
    tulips: health.filter((h) => h.done).length,
    scene: {
      seed: p.seed, species: who.species, days: s.days, avoided: s.avoided, fruits: wins,
      knots: st.slips.filter((x) => Date.parse(x.at) >= Date.parse(p.quitAt)).length,
      tulips: health.filter((h) => h.done).length, clouds: smoke.left, cloudTotal: smoke.total,
      label: `${who.speciesName} ağacın: ${num(s.avoided)} içilmemiş dal, ${wins} meyve, gökyüzünde ${smoke.left} duman.`,
    },
  };
}

function elapsed(ms: number, slipped: number): { main: string; sub: string } {
  const days = Math.floor(ms / DAY);
  if (days < 1) return { main: clock(ms), sub: slipped ? 'bıraktığından beri' : 'dumansız' };
  if (days < 365) return { main: `${days} gün`, sub: clock(ms) };
  return { main: duration(ms, 2), sub: clock(ms) };
}

const MOODS: [Mood, string][] = [[1, 'Çok zor'], [2, 'Zor'], [3, 'İdare eder'], [4, 'İyi'], [5, 'Çok iyi']];

export function Home({ st, now, go, onSlip }: { st: AppState; now: Date; go: (t: string) => void; onSlip: () => void }) {
  const p = st.profile!;
  const { scene, s, who, unit, unitSize, wins, tulips } = useScene(st, now);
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
        <TreeScene {...scene} room={0.64} />
        <div className="hero-top">
          <p className="hello">{greeting(st, now)}</p>
          {s.prep ? (
            <>
              <h1 className="big">{until > DAY ? `${Math.ceil(until / DAY)} gün` : clock(until)}</h1>
              <p className="hero-sub">kaldı, {date(p.quitAt)}</p>
            </>
          ) : (
            <>
              <h1 className="big">{e.main}</h1>
              <p className="hero-sub tnum">{e.sub}</p>
            </>
          )}
        </div>
        <div className="hero-foot">
          <button type="button" className="hero-fact" onClick={() => setLegend(true)}>
            {s.prep ? <span>Bıraktığında her gün {p.cpd} {unit} açacak.</span> : (
              <>
                <strong className="tnum">{num(s.avoided)}</strong>
                <span>dal içmedin.<span className="unit"> Her {unit} {unitSize === 1 ? 'bir dal' : `${num(unitSize)} dal`}.</span></span>
              </>
            )}
          </button>
          {!s.prep && <button type="button" className="icon-btn on-dark" aria-label="Ağacını paylaş" onClick={async () => setShareMsg(await shareTree(scene, e.main, shareLine(s)))}>
            <Icon name="paylas" />
          </button>}
        </div>
      </section>

      <div className="page">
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

      {legend && (
        <Sheet title="Ağacını oku" onClose={() => setLegend(false)}>
          <p>Senin ağacın bir {who.speciesName.toLocaleLowerCase('tr-TR')}. {who.speciesWhy} Dallarının biçimi yalnız sana ait.</p>
          <dl className="legend">
            <div><dt>{num(s.avoided)} dal</dt><dd>İçmediğin sigaralar. Ağaçta her {unit} {unitSize === 1 ? 'bir dal' : `${num(unitSize)} dal`} eder.</dd></div>
            <div><dt>{wins} meyve</dt><dd>Atlattığın krizler.</dd></div>
            <div><dt>{tulips} lale</dt><dd>Bedeninin geçtiği sağlık eşikleri.</dd></div>
            <div><dt>{scene.clouds} duman</dt><dd>İlk yılın kalan eşikleri. Her eşikte bir duman dağılır, birinci yılda gök açılır.</dd></div>
            <div><dt>{scene.knots} budak</dt><dd>Kaçamakların izi. Ağaç budağın çevresinden büyümeye devam eder.</dd></div>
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
