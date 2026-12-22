import { useRef, useState } from 'react';
import type { AppState, Profile } from '../engine/types';
import { emptyState } from '../engine/defaults';
import { persona, speciesFor } from '../engine/persona';
import { dependence } from '../engine/dependence';
import { achievements } from '../engine/achievements';
import { computeStats, lifeYearsGain, ageAt } from '../engine/stats';
import { money } from '../engine/format';
import { normalize, uid, update } from '../state/store';
import { TreeScene } from '../tree/TreeScene';
import { BodyStep, HabitStep, newProfile, PastStep, TriggerStep, WhenStep, WhoStep, WhyStep } from './steps';
import { Icon } from '../ui/kit';
import { InstallFirst } from '../ui/Install';
import { useInstallMode } from '../state/install';
import { AboutSheet } from './About';

const STEPS = [
  { id: 'kim', title: 'Seni tanıyalım', C: WhoStep },
  { id: 'ne-zaman', title: 'Ne zaman bırakıyorsun?', C: WhenStep },
  { id: 'aliskanlik', title: 'Ne kadar içiyordun?', C: HabitStep },
  { id: 'gecmis', title: 'Bu iş ne kadar eski?', C: PastStep },
  { id: 'neden', title: 'Neden bırakıyorsun?', C: WhyStep },
  { id: 'tetik', title: 'Sigarayı sana ne yaktırıyor?', C: TriggerStep },
  { id: 'beden', title: 'Bilmemiz gereken bir şey var mı?', C: BodyStep },
] as const;

