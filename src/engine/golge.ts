import type { AppState, Motive, Trigger } from './types';
import { computeStats, goalProgress } from './stats';
import { date, money, num } from './format';
import { rng } from './rng';

/**
 * Gölge oyunu: istek, Karagöz perdesinde Nikotin Efendi olur.
 * Güçlü söz onu küçültür, kararsız söz büyütür. Kaybetmek yok: zayıf cevap çıkar, tur yeniden sorulur.
 */
export type Stance = 'icmem' | 'is' | 'sebep' | 'icemem' | 'belki';
export interface Reply { text: string; stance: Stance }
export interface Round { bait: string; replies: Reply[] }

export const strong = (s: Stance) => s === 'icmem' || s === 'is' || s === 'sebep';
export const OPENING = 'Yâr bana bir ateş, aman bana bir ateş!';
export const FAREWELL = 'Yıktın perdeyi, eyledin viran! Varayım gideyim, bulamadım derman.';

type Lines = { bait: string; icmem: string; other: [Stance, string]; weak: [Stance, string] };

const BY_TRIGGER: Record<Trigger, Lines> = {
  kahve: { bait: 'Çay demlenmiş, ben de geldim. Bensiz çay içilir mi?', icmem: 'Çayımı içerim, seni içmem.', other: ['is', 'Bardağı öbür elime aldım. Sana yer kalmadı.'], weak: ['icemem', 'Keşke içebilsem ama içemem.'] },
  yemek: { bait: 'Sofradan kalktın, tatlın benim!', icmem: 'Ben yemekten sonra sigara içmem.', other: ['is', 'Dişimi fırçalamaya gidiyorum. Naneyle aran nasıl?'], weak: ['icemem', 'Canım çekti ama yasak, içemem.'] },
  stres: { bait: 'Gerildin bak. Omzuna bir el atayım mı?', icmem: 'Gerilince nefes alırım, sigara içmem.', other: ['sebep', 'Gerginliğin yarısı sensin. Sen gidince hafifliyorum.'], weak: ['belki', 'Çok bunaldım, belki bu seferlik…'] },
  alkol: { bait: 'Masada herkes yakmış, bir sen mi eksiksin?', icmem: 'Masada otururum, sigara içmem.', other: ['is', 'Bıraktığımı masaya baştan söyledim. Hepsi şahit.'], weak: ['belki', 'İçmezsem ayıp olur mu acaba?'] },
  araba: { bait: 'Trafik uzun. Yol arkadaşın hazır!', icmem: 'Benim arabamda sigara içilmez.', other: ['is', 'Şarkı açık, sakız ağzımda. Koltuk dolu.'], weak: ['icemem', 'Şu an içemem, araba kokar.'] },
  mola: { bait: 'Arkadaşlar aşağıda. Bekletme onları!', icmem: 'Molaya çıkarım, sigaraya çıkmam.', other: ['is', 'Bir tur yürüyüp yanlarına döneceğim.'], weak: ['icemem', 'Siz için, ben içemiyorum artık.'] },
  sabah: { bait: 'Günaydın efendim! Yüzünü yıkamadan geldim.', icmem: 'Ben güne sigarayla başlamam.', other: ['is', 'Önce su, sonra duş, sonra kahvaltı. Listede yoksun.'], weak: ['belki', 'Bir tane içsem uyanırım aslında.'] },
  sikinti: { bait: 'Canın mı sıkıldı? Beş dakikanı öldüreyim.', icmem: 'Sıkılınca elime iş alırım, sigara almam.', other: ['is', 'Elim dolu. Görmüyor musun, kukla oynatıyorum.'], weak: ['belki', 'Yapacak başka bir şey de yok ki…'] },
  telefon: { bait: 'Telefon çaldı. Balkona buyurun!', icmem: 'Telefonda konuşurum, balkona çıkmam.', other: ['is', 'Konuşurken yürüyorum. Yetişebilirsen gel.'], weak: ['icemem', 'Elim gidiyor ama içemem.'] },
};

const WHY: Record<Motive, string> = {
  aile: 'Sevdiklerim için. Yanlarında daha uzun kalacağım.',
  saglik: 'Bedenim için. Ona ben bakacağım.',
  para: 'Param için. Yakacak kadar çok değil.',
  nefes: 'Merdiveni soluksuz kalmadan çıkmak için.',
  gorunum: 'Aynada ve havada farkı görmek için.',
  ozgurluk: 'Bir pakete bağlı yaşamamak için.',
  bebek: 'Bebeğime dumansız bir ev kurmak için.',
};

