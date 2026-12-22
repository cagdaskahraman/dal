import { useState } from 'react';
import type { Condition, Currency, FirstCig, Motive, Product, Profile, Sex, Trigger } from '../engine/types';
import { CONDITIONS, FIRST_CIG, MOTIVES, TRIGGERS } from '../engine/labels';
import { speciesFor } from '../engine/persona';
import { computeStats, lifetimeSmoked, projection } from '../engine/stats';
import { emptyState } from '../engine/defaults';
import { approx, money, num } from '../engine/format';
import { DAY, YEAR_DAYS } from '../engine/time';
import { Chips, Choice, Stepper, toLocalInput } from '../ui/kit';

export interface StepProps {
  p: Profile;
  set: (over: Partial<Profile>) => void;
}

const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];
const thisYear = () => new Date().getFullYear();

export function WhoStep({ p, set }: StepProps) {
  return (
    <>
      <label className="field">Adın<input id="name" value={p.name} maxLength={30} autoComplete="given-name" placeholder="İstersen boş bırak" onChange={(e) => set({ name: e.target.value })} /></label>
      <Stepper label="Yaşın" value={thisYear() - p.birthYear} min={13} max={100} onChange={(n) => set({ birthYear: thisYear() - n })} />
      <Choice<Sex> label="Cinsiyetin" value={p.sex} onChange={(sex) => set({ sex })} options={[['kadin', 'Kadın'], ['erkek', 'Erkek'], ['belirtilmedi', 'Söylemek istemiyorum']]} />
      <p className="note">Dal başına kaybedilen süre kadın ve erkek için farklı ölçülmüş. Yalnız o hesapta kullanılır.</p>
    </>
  );
}

type When = 'simdi' | 'biraktim' | 'gun';
export function WhenStep({ p, set }: StepProps) {
  const [mode, setMode] = useState<When>(() => {
    const diff = Date.parse(p.quitAt) - Date.now();
    return diff > 60_000 ? 'gun' : diff < -60_000 ? 'biraktim' : 'simdi';
  });
  const now = new Date();
  const choose = (m: When) => {
    setMode(m);
    const d = new Date();
    if (m === 'biraktim') d.setDate(d.getDate() - 1);
    if (m === 'gun') { d.setDate(d.getDate() + 3); d.setHours(8, 0, 0, 0); }
    set({ quitAt: d.toISOString() });
  };
  return (
    <>
      <Choice<When> label="Durumun" value={mode} onChange={choose} options={[['simdi', 'Şimdi bırakıyorum'], ['biraktim', 'Zaten bıraktım'], ['gun', 'Bir gün seçeceğim']]} />
      {mode !== 'simdi' && (
        <label className="field">{mode === 'biraktim' ? 'Son dalını ne zaman içtin?' : 'Hangi gün, hangi saat?'}
          <input id="quit-at" type="datetime-local" value={toLocalInput(new Date(p.quitAt))}
            max={mode === 'biraktim' ? toLocalInput(now) : toLocalInput(new Date(now.getTime() + 365 * DAY))} min={mode === 'gun' ? toLocalInput(now) : undefined}
            onChange={(e) => { const d = new Date(e.target.value); if (!Number.isNaN(d.getTime())) set({ quitAt: d.toISOString() }); }} />
        </label>
      )}
      {mode === 'gun' && <p className="note">O güne kadar hazırlık listen açık olacak. Yakın bir gün seç, iki haftayı geçmesin.</p>}
    </>
  );
}

const SIGN: [Currency, string][] = [['TRY', '₺ Lira'], ['EUR', '€ Euro'], ['USD', '$ Dolar'], ['GBP', '£ Sterlin']];
const DEFAULT_PRICE: Record<Currency, number> = { TRY: 130, EUR: 9, USD: 9, GBP: 16 };

