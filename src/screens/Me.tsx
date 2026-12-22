import { useState } from 'react';
import type { AppState, Profile, Theme } from '../engine/types';
import { persona, triggerPlans } from '../engine/persona';
import { dependence } from '../engine/dependence';
import { bestTool, insights, INSIGHT_MIN } from '../engine/insights';
import { TRIGGERS } from '../engine/labels';
import { date, dateTime, duration, num } from '../engine/format';
import { ms } from '../engine/time';
import { emptyState } from '../engine/defaults';
import { isStorageOk, normalize, update } from '../state/store';
import { removeSlip, saveProfile } from '../state/actions';
import { saveBackup } from '../state/ics';
import { Choice, Sheet } from '../ui/kit';
import { Sources } from './Home';
import { TOOL_NAMES } from './Crisis';
import { AboutSheet } from './About';
import { BodyStep, HabitStep, PastStep, TriggerStep, WhenStep, WhoStep, WhyStep } from './steps';

const EDITS = [
  ['Kişisel bilgiler', WhoStep], ['Bırakış tarihi', WhenStep], ['İçtiğin miktar', HabitStep], ['Geçmişin', PastStep],
  ['Sebeplerin', WhyStep], ['Tetikleyicilerin', TriggerStep], ['Sağlık durumun', BodyStep],
] as const;

