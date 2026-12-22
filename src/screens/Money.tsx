import { useState } from 'react';
import type { AppState } from '../engine/types';
import { computeStats, goalProgress, lifetimeSmoked, priceAt, projection } from '../engine/stats';
import { approx, date, money, num } from '../engine/format';
import { DAY, YEAR_DAYS } from '../engine/time';
import { uid, update } from '../state/store';
import { addGoal, addPrice, buyGoal, removeGoal, removePrice } from '../state/actions';
import { Meter, Sheet, toDateInput } from '../ui/kit';

export function Money({ st, now }: { st: AppState; now: Date }) {
  const p = st.profile!;
  const s = computeStats(st, now);
  const g = goalProgress(st, now);
  const life = lifetimeSmoked(p, now);
  const m = (n: number, d?: number) => money(n, p.currency, d);
  const [sheet, setSheet] = useState<'hedef' | 'zam' | null>(null);
  const bought = st.goals.filter((x) => x.boughtAt);
  const unit = p.product === 'sarma' ? 'haftalık harcama' : 'paket fiyatı';

  return (
    <div className="screen">
      <header className="band emerald">
        <p>{s.prep ? 'Bıraktığında her gün cebinde kalacak' : 'Sigaraya gitmeyen para'}</p>
        <h1 className="tnum">{s.prep ? m(s.perDay) : m(s.saved, 2)}</h1>
        {!s.prep && <p className="tnum">Her gün {m(s.perDay)} daha. İçmediğin her dal {m(s.costPerCig, 2)}.</p>}
      </header>

      <div className="page two">
        <div className="wide-l">
          <section className="block">
            <h2>Ne için biriktiriyorsun?</h2>
            {g.items.length === 0 && <p>Bir hedef koy, sigaraya gitmeyen paran ona aksın. Kaç gün kaldığını buradan görürsün.</p>}
            <ul className="goals">
              {g.items.map(({ goal, ratio, daysLeft }) => (
                <li key={goal.id}>
                  <div className="goal-head"><b>{goal.name}</b><span className="tnum">{m(goal.amount)}</span></div>
                  <Meter ratio={ratio} label={goal.name} />
                  <div className="goal-foot">
                    <span className="tnum">{ratio >= 1 ? 'Paran hazır.' : s.prep ? `Bıraktıktan ${num(daysLeft)} gün sonra` : `${num(daysLeft)} gün kaldı, ${date(new Date(now.getTime() + daysLeft * DAY), daysLeft > 300)}`}</span>
                    <span>
                      {ratio >= 1 && <button type="button" className="btn small" onClick={() => update(buyGoal(goal.id, now))}>Aldım</button>}
                      <button type="button" className="btn small ghost" onClick={() => update(removeGoal(goal.id))} aria-label={`${goal.name} hedefini sil`}>Sil</button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" className="btn" onClick={() => setSheet('hedef')}>Hedef ekle</button>
            {bought.length > 0 && <p className="note">Kendine aldıkların: {bought.map((b) => b.name).join(', ')}. Toplam {m(g.spent)}, kalan {m(g.available)}.</p>}
          </section>

          <section className="block">
            <h2>Böyle giderse</h2>
            <table className="future">
              <tbody>
                {([['1 ay', 30.44], ['1 yıl', YEAR_DAYS], ['5 yıl', 5 * YEAR_DAYS], ['10 yıl', 10 * YEAR_DAYS]] as const).map(([t, d]) => (
                  <tr key={t}><th scope="row">{t}</th><td className="tnum">{m(projection(p, d, now))}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="note">Bugünkü fiyatla hesaplandı. Zam gelirse gerçek rakam daha yüksek olur.</p>
          </section>
        </div>

        <div>
          <section className="block">
            <h2>Zam takibi</h2>
            <p>Şu anki {unit} <b className="tnum">{m(priceAt(p, now))}</b>. Yeni fiyatı girersen eski günlerin eski fiyattan sayılmaya devam eder.</p>
            <ul className="prices">
              {[...p.prices].reverse().map((e) => (
                <li key={e.from}>
                  <span>{date(e.from)}</span><b className="tnum">{m(e.price)}</b>
                  {p.prices.length > 1 && <button type="button" className="btn small ghost" onClick={() => update(removePrice(e.from))} aria-label={`${date(e.from)} fiyatını sil`}>Sil</button>}
                </li>
              ))}
            </ul>
            <button type="button" className="btn ghost" onClick={() => setSheet('zam')}>Yeni fiyat gir</button>
          </section>

          {p.smokedYears > 0 && (
            <section className="block">
              <h2>Bugüne kadar</h2>
              <p className="figure tnum">{num(approx(life.cigs))} dal</p>
              <p>{num(p.smokedYears)} yılda, günde {num(p.cpd)} daldan. Bugünkü fiyatla yaklaşık {m(approx(life.money))} ediyor. O defter kapandı.</p>
            </section>
          )}
        </div>
      </div>

      {sheet === 'hedef' && <GoalSheet currency={p.currency} onClose={() => setSheet(null)} />}
      {sheet === 'zam' && <PriceSheet st={st} now={now} unit={unit} onClose={() => setSheet(null)} />}
    </div>
  );
}

function GoalSheet({ currency, onClose }: { currency: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const n = Number(amount);
  const ok = name.trim().length > 0 && n > 0;
  return (
    <Sheet title="Yeni hedef" onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; update(addGoal({ id: uid(), name: name.trim(), amount: n, createdAt: new Date().toISOString() })); onClose(); }}>
        <label>Ne alacaksın?<input id="goal-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Kulaklık, hafta sonu tatili, bisiklet" /></label>
        <label>Fiyatı ({currency})<input id="goal-amount" type="number" inputMode="decimal" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <button className="btn" disabled={!ok}>Hedefi ekle</button>
      </form>
    </Sheet>
  );
}

function PriceSheet({ st, now, unit, onClose }: { st: AppState; now: Date; unit: string; onClose: () => void }) {
  const [price, setPrice] = useState(String(priceAt(st.profile!, now)));
  const [from, setFrom] = useState(toDateInput(now));
  const n = Number(price);
  const at = new Date(`${from}T00:00`);
  const ok = n > 0 && !Number.isNaN(at.getTime()) && at.getTime() <= now.getTime();
  return (
    <Sheet title="Yeni fiyat" onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; update(addPrice(n, at)); onClose(); }}>
        <label>Yeni {unit}<input id="price" type="number" inputMode="decimal" step="any" min="0" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label>Ne zamandan beri?<input id="price-from" type="date" max={toDateInput(now)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <button className="btn" disabled={!ok}>Fiyatı kaydet</button>
      </form>
    </Sheet>
  );
}
