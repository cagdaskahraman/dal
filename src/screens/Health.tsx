import type { AppState } from '../engine/types';
import { healthStatus } from '../engine/health';
import { ageAt, computeStats, lifeYearsGain, minutesPerCigarette } from '../engine/stats';
import { date, dateTime, duration, num } from '../engine/format';
import { DAY, MIN } from '../engine/time';
import { milestonesIcs, download } from '../state/ics';
import { SOURCES } from '../engine/sources';
import { Sources } from './Home';
import { Meter } from '../ui/kit';

const STAGES = [
  { to: 3, name: 'İlk 3 gün', text: 'Zirve. İstekler sık, huzursuzluk yüksek.' },
  { to: 7, name: 'İlk hafta', text: 'En zor hafta. Her gün biraz daha iniş.' },
  { to: 28, name: 'İlk ay', text: 'Şiddeti azalır, istekler seyrekleşir.' },
];

export function Health({ st, now }: { st: AppState; now: Date }) {
  const p = st.profile!;
  const s = computeStats(st, now);
  const list = healthStatus(st, now);
  const next = list.find((h) => !h.done);
  const age = ageAt(p, p.quitAt);
  const gain = lifeYearsGain(age);
  const stage = STAGES.findIndex((x) => s.days < x.to);
  const from = stage > 0 ? STAGES[stage - 1].to : 0;

  return (
    <div className="screen health">
      <header className="band turq">
        <p>{s.prep ? 'İlk eşiğin' : next ? 'Sıradaki eşiğin' : 'Bütün eşikleri geçtin'}</p>
        <h1>{next ? next.m.title : 'Bedenin iyileşti'}</h1>
        {next && <p className="tnum">{s.prep ? `Son dalından ${next.m.when} sonra` : `${duration(next.at.getTime() - now.getTime())} sonra, ${next.at.getTime() - now.getTime() < 2 * DAY ? dateTime(next.at) : date(next.at)}`}</p>}
        {next && !s.prep && <Meter ratio={next.ratio} label="Sıradaki eşiğe ilerleme" />}
      </header>

      <div className="page two">
        <section className="block wide-l">
          <h2>Bedeninin takvimi</h2>
          <ol className="stem">
            {list.map((h) => {
              const isNext = h === next;
              const thenAge = ageAt(p, h.at);
              return (
                <li key={h.m.id} data-state={h.done ? 'done' : isNext ? 'next' : 'later'}>
                  <Bloom open={h.done} next={isNext} />
                  <details open={isNext || undefined}>
                    <summary>
                      <span className="when">{h.m.when}</span>
                      <b>{h.m.title}</b>
                      <span className="at">
                        {h.done ? `${date(h.at)}, geçtin` : s.prep ? 'bıraktıktan sonra' : h.m.hours > 24 * 300 ? `${date(h.at)}, ${thenAge} yaşında` : date(h.at)}
                        {h.forYou && <mark>senin için önemli</mark>}
                      </span>
                    </summary>
                    <p>{h.m.body}</p>
                    {h.m.note && <p className="note">{h.m.note}</p>}
                    <Sources ids={h.m.sources} />
                  </details>
                </li>
              );
            })}
          </ol>
          {next && !s.prep && <button type="button" className="btn ghost" onClick={() => download('dal-saglik-esikleri.ics', milestonesIcs(st, now), 'text/calendar')}>Eşikleri takvimime ekle</button>}
          {s.slipped > 0 && <p className="note">İlk 72 saatin eşikleri son içtiğin daldan, diğerleri bırakış gününden sayılır.</p>}
        </section>

        <div>
          {!s.prep && stage >= 0 && (
            <section className="block">
              <h2>Yoksunluğun neresindesin?</h2>
              <ol className="stages">
                {STAGES.map((x, i) => (
                  <li key={x.name} data-state={i < stage ? 'done' : i === stage ? 'now' : 'later'}>
                    <Meter ratio={i < stage ? 1 : i === stage ? (s.days - from) / (x.to - from) : 0} label={x.name} />
                    <b>{x.name}</b><span>{x.text}</span>
                  </li>
                ))}
              </ol>
              <Sources ids={['nci']} />
            </section>
          )}

          <section className="block life">
            <h2>Geri aldığın zaman</h2>
            <p className="figure tnum">{duration(s.lifeMinutes * MIN)}</p>
            <p>{num(s.avoided)} dal içmedin. Her dal ortalama {minutesPerCigarette(p.sex)} dakikaya mal oluyor{p.sex === 'belirtilmedi' ? '' : p.sex === 'kadin' ? ' (kadınlar için tahmin)' : ' (erkekler için tahmin)'}.</p>
            <Sources ids={['jackson']} />
            {gain ? (
              <>
                <p className="figure">{gain.years} yıl</p>
                <p>{age} yaşında bırakıyorsun. {gain.range} bırakanlar, içmeye devam edenlerden ortalama bu kadar uzun yaşıyor.</p>
                <Sources ids={[gain.source]} />
              </>
            ) : (
              <>
                <p>CDC’ye göre bırakmak her yaşta fayda sağlıyor, uzun yıllar içmiş olanlara da.</p>
                <Sources ids={['cdc']} />
              </>
            )}
            <p className="note">Bunlar büyük grupların ortalamasıdır, senin için kesin bir süre söylemez.</p>
          </section>

          <section className="block">
            <h2>Bu bilgiler nereden geliyor?</h2>
            <p>Resmi sağlık kurumlarından ve hakemli araştırmalardan. Tedavinin yerini tutmaz. Hastalığın varsa ya da ilaç kullanıyorsan doktoruna danış.</p>
            <details className="all-sources">
              <summary>Bütün kaynaklar</summary>
              <ul>{Object.entries(SOURCES).map(([k, x]) => <li key={k}><a href={x.url} target="_blank" rel="noreferrer">{x.name}</a><br /><small>{x.detail}</small></li>)}</ul>
            </details>
          </section>
        </div>
      </div>
    </div>
  );
}

function Bloom({ open, next }: { open: boolean; next: boolean }) {
  return (
    <svg className="bloom" viewBox="-20 -20 40 40" aria-hidden="true">
      {open ? (
        <>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-9" rx="6.2" ry="8" transform={`rotate(${a})`} className="petal" />)}<circle r="4.4" className="core" /></>
      ) : (
        <path d="M0 11C-9 4 -7 -7 0 -13C7 -7 9 4 0 11Z" className={next ? 'bud next' : 'bud'} />
      )}
    </svg>
  );
}
