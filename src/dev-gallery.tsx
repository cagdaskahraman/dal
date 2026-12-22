import { TreeScene, type SceneBird } from './tree/TreeScene';
import type { Species } from './engine/persona';

const SP: Species[] = ['erik', 'nar', 'zeytin', 'servi', 'cinar', 'sogut', 'badem'];
const DAYS = [0.02, 0.3, 1, 3, 30, 400];

const SKIES = ['2026-12-23T07:10', '2026-12-23T23:00', '2027-04-20T12:00', '2027-07-10T20:10', '2027-10-15T15:00', '2027-02-20T02:00'];
const BIRDS: SceneBird[] = [{ id: '1', from: 'A', state: 'yeni' }, { id: '2', from: 'B', state: 'muhurlu' }, { id: '3', from: 'C', state: 'okundu' }];

/** Yalnız geliştirme: gökyüzü ve kuşlar. #gokyuzu */
export function Skies() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
      {(['servi', 'erik', 'cinar'] as Species[]).flatMap((s, k) => SKIES.map((d, i) => (
        <div key={s + d} style={{ height: 300, position: 'relative' }}>
          <TreeScene seed={42 + i} species={s} days={[3, 40, 400][k]} avoided={[60, 800, 8000][k]} fruits={k * 6} knots={0} tulips={4 + k * 4} clouds={[8, 4, 0][k]} cloudTotal={12} label={d} animate={false} room={0.64} at={new Date(d)} stars={[3, 40, 90][k]} birds={BIRDS} />
        </div>
      )))}
    </div>
  );
}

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
