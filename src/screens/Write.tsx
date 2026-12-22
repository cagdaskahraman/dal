import { useState } from 'react';
import { encodePost, LETTER_MAX, NAME_MAX, type Invite, type Post } from '../engine/letters';
import { num } from '../engine/format';
import { HEALTH, smokeTotal } from '../engine/health';
import { TreeScene } from '../tree/TreeScene';
import { Bird } from '../tree/Bird';
import { baseUrl, copyText, shareLink } from '../state/link';
import { uid } from '../state/store';
import { Choice } from '../ui/kit';

const STARTERS = [
  ['Gurur', 'Bunu yapabildiğin için seninle gurur duyuyorum.'],
  ['Yanındayım', 'Canın çekerse beni ara. Saat kaç olursa olsun açarım, sigaradan konuşmak zorunda değiliz.'],
  ['Bir anı', 'Hatırlıyor musun, '],
] as const;

/** Davet bağlantısını açan kişinin gördüğü sayfa. Kayıt tutmaz. */
export function Write({ invite: v }: { invite: Invite }) {
  const who = v.name || 'Arkadaşın';
  const [from, setFrom] = useState('');
  const [text, setText] = useState('');
  const [when, setWhen] = useState<'zor' | 'hemen'>('zor');
  const [id] = useState(uid);
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState('');
  const hours = v.days * 24;
  const tulips = HEALTH.filter((h) => h.hours <= hours).length;
  const post: Post = { id, from: from.trim(), text: text.trim(), sealed: when === 'zor' };
  const hash = `#mektup=${encodePost(post)}`;
  const send = async () => {
    const r = await shareLink(hash, `${v.name ? `${v.name}, kuş` : 'Kuş'} sana bir mektup getirdi:`);
    if (r === 'vazgecti') return;
    setSent(true);
    setMsg(r === 'kopyalandi' ? `Bağlantı kopyalandı. Şimdi ${v.name ? `${v.name} ile` : 'arkadaşınla'} sohbetine yapıştır.` : r === 'olmadi' ? 'Bağlantı kopyalanamadı. Aşağıdaki kutudan elle kopyala.' : '');
  };

  return (
    <div className="ob write">
      <div className="ob-scene">
        <TreeScene seed={v.seed} species={v.species} days={v.days} avoided={v.avoided} fruits={0} knots={0} tulips={tulips} clouds={smokeTotal(hours)} cloudTotal={smokeTotal(0)} at={new Date()} room={0.56}
          label={`${who} için ağaç: ${num(v.avoided)} içilmemiş dal`} birds={sent ? [{ id, from: from || 'Sen', state: post.sealed ? 'muhurlu' : 'yeni' }] : []} />
        <div className="ob-brand">
          <h1>{who} sigarayı bırakıyor</h1>
          <p>{v.avoided > 0 ? `${v.days >= 1 ? `${num(v.days)} gün önce başladı. ` : ''}İçmediği ${num(v.avoided)} dal bu ağaçta büyüyor.` : 'Bu ağaç, içmediği her dalla büyüyecek.'}</p>
        </div>
      </div>
      <div className="ob-panel">
        {sent ? (
          <div className="ob-body">
            <h2>Kuş yola çıkmaya hazır</h2>
            <p>{msg || 'Bağlantı ona ulaşınca mektubun ağacına konacak.'}</p>
            <label className="field">Mektubun bağlantısı<textarea id="link" readOnly rows={3} value={baseUrl() + hash} onFocus={(e) => e.target.select()} /></label>
            <div className="btns">
              <button type="button" className="btn ghost" onClick={async () => setMsg((await copyText(baseUrl() + hash)) ? 'Bağlantı kopyalandı.' : 'Kopyalanamadı. Kutudaki yazıyı seçip kopyala.')}>Bağlantıyı kopyala</button>
              <button type="button" className="btn ghost" onClick={() => setSent(false)}>Mektubu düzelt</button>
            </div>
          </div>
        ) : (
          <form className="ob-body" onSubmit={(e) => { e.preventDefault(); if (post.from && post.text) void send(); }}>
            <h2>Ona bir mektup yaz</h2>
            <p>Öğüt vermene gerek yok. Yanında olduğunu bilmesi yeter.</p>
            <label className="field">Mektubun<textarea id="letter-text" rows={5} maxLength={LETTER_MAX} value={text} onChange={(e) => setText(e.target.value)} /></label>
            {!text && <div className="chips" role="group" aria-label="Başlangıç önerileri">{STARTERS.map(([k, t]) => <button key={k} type="button" className="chip" onClick={() => { setText(t); document.getElementById('letter-text')?.focus(); }}>{k}</button>)}</div>}
            <label className="field">Adın<input id="letter-from" value={from} maxLength={NAME_MAX} autoComplete="given-name" onChange={(e) => setFrom(e.target.value)} /></label>
            <Choice label="Ne zaman açılsın?" value={when} onChange={setWhen} options={[['zor', 'Zor bir anında'], ['hemen', 'Hemen']]} />
            <button className="btn" disabled={!post.from || !post.text}><Bird state="muhurlu" size={30} /> Kuşa ver</button>
            <p className="note">Mektup yalnız sana verilecek bağlantının içinde durur. Dal’ı kullanman ya da üye olman gerekmez.</p>
          </form>
        )}
      </div>
    </div>
  );
}

/** Mektup bağlantısı, Dal'da kaydı olmayan bir tarayıcıda açıldı. iPhone'da ana ekrandaki uygulama ile Safari ayrı kayıt tutar. */
export function Arrived({ post, onStart }: { post: Post; onStart: () => void }) {
  const [msg, setMsg] = useState('');
  return (
    <div className="ob arrived">
      <div className="ob-scene"><div className="sealed"><Bird state="muhurlu" size={150} /></div></div>
      <div className="ob-panel">
        <div className="ob-body">
          <h2>{post.from} sana mektup gönderdi</h2>
          <p>Bu tarayıcıda bir ağacın yok. Dal’ı ana ekranından açıyorsan mektubu oraya taşı:</p>
          <ol className="steps"><li>Mektubu kopyala.</li><li>Ana ekrandan Dal’ı aç, ağacın altındaki Kuş postası’na gir.</li><li>“Gelen mektubu yapıştır” de.</li></ol>
          <div className="stack">
            <button type="button" className="btn" onClick={async () => setMsg((await copyText(location.href)) ? 'Mektup kopyalandı. Şimdi Dal’ı ana ekrandan aç.' : 'Kopyalanamadı. Adres çubuğundaki bağlantıyı elle kopyala.')}>Mektubu kopyala</button>
            <button type="button" className="btn ghost" onClick={onStart}>Dal’a burada başla</button>
          </div>
          {msg && <p className="note" role="status">{msg}</p>}
        </div>
      </div>
    </div>
  );
}
