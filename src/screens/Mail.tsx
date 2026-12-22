import { useState } from 'react';
import type { AppState, Letter } from '../engine/types';
import { capsuleDates, encodeInvite, findPost, inviteFor, LETTER_MAX, letterState, type LetterState, type Post } from '../engine/letters';
import { date } from '../engine/format';
import { ms } from '../engine/time';
import { uid, update } from '../state/store';
import { addLetter, openLetter, removeLetter } from '../state/actions';
import { shareLink } from '../state/link';
import { Bird } from '../tree/Bird';
import { Sheet } from '../ui/kit';

export const fromPost = (p: Post, now: Date): Letter => ({ id: p.id, from: p.from, text: p.text, sealed: p.sealed, at: now.toISOString() });

const STATE: Record<LetterState, (l: Letter) => string> = {
  yeni: () => 'Yeni geldi',
  muhurlu: () => 'Zor bir an için mühürlü',
  yolda: (l) => `Yolda, ${date(l.openAt!)} günü gelecek`,
  okundu: (l) => date(l.openAt ?? l.at),
};

export function MailSheet({ st, now, onRead, onClose }: { st: AppState; now: Date; onRead: (id: string) => void; onClose: () => void }) {
  const [mode, setMode] = useState<'liste' | 'kendine' | 'yapistir'>('liste');
  const [msg, setMsg] = useState('');
  const list = [...st.letters].reverse();

  const invite = async () => {
    const name = st.profile!.name.trim();
    const r = await shareLink(`#yaz=${encodeInvite(inviteFor(st, now))}`, `Sigarayı bırakıyorum. Bana kısa bir mektup yazar mısın? Zor bir anda açacağım.${name ? ` ${name}` : ''}`);
    setMsg(r === 'kopyalandi' ? 'Davet kopyalandı. Sevdiğin birine gönder.' : r === 'olmadi' ? 'Bağlantı kopyalanamadı. Tarayıcının panoya erişmesine izin ver, sonra yeniden dene.' : '');
  };

  if (mode === 'kendine') return <SelfLetter st={st} now={now} onClose={onClose} onBack={() => setMode('liste')} />;
  if (mode === 'yapistir') return <PasteLetter now={now} onClose={onClose} onAdd={(l) => { update(addLetter(l)); if (l.sealed) { setMode('liste'); setMsg(`${l.from} için kuş ağacına kondu. Mektup zor bir anını bekliyor.`); } else onRead(l.id); }} />;

  return (
    <Sheet title="Kuş postası" onClose={onClose}>
      <p>Sevdiğin birine davet gönder. Ağacını görür, sana bir mektup yazar. Mektup bir kuşla ağacına konar.</p>
      <div className="stack">
        <button type="button" className="btn" onClick={invite}>Birinden mektup iste</button>
        <button type="button" className="btn ghost" onClick={() => setMode('yapistir')}>Gelen mektubu yapıştır</button>
        <button type="button" className="btn ghost" onClick={() => setMode('kendine')}>Gelecekteki kendine yaz</button>
      </div>
      {msg && <p className="note" role="status">{msg}</p>}
      {list.length > 0 && (
        <ul className="letters">
          {list.map((l) => {
            const s = letterState(l, now);
            return (
              <li key={l.id}>
                <button type="button" disabled={s === 'yolda'} onClick={() => onRead(l.id)}>
                  <Bird state={s} size={40} /><span><b>{l.self && s === 'yolda' ? 'Kendine mektubun' : l.from}</b><small>{STATE[s](l)}</small></span>
                </button>
                {s === 'yolda' && <button type="button" className="btn small ghost" onClick={() => update(removeLetter(l.id))} aria-label={`${date(l.openAt!)} mektubunu sil`}>Sil</button>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="note">Davette yalnız adın, ağacın, gün ve dal sayın bulunur. Mektup bağlantının içinde taşınır, Dal’ın sunucusunda durmaz. Bağlantıyı gören herkes okuyabilir.</p>
    </Sheet>
  );
}

function PasteLetter({ now, onAdd, onClose }: { now: Date; onAdd: (l: Letter) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState(false);
  return (
    <Sheet title="Mektubu yapıştır" onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); const p = findPost(text); if (p) onAdd(fromPost(p, now)); else setErr(true); }}>
        <label>Sana gelen bağlantı<textarea id="paste" rows={4} value={text} onChange={(e) => { setText(e.target.value); setErr(false); }} placeholder="https://…#mektup=…" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>
        {err && <p className="error" role="alert">Bunun içinde mektup bulunamadı. Bağlantının tamamını kopyaladığından emin ol.</p>}
        <button className="btn" disabled={!text.trim()}>Mektubu al</button>
      </form>
    </Sheet>
  );
}

function SelfLetter({ st, now, onClose, onBack }: { st: AppState; now: Date; onClose: () => void; onBack: () => void }) {
  const dates = capsuleDates(st, now);
  const [text, setText] = useState('');
  const [i, setI] = useState(0);
  const at = dates[i]?.at;
  if (!at) return null;
  return (
    <Sheet title="Gelecekteki kendine" onClose={onClose}>
      <form className="form" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        update(addLetter({ id: uid(), from: 'Eski sen', text: text.trim(), at: now.toISOString(), sealed: false, self: true, openAt: at.toISOString() }));
        onBack();
      }}>
        <label>Mektubun<textarea id="self-letter" rows={6} maxLength={LETTER_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="Bugün neden bıraktığını anlat. O gün ne okumak isterdin?" /></label>
        <fieldset className="choice">
          <legend>Ne zaman gelsin?</legend>
          <div className="chips">
            {dates.map((d, k) => <label key={d.label} className="chip" data-on={i === k || undefined}><input type="radio" name="kapsul" checked={i === k} onChange={() => setI(k)} />{d.label}</label>)}
          </div>
        </fieldset>
        <p className="note">Kuş {date(at)} günü ağacına konacak. O güne kadar okuyamazsın.</p>
        <button className="btn" disabled={!text.trim()}>Kuşa ver</button>
      </form>
    </Sheet>
  );
}

/** Tek mektup. Açılınca okundu sayılır. */
export function LetterSheet({ l, now, onClose }: { l: Letter; now: Date; onClose: () => void }) {
  const [open, setOpen] = useState(() => letterState(l, now) !== 'muhurlu');
  const show = () => { setOpen(true); update(openLetter(l.id, new Date())); };
  const close = () => { if (open) update(openLetter(l.id, new Date())); onClose(); };
  return (
    <Sheet title={open ? (l.self ? 'Geçmişten mektup' : `${l.from} yazdı`) : 'Mühürlü mektup'} onClose={close}>
      {open ? (
        <>
          <blockquote className="letter">{l.text}<cite>{l.self ? `${date(l.at)} günündeki sen` : l.from}</cite></blockquote>
          <div className="btns">
            <button type="button" className="btn" onClick={close}>Kapat</button>
            <button type="button" className="btn ghost" onClick={() => { onClose(); update(removeLetter(l.id)); }}>Mektubu sil</button>
          </div>
        </>
      ) : (
        <>
          <div className="sealed"><Bird state="muhurlu" size={110} /></div>
          <p>{l.from} bunu zor bir anın için yazdı. Krizdeyim ekranında karşına çıkacak. İstersen beklemeden de açabilirsin.</p>
          <div className="btns">
            <button type="button" className="btn" onClick={onClose}>Beklesin</button>
            <button type="button" className="btn ghost" onClick={show}>Şimdi aç</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export const sealedOne = (st: AppState, now: Date) => st.letters.filter((l) => letterState(l, now) === 'muhurlu').sort((a, b) => ms(a.at) - ms(b.at))[0];
