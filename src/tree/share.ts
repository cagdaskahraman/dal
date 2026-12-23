import { drawTree, INK } from './draw';
import { drawSky } from './sky';
import { skyFor } from '../engine/sky';
import { foliage, generate, growthOf } from './generate';
import type { SceneProps } from './TreeScene';
import { download } from '../state/ics';

/** Ağacı 1080x1350 görsele çizer. İsim ya da para gibi kişisel bilgi koymaz. */
export async function shareTree(p: SceneProps, title: string, sub: string): Promise<string> {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  await document.fonts.ready;
  const at = p.at ?? new Date();
  const sky = skyFor(at);
  drawSky(c, W, H, sky, { seed: p.seed, stars: p.stars ?? 0, hour: at.getHours() + at.getMinutes() / 60 });
  const shape = generate(p.seed, p.species);
  const growth = growthOf(p.days);
  c.save();
  c.translate(0, 250);
  drawTree(c, W, H - 250, { seed: p.seed, species: p.species, growth, count: foliage(shape, growth, p.avoided).count, fruits: p.fruits, knots: p.knots, tulips: p.tulips, season: sky.season, reveal: 1 }, shape);
  c.restore();
  c.fillStyle = INK.white;
  c.font = '700 104px "Kufam Variable", sans-serif';
  c.fillText(title, 72, 170);
  c.font = '500 46px "Alegreya Sans", sans-serif';
  c.fillText(sub, 74, 240);
  return shareImage(new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')), 'agacim.png', 'Ağacının görseli indirildi.');
}

/** Telefonda paylaşım menüsünü açar, olmazsa indirir. Kullanıcıya söylenecek cümleyi döner. */
export async function shareImage(img: Promise<Blob | null>, name: string, saved: string): Promise<string> {
  const blob = await img;
  if (!blob) return 'Görsel hazırlanamadı. Ekran görüntüsü alabilirsin.';
  const file = new File([blob], name, { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return '';
  }
  download(name, blob);
  return saved;
}
