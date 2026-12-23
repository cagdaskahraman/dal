import type { AppState } from '../engine/types';
import { update } from '../state/store';

/** Yeni bir duyuru eklenince artır. Kuruluma yeni başlayanlar görmez. */
export const NEWS = 2;

const ITEMS: [string, string][] = [
  ['Ağacına dokun', 'Dalını çek, bırak, esnesin. Çiçeğe, meyveye ya da yıldıza dokun, hangi günden kaldığını söylesin. Laleler çalınır.'],
  ['Gölge oyunu', 'İstek artık Karagöz perdesinde bir kukla: Nikotin Efendi. Doğru sözle küçülür, kararsız sözle büyür.'],
  ['Ebru teknesi', 'Boya damlat, bizle çiz, tarakla tara. Yaptığını panona as ya da duvar kâğıdı yap.'],
];

export function News({ st }: { st: AppState }) {
  if (st.news >= NEWS) return null;
  return (
    <section className="block news">
      <h2>Artık her şeye dokunabilirsin</h2>
      <dl className="facts">{ITEMS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <button type="button" className="btn" onClick={() => update((s) => ({ ...s, news: NEWS }))}>Gördüm</button>
    </section>
  );
}