/** Kişiye göre dört perde: tetikleyici, bugünkü durum, sebep ve "tek dal". */
export function play(st: AppState, now: Date, trigger: Trigger | undefined, seed: number): Round[] {
  const p = st.profile!;
  const s = computeStats(st, now);
  const r = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const round = (l: Lines): Round => {
    const replies: Reply[] = [{ text: l.icmem, stance: 'icmem' }, { text: l.other[1], stance: l.other[0] }, { text: l.weak[1], stance: l.weak[0] }];
    for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [replies[i], replies[j]] = [replies[j], replies[i]]; }
    return { bait: l.bait, replies };
  };

  const first = BY_TRIGGER[trigger ?? (p.triggers.length ? pick(p.triggers) : 'sikinti')];

  const days = Math.floor(s.days);
  const goal = goalProgress(st, now).items[0]?.goal.name;
  const state: Lines[] = [];
  if (s.prep) state.push({ bait: 'Daha bırakmadın ki. Nedir bu acele?', icmem: `${date(p.quitAt, false)} günü bırakıyorum. Ondan sonra içmem.`, other: ['is', 'Prova yapıyorum. Sen de dekorsun.'], weak: ['belki', 'Haklısın, belki sonraya bırakırım.'] });
  else {
    if (s.slipped) state.push({ bait: 'Geçenlerde içtin ya. Bozuldu işte, devam edelim!', icmem: 'O bir budaktı. Ben sigara içmem.', other: ['sebep', 'Sayaç durmadı, ağacım büyüyor.'], weak: ['belki', 'Evet, zaten bozdum…'] });
    if (days >= 2) state.push({ bait: `${num(days)} gündür kapındayım. Hiç mi özlemedin?`, icmem: `${num(days)} gündür içmiyorum, bugün de içmem.`, other: ['sebep', `${num(s.avoided)} dal çiçek açtı. Onları özlerdim.`], weak: ['icemem', 'Özledim ama içemem işte.'] });
    if (s.saved >= 1) state.push({ bait: `${money(s.saved, p.currency, 0)} biriktirmişsin. Gel, birlikte yakalım!`, icmem: 'Ben para yakmam.', other: ['sebep', goal ? `O paranın adı belli: ${goal}.` : 'O para cebimde daha güzel duruyor.'], weak: ['belki', 'Bir paketten ne eksilir ki?'] });
    if (!state.length) state.push({ bait: 'Daha ilk günler. Yarın başlasan olmaz mı?', icmem: 'Bugün başladım, bugün içmem.', other: ['is', 'Bugünü bitiriyorum. Yarına yarın bakarız.'], weak: ['belki', 'Belki yarın daha kolay olur.'] });
  }

  const why: Lines = {
    bait: 'Nedir bu inat, ne uğruna?', icmem: 'İnat değil. Ben sigara içmem.',
    other: ['sebep', WHY[p.motives[0]] ?? 'Kendim için.'],
    weak: ['icemem', 'Doktor yasakladı, içemem.'],
  };
  const one: Lines = {
    bait: 'Yahu bir tanecikten ne çıkar?', icmem: 'Ben bir tane de içmem.',
    other: ['sebep', p.cpd > 1 ? `O bir tane her gün ${num(p.cpd)} oluyordu.` : 'O bir tane her gün geri geliyordu.'],
    weak: ['belki', 'Bir taneden bir şey olmaz mı gerçekten?'],
  };
  return [first, pick(state), why, one].map(round);
}

const HIT: Record<'icmem' | 'is' | 'sebep', string[]> = {
  icmem: ['“İçmem” mi? Eyvah, fesim kaydı!', 'O kelimeyi söyleme, küçülüyorum!', 'Bu nasıl söz? Kapı gibi!', 'Kısa söyledi, belimi kırdı!'],
  is: ['Elin dolu, bana yer yok!', 'Meşgul insana yanaşılmaz ki!', 'Böyle iş mi olur? Beni oyaladın!', 'Dur gitme, daha söyleyecektim!'],
  sebep: ['Buna verecek cevabım yok.', 'Hazırlıklı gelmişsin, ayıp ettin!', 'Sebebin var demek. Boyum kısaldı!', 'Of, o da doğru…'],
};
const FED: Record<'icemem' | 'belki', string> = {
  icemem: '“İçemem” dedin! Canın istiyor, biri tutuyor demek. Büyüyorum!',
  belki: 'Tereddüt! En sevdiğim yemek!',
};
export const TIP: Record<'icemem' | 'belki', string> = {
  icemem: '“İçemem” yerine “içmem” de. Karar senin olunca küçülüyor.',
  belki: 'Kapıyı aralık bırakma. Kısa ve kesin söyle.',
};

export interface Outcome { line: string; tip?: string; won: boolean }
export function answer(stance: Stance, round: number): Outcome {
  if (stance === 'icemem' || stance === 'belki') return { line: FED[stance], tip: TIP[stance], won: false };
  return { line: HIT[stance][round % 4], won: true };
}

/** Nikotin Efendi'nin boyu, 1: tam boy. Her güçlü söz bir kademe indirir, kararsız söz biraz şişirir. */
export const stature = (won: number, fed: number, total: number) => Math.min(1.15, Math.max(0.2, 1 - (won / total) * 0.78 + (fed > 0 ? 0.12 : 0)));
