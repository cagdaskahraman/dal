import type { Achievement } from '../engine/achievements';
import { AwardTile } from '../tiles/Tile';
import { Sheet } from '../ui/kit';

export function Celebrate({ items, onClose }: { items: Achievement[]; onClose: () => void }) {
  const one = items.length === 1;
  return (
    <Sheet title={one ? items[0].title : `${items.length} yeni karo`} onClose={onClose} className="party">
      <div className={one ? 'tile-big fire' : 'wall fire'}>{items.slice(0, 9).map((a) => <AwardTile key={a.id} {...a} />)}</div>
      <p>{one ? 'Fırından yeni çıktı. Panona asıldı.' : `${items.slice(0, 9).map((a) => a.title).join(', ')}. Hepsi panona asıldı.`}</p>
      <button type="button" className="btn" onClick={onClose}>Güzel</button>
    </Sheet>
  );
}
