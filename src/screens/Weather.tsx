import type { AppState } from '../engine/types';
import { forecast, forecastLine, WIND_NAMES, type Wind } from '../engine/forecast';
import { TRIGGERS } from '../engine/labels';

/** Rüzgâr arttıkça eğilen lale */
function WindTulip({ wind }: { wind: Wind }) {
  const lean = [0, 7, 15, 23][wind];
  // Eğildikçe kök sola kayar, çiçek ortada kalır
  const x = 36 - lean * 0.8;
  const top = 17 + wind * 2.4;
  return (
    <svg viewBox="0 0 72 60" aria-hidden="true">
      <path d={`M${x} 57Q${x} 38 ${x + lean} ${top + 11}`} className="wt-stem" />
      <path d="M0 0C-7 -7 -9 -15 -8 -22C-2 -16 1 -9 0 0Z" transform={`translate(${x} 57)`} className="wt-leaf" />
      <g transform={`translate(${x + lean} ${top + 12}) rotate(${lean * 2.7})`}>
        <path d="M0 0C-10 -2 -7 -12 -9 -23C-4 -18 -2 -19 0 -25C2 -19 4 -18 9 -23C7 -12 10 -2 0 0Z" className="wt-head" data-w={wind} />
        <path d="M0 0C4 -6 3 -13 0 -19C-3 -13 -4 -6 0 0Z" className="wt-mid" />
      </g>
      {wind > 0 && <path d={['', 'M2 22h9', 'M1 16h11M4 25h10', 'M0 8h15M3 17h13M0 26h9'][wind]} className="wt-line" />}
    </svg>
  );
}

export function Weather({ st, now }: { st: AppState; now: Date }) {
  const f = forecast(st, now);
  const plan = f.next?.trigger ? TRIGGERS[f.next.trigger] : null;
  return (
    <section className="block weather">
      <h2>Kriz hava durumu</h2>
      <p>{forecastLine(f)}</p>
      <ol className="winds">
        {f.slots.map((s, i) => (
          <li key={s.id} data-state={i ? 'later' : 'now'} aria-current={i === 0 ? 'time' : undefined}>
            <span>{i ? s.name : 'Şimdi'}</span>
            <WindTulip wind={s.wind} />
            <b>{WIND_NAMES[s.wind]}</b>
          </li>
        ))}
      </ol>
      {plan && <p><b>{plan.label}:</b> {plan.plan}</p>}
      <p className="note">{f.records ? `Tetikleyicilerinden ve ${f.records} kriz kaydından tahmin edildi. Kaydettikçe sana benzer.` : 'Tetikleyicilerinden tahmin edildi. Krizlerini kaydettikçe sana benzer.'}</p>
    </section>
  );
}