export function HabitStep({ p, set, withPrice = true }: StepProps & { withPrice?: boolean }) {
  const price = p.prices[0].price;
  const setPrice = (n: number) => set({ prices: [{ ...p.prices[0], price: n }] });
  const rolling = p.product === 'sarma';
  const yearly = projection(p, YEAR_DAYS);
  return (
    <>
      <Choice<Product> label="Ne içiyorsun?" value={p.product} onChange={(product) => set(withPrice ? { product, prices: [{ ...p.prices[0], price: product === 'sarma' ? DEFAULT_PRICE[p.currency] * 3 : DEFAULT_PRICE[p.currency] }] } : { product })}
        options={withPrice ? [['paket', 'Paket sigara'], ['sarma', 'Sarma tütün']] : [[p.product, p.product === 'paket' ? 'Paket sigara' : 'Sarma tütün']]} />
      <Stepper label="Günde kaç dal?" value={p.cpd} min={1} max={80} unit="dal" range onChange={(cpd) => set({ cpd })} />
      {!rolling && <Stepper label="Pakette kaç dal var?" value={p.perPack} min={5} max={50} onChange={(perPack) => set({ perPack })} />}
      {withPrice && (
        <>
          <div className="field-row">
            <label className="field">{rolling ? 'Haftada tütüne ne kadar veriyorsun?' : 'Bir paketin fiyatı'}
              <input id="pack-price" type="number" inputMode="decimal" min="0" step="any" value={price || ''} onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))} />
            </label>
            <label className="field">Para birimi
              <select id="currency" value={p.currency} onChange={(e) => { const currency = e.target.value as Currency; set({ currency, prices: [{ ...p.prices[0], price: DEFAULT_PRICE[currency] * (rolling ? 3 : 1) }] }); }}>
                {SIGN.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
              </select>
            </label>
          </div>
          {p.currency === 'TRY' && !rolling && <p className="note">Aralık 2026’da paketler yaklaşık 110 ile 145 TL arasında. Zam gelince Para ekranından güncellersin.</p>}
          {price > 0 && <p className="echo">Yılda yaklaşık <b className="tnum">{money(approx(yearly), p.currency, 0)}</b> ediyor.</p>}
        </>
      )}
    </>
  );
}

export function PastStep({ p, set }: StepProps) {
  const age = thisYear() - p.birthYear;
  const life = lifetimeSmoked(p, new Date());
  return (
    <>
      <Stepper label="Kaç yıldır içiyorsun?" value={p.smokedYears} min={0} max={Math.max(1, age - 8)} unit="yıl" range onChange={(smokedYears) => set({ smokedYears })} />
      {p.smokedYears > 0 && <p className="echo">Aşağı yukarı <b className="tnum">{num(approx(life.cigs))}</b> dal.</p>}
      <Choice<FirstCig> label="Sabah ilk sigaranı uyandıktan ne kadar sonra içersin?" value={p.firstCig} onChange={(firstCig) => set({ firstCig })} options={keys(FIRST_CIG).map((k) => [k, FIRST_CIG[k]])} />
      <Stepper label="Daha önce en uzun kaç gün bıraktın?" value={p.bestPastDays} min={0} max={3650} unit="gün" onChange={(bestPastDays) => set({ bestPastDays })} />
      <p className="note">İlk denemense sıfır kalsın. Rekorun varsa geçtiğin gün sana özel bir çini açılır.</p>
    </>
  );
}

export function WhyStep({ p, set }: StepProps) {
  const sp = speciesFor(p.motives);
  return (
    <>
      <Chips<Motive> label="Bırakma sebeplerin" ranked value={p.motives} onChange={(motives) => set({ motives })} options={keys(MOTIVES).map((k) => [k, MOTIVES[k].label])} />
      {p.motives.length > 0 && <p className="echo">Ağacın bir <b>{sp.name.toLocaleLowerCase('tr-TR')}</b> olacak. {sp.why}</p>}
    </>
  );
}

export function TriggerStep({ p, set }: StepProps) {
  const minor = thisYear() - p.birthYear < 18;
  return (
    <>
      <Chips<Trigger> label="Sigarayı sana ne yaktırıyor?" value={p.triggers} onChange={(triggers) => set({ triggers })}
        options={keys(TRIGGERS).filter((k) => !minor || (k !== 'alkol' && k !== 'araba')).map((k) => [k, TRIGGERS[k].label])} />
      {p.triggers.length > 0 && <p className="echo">{TRIGGERS[p.triggers[p.triggers.length - 1]].plan}</p>}
    </>
  );
}

export function BodyStep({ p, set }: StepProps) {
  return (
    <>
      <Chips<Condition> label="Sağlık durumun" value={p.conditions} onChange={(conditions) => set({ conditions })} options={keys(CONDITIONS).map((k) => [k, CONDITIONS[k]])} />
      <p className="note">Hiçbiri yoksa boş geç. Seçersen seni en çok ilgilendiren sağlık eşikleri öne çıkar.</p>
    </>
  );
}

export function newProfile(): Profile {
  const now = new Date().toISOString();
  return {
    name: '', birthYear: thisYear() - 32, sex: 'belirtilmedi', product: 'paket', cpd: 15, perPack: 20, currency: 'TRY',
    prices: [{ from: now, price: DEFAULT_PRICE.TRY }], smokedYears: 10, firstCig: '6-30', motives: [], triggers: [], conditions: [],
    bestPastDays: 0, quitAt: now, seed: Math.floor(Math.random() * 2 ** 31),
  };
}

export const previewStats = (p: Profile) => computeStats({ ...emptyState(), profile: p }, new Date());
