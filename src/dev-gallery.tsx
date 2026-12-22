import { TreeScene } from './tree/TreeScene';
import type { Species } from './engine/persona';

const SP: Species[] = ['erik', 'nar', 'zeytin', 'servi', 'cinar', 'sogut', 'badem'];
const DAYS = [0.02, 0.3, 1, 3, 30, 400];

/** Yalnız geliştirme: ağaç türleri ve büyüme evreleri yan yana. #galeri */
export function Gallery() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
      {SP.flatMap((s) => DAYS.map((d) => (
        <div key={s + d} style={{ height: 260, position: 'relative' }}>
          <TreeScene seed={42} species={s} days={d} avoided={Math.floor(d * 20)} fruits={Math.min(20, Math.floor(d / 6))} knots={d > 20 ? 1 : 0}
            tulips={Math.min(13, Math.floor(Math.log1p(d) * 2.3))} clouds={Math.max(0, 12 - Math.floor(Math.log1p(d) * 2.1))} cloudTotal={12} label={`${s} ${d}`} animate={false} />
        </div>
      )))}
    </div>
  );
}
