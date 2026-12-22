import { useState } from 'react';
import type { AppState, Trigger } from '../engine/types';
import { computeStats } from '../engine/stats';
import { TRIGGERS } from '../engine/labels';
import { num } from '../engine/format';
import { uid, update } from '../state/store';
import { addSlip, restart } from '../state/actions';
import { Choice, Sheet, Stepper } from '../ui/kit';
import { Sources } from './Home';

export function SlipSheet({ st, trigger: initial, onClose }: { st: AppState; trigger?: Trigger; onClose: () => void }) {
  const p = st.profile!;
  const s = computeStats(st, new Date());
  const [count, setCount] = useState(1);
  const [trigger, setTrigger] = useState<Trigger | ''>(initial ?? '');
  const [sure, setSure] = useState(false);
  const many = count >= p.cpd || st.slips.length >= 5;
  return (
    <Sheet title="Olan oldu, ağaç ayakta" onClose={onClose}>
      <p>İçmediğin {num(s.avoided)} dal hâlâ senin. Bir kaçamak gövdede budak olur, ağacı devirmez.</p>
      <Stepper label="Kaç dal içtin?" value={count} onChange={setCount} min={1} max={60} unit="dal" />
      <Choice label="Ne oldu?" value={trigger} onChange={setTrigger} options={[...p.triggers.map((t) => [t, TRIGGERS[t].label] as [Trigger, string]), ['', 'Başka bir şey']]} />
      {trigger && <p className="note"><b>Bir dahaki sefere:</b> {TRIGGERS[trigger].plan}</p>}
      <div className="stack">
        <button type="button" className="btn" onClick={() => { update(addSlip(uid(), count, new Date(), trigger || undefined)); onClose(); }}>Kaydet ve devam et</button>
        {!sure ? (
          <button type="button" className="btn ghost" onClick={() => setSure(true)}>Baştan başlamak istiyorum</button>
        ) : (
          <div className="confirm">
            <p>Sayaç, ağaç ve birikim şu andan yeniden başlar. Çizdiğin çiniler, atlattığın krizler ve puanın kalır. Bu deneme geçmişine yazılır.</p>
            <button type="button" className="btn danger" onClick={() => { const n = new Date(); update(restart(n, n)); onClose(); }}>Şimdi yeniden başlat</button>
          </div>
        )}
      </div>
      {many && <p className="note">Zorlanıyorsan yalnız devam etme. ALO 171 ücretsiz, 7 gün 24 saat açık. İlaç ve nikotin desteğini sorabilirsin.</p>}
      <p className="note">Birçok kişi kalıcı olarak bırakmadan önce defalarca deniyor.</p>
      <Sources ids={['chaiton']} />
    </Sheet>
  );
}
