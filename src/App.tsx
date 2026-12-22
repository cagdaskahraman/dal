import { useEffect, useMemo, useState } from 'react';
import type { Trigger } from './engine/types';
import { newlyDone } from './engine/achievements';
import { useApp, useNow, update } from './state/store';
import { markSeen } from './state/actions';
import { Home } from './screens/Home';
import { Health } from './screens/Health';
import { Money } from './screens/Money';
import { Wall } from './screens/Wall';
import { Me } from './screens/Me';
import { Crisis } from './screens/Crisis';
import { SlipSheet } from './screens/Slip';
import { Celebrate } from './screens/Celebrate';
import { Onboarding } from './screens/Onboarding';
import { Icon } from './ui/kit';

const TABS = [['agac', 'Ağaç'], ['saglik', 'Sağlık'], ['para', 'Para'], ['pano', 'Pano']] as const;
type Tab = (typeof TABS)[number][0] | 'sen';
const tabOf = (h: string): Tab => (['agac', 'saglik', 'para', 'pano', 'sen'].includes(h.slice(1)) ? (h.slice(1) as Tab) : 'agac');

export function App() {
  const st = useApp();
  const [tab, setTab] = useState<Tab>(() => tabOf(location.hash));
  // Saniye yalnız sayacın göründüğü ekranlarda akar, diğerleri boşuna yeniden çizilmez
  const now = useNow(tab === 'agac' || tab === 'para' ? 1000 : 30_000, st);
  const [crisis, setCrisis] = useState(false);
  const [slip, setSlip] = useState<{ trigger?: Trigger } | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const f = () => { setTab(tabOf(location.hash)); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (st.theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = st.theme;
  }, [st.theme]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  // Karo kontrolü saniyede bir değil, dakikada bir ya da kayıt değişince
  const minute = Math.floor(now.getTime() / 60_000);
  const fresh = useMemo(() => (st.profile ? newlyDone(st, new Date()) : []), [st, minute]);

  const go = (t: string) => { location.hash = t; };
  if (!st.profile) return <Onboarding onDone={() => { history.replaceState(null, '', '#agac'); setTab('agac'); window.scrollTo(0, 0); }} />;

  return (
    <div className="app" data-tab={tab}>
      <nav className="tabs" aria-label="Ana menü">
        <span className="brand" aria-hidden="true">Dal</span>
        {TABS.slice(0, 2).map(([k, t]) => <TabLink key={k} k={k} t={t} on={tab === k} />)}
        <button type="button" className="sos" onClick={() => setCrisis(true)}><span>Krizdeyim</span></button>
        {TABS.slice(2).map(([k, t]) => <TabLink key={k} k={k} t={t} on={tab === k} />)}
        <a className="me-link" href="#sen" aria-current={tab === 'sen' ? 'page' : undefined}><Icon name="sen" /><span>Sen</span></a>
      </nav>
      <a className="me-top" href="#sen" aria-label="Sen: profil ve ayarlar" aria-current={tab === 'sen' ? 'page' : undefined}><Icon name="sen" /></a>
      <main>
        {tab === 'agac' && <Home st={st} now={now} go={go} onSlip={() => setSlip({})} />}
        {tab === 'saglik' && <Health st={st} now={now} />}
        {tab === 'para' && <Money st={st} now={now} />}
        {tab === 'pano' && <Wall st={st} now={now} onDraw={() => setCrisis(true)} />}
        {tab === 'sen' && <Me st={st} now={now} />}
      </main>
      <div className="toast" role="status">{toast && <p>{toast}</p>}</div>
      {crisis && <Crisis st={st} onClose={(won) => { setCrisis(false); if (won) setToast('Bir krizi daha atlattın. Ağacında bir meyve var.'); }} onSmoked={(trigger) => { setCrisis(false); setSlip({ trigger }); }} />}
      {slip && <SlipSheet st={st} trigger={slip.trigger} onClose={() => setSlip(null)} />}
      {!crisis && !slip && fresh.length > 0 && <Celebrate key={fresh[0].id} items={fresh} onClose={() => update(markSeen(fresh.map((a) => a.id)))} />}
    </div>
  );
}

function TabLink({ k, t, on }: { k: string; t: string; on: boolean }) {
  return <a href={`#${k}`} aria-current={on ? 'page' : undefined}><Icon name={k} /><span>{t}</span></a>;
}