const PREVIEW = [0, 0.05, 0.4, 1, 3, 12, 40, 90];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(-1);
  const [p, setP] = useState<Profile>(newProfile);
  const [goalName, setGoalName] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [letter, setLetter] = useState('');
  const [err, setErr] = useState('');
  const [about, setAbout] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const set = (over: Partial<Profile>) => setP((x) => ({ ...x, ...over }));
  const last = STEPS.length;
  const move = (n: number) => { setStep(n); top.current?.scrollTo(0, 0); requestAnimationFrame(() => document.getElementById('ob-title')?.focus()); };

  const finish = () => {
    const now = new Date();
    const quit = new Date(p.quitAt);
    // "Şimdi bırakıyorum" seçildiyse formu doldururken geçen dakikalar sayılmasın
    const quitAt = Math.abs(quit.getTime() - now.getTime()) < 30 * 60_000 && quit <= now ? now : quit;
    const from = quitAt < now ? quitAt : now;
    const profile: Profile = { ...p, quitAt: quitAt.toISOString(), prices: [{ from: from.toISOString(), price: p.prices[0].price }] };
    const amount = Number(goalAmount);
    const base: AppState = {
      ...emptyState(), profile, letter: letter.trim(),
      goals: goalName.trim() && amount > 0 ? [{ id: uid(), name: goalName.trim(), amount, createdAt: now.toISOString() }] : [],
    };
    // Eskiden bırakmış biri onlarca kutlamayla karşılaşmasın
    update(() => ({ ...base, seen: achievements(base, now).filter((a) => a.done).map((a) => a.id) }));
    // Tarayıcı yer açmak için kayıtları kendiliğinden silmesin
    navigator.storage?.persist?.().catch(() => {});
    onDone();
  };

  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      const s = normalize(JSON.parse(await f.text()));
      if (!s?.profile) throw new Error();
      update(() => s);
      onDone();
    } catch {
      setErr('Bu dosya bir Dal yedeği değil. “dal-yedek” ile başlayan .json dosyasını seç.');
    }
  };

  const mode = useInstallMode();
  const ios = mode === 'ios' || mode === 'ios-uygulama';
  const who = persona(p);
  const dep = dependence(p);
  const stats = computeStats({ ...emptyState(), profile: p }, new Date());
  const gain = lifeYearsGain(ageAt(p, p.quitAt));
  const shown = Math.max(0, step + 1);
  const cur = step >= 0 && step < last ? STEPS[step] : null;
  const valid = cur?.id !== 'aliskanlik' || p.prices[0].price > 0;

  return (
    <div className="ob">
      <div className="ob-scene">
        <TreeScene seed={step < 0 ? 42 : p.seed} species={step < 0 ? 'erik' : speciesFor(p.motives).s} days={step < 0 ? 150 : PREVIEW[Math.min(shown, 7)]} avoided={step < 0 ? 2400 : [0, 0, 6, 18, 60, 200, 500, 900][Math.min(shown, 7)]}
          fruits={step < 0 ? 7 : 0} knots={0} tulips={step < 0 ? 10 : 0} clouds={step < 0 ? 2 : Math.max(0, 12 - Math.round(shown * 1.5))} cloudTotal={12} room={step < 0 ? (ios ? 0.48 : 0.6) : 0.8} label="Büyüyen ağacının ön izlemesi" animate={false} />
        {step === -1 && <div className="ob-brand"><h1>Dal</h1><p>İçmediğin her dal, ağacında bir çiçek açar.</p></div>}
      </div>

      <div className="ob-panel" ref={top}>
        {step >= 0 && (
          <div className="ob-nav">
            <button type="button" className="icon-btn" aria-label="Geri" onClick={() => move(step - 1)}><Icon name="geri" /></button>
            <div className="ob-prog" role="progressbar" aria-label="Kurulum" aria-valuemin={0} aria-valuemax={last + 1} aria-valuenow={step + 1}>
              {Array.from({ length: last + 2 }, (_, i) => <i key={i} data-on={i <= step || undefined} />)}
            </div>
          </div>
        )}

        {step === -1 && (
          <div className="ob-body">
            <h2 id="ob-title" tabIndex={-1}>{ios ? 'Önce ana ekranına ekle' : 'Bir dakika sorularla başlayalım'}</h2>
            {ios ? <InstallFirst inApp={mode === 'ios-uygulama'} /> : <p>Yaşın, ne kadar içtiğin, neden bıraktığın. Ağacın, planın ve hesapların bunlara göre kurulur.</p>}
            <p className="note">Yazdıkların bu cihazda kalır, hiçbir yere gönderilmez. Dal bilgi ve destek verir, doktorun yerini tutmaz. <button type="button" className="inline" onClick={() => setAbout(true)}>Gizlilik ve sorumluluk</button></p>
            <div className="stack">
              <button type="button" className={ios ? 'btn ghost' : 'btn'} onClick={() => move(0)}>{ios ? 'Yine de burada başla' : 'Başla'}</button>
              <label className="btn quiet file">Yedeğim var<input type="file" accept="application/json,.json" onChange={(e) => restore(e.target.files?.[0])} /></label>
            </div>
            {err && <p className="error" role="alert">{err}</p>}
            {about && <AboutSheet onClose={() => setAbout(false)} />}
          </div>
        )}

        {cur && (
          <form className="ob-body" onSubmit={(e) => { e.preventDefault(); if (valid) move(step + 1); }}>
            <h2 id="ob-title" tabIndex={-1}>{cur.title}</h2>
            <cur.C key={cur.id} p={p} set={set} />
            <button className="btn" disabled={!valid}>Devam</button>
          </form>
        )}

        {step === last && (
          <form className="ob-body" onSubmit={(e) => { e.preventDefault(); move(step + 1); }}>
            <h2 id="ob-title" tabIndex={-1}>Kendine iki söz</h2>
            <div className="field-row">
              <label className="field">Biriken parayla ne alacaksın?<input id="ob-goal" value={goalName} maxLength={40} placeholder="Bir bisiklet" onChange={(e) => setGoalName(e.target.value)} /></label>
              <label className="field">Fiyatı<input id="ob-amount" type="number" inputMode="decimal" min="1" value={goalAmount} onChange={(e) => setGoalAmount(e.target.value)} /></label>
            </div>
            {Number(goalAmount) > 0 && stats.perDay > 0 && <p className="echo">{Math.ceil(Number(goalAmount) / stats.perDay)} günlük sigara parası.</p>}
            <label className="field">Krizde okuyacağın bir not<textarea id="ob-letter" rows={4} maxLength={400} value={letter} placeholder="Zor bir anda kendine ne söylerdin?" onChange={(e) => setLetter(e.target.value)} /></label>
            <p className="note">İkisi de isteğe bağlı, sonra da ekleyebilirsin.</p>
            <button className="btn">Profilimi göster</button>
          </form>
        )}

        {step === last + 1 && (
          <div className="ob-body">
            <h2 id="ob-title" tabIndex={-1}>{who.title}</h2>
            <p>{who.summary}</p>
            <dl className="facts">
              <div><dt>Gücün</dt><dd>{who.strength}</dd></div>
              <div><dt>Dikkat</dt><dd>{who.watch}</dd></div>
              <div><dt>{dep.label}</dt><dd>{dep.text}</dd></div>
              <div><dt>Ağacın</dt><dd>{who.speciesName}. {who.speciesWhy}</dd></div>
              <div><dt>Bir yılda</dt><dd className="tnum">{money(stats.perDay * 365.25, p.currency, 0)} cebinde kalır.{gain ? ` Bu yaşta bırakanlar ortalama ${gain.years} yıl kazanıyor.` : ''}</dd></div>
            </dl>
            <button type="button" className="btn" onClick={finish}>Fidanı dik</button>
          </div>
        )}
      </div>
    </div>
  );
}