export function Me({ st, now }: { st: AppState; now: Date }) {
  const p = st.profile!;
  const who = persona(p);
  const dep = dependence(p);
  const ins = insights(st, now);
  const tool = bestTool(st);
  const [edit, setEdit] = useState<number | null>(null);
  const [letter, setLetter] = useState(st.letter);
  const [wipe, setWipe] = useState(false);
  const [about, setAbout] = useState(false);
  const [msg, setMsg] = useState('');

  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const s = normalize(JSON.parse(await f.text()));
      if (!s?.profile) throw new Error();
      update(() => s);
      setLetter(s.letter);
      setMsg('Yedek yüklendi.');
    } catch {
      setMsg('Bu dosya bir Dal yedeği değil. Verilerin olduğu gibi duruyor.');
    }
  };

  return (
    <div className="screen">
      <header className="band deep">
        <p>{p.name || 'Sen'}</p>
        <h1>{who.title}</h1>
        <p>{who.summary}</p>
      </header>
      <div className="page two">
        <div className="wide-l">
          <section className="block">
            <h2>Seni böyle tanıyoruz</h2>
            <dl className="facts">
              <div><dt>Gücün</dt><dd>{who.strength}</dd></div>
              <div><dt>Dikkat</dt><dd>{who.watch}</dd></div>
              <div><dt>{dep.label}, {dep.score}/6</dt><dd>{dep.text}</dd></div>
            </dl>
            <Sources ids={['hsi']} />
          </section>

          {p.triggers.length > 0 && (
            <section className="block">
              <h2>Zor anlar için planın</h2>
              <dl className="facts">
                {triggerPlans(p).map((t) => <div key={t.id}><dt>{t.label}</dt><dd>{t.plan}</dd></div>)}
              </dl>
            </section>
          )}

          <section className="block">
            <h2>Krizlerinin örüntüsü</h2>
            {ins.ready ? (
              <>
                <p>
                  {ins.total} krizin {ins.won} tanesini atlattın. İstekler en çok <b className="tnum">{ins.peakHour}.00 ile {(ins.peakHour! + 1) % 24}.00</b> arasında geliyor
                  {ins.topTrigger ? <>, en sık sebebi <b>{TRIGGERS[ins.topTrigger].label.toLocaleLowerCase('tr-TR')}</b>.</> : '.'}
                  {ins.lastWeek > 0 && ins.thisWeek <= ins.lastWeek - 2 ? ` Bu hafta ${ins.thisWeek}, geçen hafta ${ins.lastWeek}: azalıyor.` : ''}
                </p>
                <Hours hours={ins.hours} peak={ins.peakHour!} />
                {tool && <p>En çok işine yarayan: <b>{TOOL_NAMES[tool.tool]}</b>, {tool.wins} krizi onunla atlattın. Kriz ekranı onunla açılıyor.</p>}
                {ins.topTrigger && <p className="note">{TRIGGERS[ins.topTrigger].plan}</p>}
              </>
            ) : (
              <p>{INSIGHT_MIN - ins.total} kriz daha kaydedersen hangi saatte ve neden zorlandığını burada görürsün.</p>
            )}
          </section>

          <section className="block">
            <h2>Kendine notun</h2>
            <textarea id="letter" rows={4} maxLength={400} value={letter} aria-label="Kendine notun" placeholder="Zor bir anda kendine ne söylerdin?" onChange={(e) => setLetter(e.target.value)} />
            <button type="button" className="btn ghost" disabled={letter.trim() === st.letter} onClick={() => update((s) => ({ ...s, letter: letter.trim() }))}>{letter.trim() === st.letter && st.letter ? 'Kaydedildi' : 'Notu kaydet'}</button>
          </section>
        </div>

        <div>
          <section className="block help">
            <h2>Yalnız yapmak zorunda değilsin</h2>
            <dl className="facts">
              <div><dt><a href="tel:171">ALO 171</a></dt><dd>Sağlık Bakanlığı Sigara Bırakma Danışma Hattı. 7 gün 24 saat.</dd></div>
              <div><dt><a href="tel:115">YEDAM 115</a></dt><dd>Yeşilay Danışmanlık Merkezi, ücretsiz psikolojik destek. Her gün 09.00 ile 00.00 arası, 15 yaş ve üzeri.</dd></div>
              <div><dt><a href="tel:182">MHRS 182</a></dt><dd>Sigara bırakma polikliniğinden randevu.</dd></div>
              <div><dt><a href="tel:112">112</a></dt><dd>Göğüs ağrısı, nefes alamama ya da kendine zarar verme düşüncesi varsa hemen ara.</dd></div>
            </dl>
            <Sources ids={['alo171', 'yesilay']} />
          </section>

          <section className="block">
            <h2>Bilgilerini düzenle</h2>
            <ul className="links">{EDITS.map(([t], i) => <li key={t}><button type="button" onClick={() => setEdit(i)}>{t}</button></li>)}</ul>
          </section>

          {(st.slips.length > 0 || st.attempts.length > 0) && (
            <section className="block">
              <h2>Geçmiş</h2>
              <ul className="prices">
                {[...st.slips].reverse().map((x) => (
                  <li key={x.id}><span>{dateTime(x.at)}</span><b>{x.count} dal</b><button type="button" className="btn small ghost" onClick={() => update(removeSlip(x.id))} aria-label={`${dateTime(x.at)} kaçamağını sil`}>Sil</button></li>
                ))}
                {[...st.attempts].reverse().map((a) => (
                  <li key={a.quitAt}><span>{date(a.quitAt)} denemesi</span><b>{duration(ms(a.endedAt) - ms(a.quitAt))}, {num(a.avoided)} dal</b></li>
                ))}
              </ul>
            </section>
          )}

          <section className="block">
            <h2>Uygulama</h2>
            <Choice<Theme> label="Görünüm" value={st.theme} onChange={(theme) => update((s) => ({ ...s, theme }))} options={[['auto', 'Cihaza göre'], ['light', 'Beyaz çini'], ['dark', 'Gece çinisi']]} />
            <p>Verilerin yalnız bu cihazda. Telefon değiştirmeden ya da tarayıcı verisini silmeden önce yedek al.</p>
            {!isStorageOk() && <p className="error" role="alert">Bu tarayıcı kayda izin vermiyor. Gizli sekmedeysen normal sekmede aç, yoksa verilerin kapanınca silinir.</p>}
            <div className="btns">
              <button type="button" className="btn ghost" onClick={() => saveBackup(st, now)}>Yedek indir</button>
              <label className="btn ghost file">Yedek yükle<input type="file" accept="application/json,.json" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} /></label>
              <button type="button" className="btn ghost" onClick={() => setWipe(true)}>Her şeyi sil</button>
            </div>
            {msg && <p className="note" role="status">{msg}</p>}
            <ul className="links"><li><button type="button" onClick={() => setAbout(true)}>Gizlilik ve sorumluluk</button></li></ul>
          </section>
        </div>
      </div>

      {edit !== null && <EditSheet i={edit} p={p} onClose={() => setEdit(null)} />}
      {about && <AboutSheet onClose={() => setAbout(false)} />}
      {wipe && (
        <Sheet title="Her şey silinsin mi?" onClose={() => setWipe(false)}>
          <p>Ağacın, çinilerin, krizlerin ve ayarların bu cihazdan silinir. Yedeğin yoksa geri gelmez.</p>
          <div className="stack">
            <button type="button" className="btn danger" onClick={() => update(() => emptyState())}>Hepsini sil</button>
            <button type="button" className="btn ghost" onClick={() => setWipe(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function EditSheet({ i, p, onClose }: { i: number; p: Profile; onClose: () => void }) {
  const [title, C] = EDITS[i];
  const [draft, setDraft] = useState(p);
  const set = (o: Partial<Profile>) => setDraft((d) => ({ ...d, ...o }));
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); update(saveProfile(draft, new Date())); onClose(); }}>
        {C === HabitStep ? <HabitStep p={draft} set={set} withPrice={false} /> : <C p={draft} set={set} />}
        <button className="btn">Kaydet</button>
      </form>
    </Sheet>
  );
}

/** Saat saat kriz sayısı. Tek seri, tek renk; en yoğun saat vurgulu. */
function Hours({ hours, peak }: { hours: number[]; peak: number }) {
  const max = Math.max(...hours);
  const [tip, setTip] = useState<number | null>(null);
  return (
    <figure className="hours">
      <div className="hours-plot" onPointerLeave={() => setTip(null)}>
        {hours.map((n, h) => (
          <button key={h} type="button" data-peak={h === peak || undefined} aria-label={`${h}.00: ${n} kriz`} onPointerEnter={() => setTip(h)} onFocus={() => setTip(h)} onBlur={() => setTip(null)}>
            <i style={{ height: `${(n / max) * 100}%` }} />
          </button>
        ))}
        {tip !== null && <output style={{ left: `${Math.min(88, Math.max(12, ((tip + 0.5) / 24) * 100))}%` }}><b>{hours[tip]} kriz</b> {tip}.00-{(tip + 1) % 24}.00</output>}
      </div>
      <div className="hours-axis" aria-hidden="true"><span>0.00</span><span>6.00</span><span>12.00</span><span>18.00</span><span>24.00</span></div>
      <figcaption className="note">Saatlere göre kriz sayısı</figcaption>
    </figure>
  );
}
