import type { AppState } from '../engine/types';
import { update } from '../state/store';

/** Yeni bir duyuru eklenince artır. Kuruluma yeni başlayanlar görmez. */
export const NEWS = 1;

const ITEMS: [string, string][] = [
  ['Gökyüzün canlandı', 'Güneş, ay ve mevsim gerçek zamanı izliyor. Hiç içmeden biten her gün, gece bir yıldız olur.'],
  ['Zamanı ileri sar', 'Yukarıdaki kaydırıcıyla ağacının on yıl sonrasına git.'],
  ['Kuş postası', 'Sevdiklerin sana mektup yazsın, kuşlar ağacına konsun.'],
  ['Kriz hava durumu', 'Bugün isteğin ne zaman sertleşebileceğini önceden gör.'],
  ['Üfle ve Karo diz', 'Kriz ekranında iki yeni araç: dumanı nefesinle dağıt, karoları yerleştir.'],
  ['Ağacının ezgisi', 'Ağacın altındaki notaya dokun. Her ağacın kendi makamı var.'],
];

export function News({ st }: { st: AppState }) {
  if (st.news >= NEWS) return null;
  return (
    <section className="block news">
      <h2>Ağacın artık yaşıyor</h2>
      <dl className="facts">{ITEMS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <button type="button" className="btn" onClick={() => update((s) => ({ ...s, news: NEWS }))}>Gördüm</button>
    </section>
  );
}
