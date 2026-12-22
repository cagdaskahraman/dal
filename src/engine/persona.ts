import type { Motive, Profile, Trigger } from './types';
import { dependence } from './dependence';
import { ageAt } from './stats';
import { MOTIVES, TRIGGERS } from './labels';

export type Pattern = 'sabahci' | 'gergin' | 'mola' | 'keyif' | 'dalgin';
export type Roots = 'taze' | 'yerlesik' | 'koklu';
export type Species = 'servi' | 'nar' | 'zeytin' | 'cinar' | 'erik' | 'sogut' | 'badem';

export interface Persona {
  pattern: Pattern;
  roots: Roots;
  title: string;
  summary: string;
  strength: string;
  watch: string;
  species: Species;
  speciesName: string;
  speciesWhy: string;
}

const WEIGHT: Record<Trigger, [Pattern, number]> = {
  sabah: ['sabahci', 2], stres: ['gergin', 2.2], alkol: ['mola', 1.4], mola: ['mola', 2],
  kahve: ['keyif', 1.6], yemek: ['keyif', 1.4], araba: ['dalgin', 1.3], sikinti: ['dalgin', 1.7], telefon: ['dalgin', 1.4],
};

const PATTERN: Record<Pattern, { noun: string; summary: string; strength: string; watch: string }> = {
  sabahci: {
    noun: 'sabah tiryakisi',
    summary: 'Günün sigarayla başlıyor. Bedenin gece boyunca nikotinsiz kalıyor ve ilk iş onu istiyor.',
    strength: 'En zor anın her gün aynı saatte geliyor. Yerini bildiğin bir şeye hazırlanabilirsin.',
    watch: 'Uyandıktan sonraki ilk yarım saat. Sabah düzenini baştan kur.',
  },
  gergin: {
    noun: 'fırtına içicisi',
    summary: 'Sigara senin için bir fren. Gerildiğinde uzanıyorsun, bir anlığına duruyorsun.',
    strength: 'Aradığın şey sigara değil, o duraklama. Onu nefesle de yapabilirsin.',
    watch: 'Tartışmalar, son teslim saatleri, kötü haberler. İçindeki rahatlamanın bir kısmı sadece yoksunluğun dinmesi.',
  },
  mola: {
    noun: 'mola insanı',
    summary: 'Sigara senin için insanlarla geçen zaman. Kapının önü, balkon, masa.',
    strength: 'Çevren geniş. Bıraktığını söylediğin her kişi sana göz kulak olur.',
    watch: 'Birinin uzattığı dal. Cevabını şimdiden hazırla: “Bıraktım, sağ ol.”',
  },
  keyif: {
    noun: 'keyif içicisi',
    summary: 'Sigaran hep bir şeyin yanında: çayın, kahvenin, yemeğin. Tek başına değil, eşlikçi.',
    strength: 'Keyif aldığın şeyler duruyor. Yalnızca yanındaki eksiliyor.',
    watch: 'Yemekten sonraki on dakika ve günün ilk kahvesi.',
  },
  dalgin: {
    noun: 'dalgın içici',
    summary: 'Çoğu sigaranı fark etmeden yakıyorsun: yolda, telefonda, boş kalınca.',
    strength: 'İçtiğin birçok dalı aslında istemiyorsun. Eline baktığın an durmak kolaylaşır.',
    watch: 'Boş kalan eller. Arabaya ve masana elini oyalayacak bir şey koy.',
  },
};

const ROOTS: Record<Roots, string> = { taze: 'Taze', yerlesik: 'Yerleşik', koklu: 'Köklü' };

const SPECIES: Record<Motive, { s: Species; name: string; why: string }> = {
  saglik: { s: 'servi', name: 'Servi', why: 'Çinilerde uzun ömrü servi anlatır.' },
  para: { s: 'nar', name: 'Nar', why: 'Nar, Anadolu’da bereketin simgesidir.' },
  aile: { s: 'zeytin', name: 'Zeytin', why: 'Zeytini diken, gölgesini torununa bırakır.' },
  nefes: { s: 'cinar', name: 'Çınar', why: 'Geniş tacıyla çınar, derin bir nefes gibi açılır.' },
  gorunum: { s: 'erik', name: 'Erik', why: 'Erik dalı önce çiçeğiyle, sonra kokusuyla belli eder kendini.' },
  ozgurluk: { s: 'sogut', name: 'Söğüt', why: 'Söğüdün dalı rüzgârla gider, kimseye bağlı durmaz.' },
  bebek: { s: 'badem', name: 'Badem', why: 'Baharı ilk karşılayan badem çiçeğidir.' },
};

export function speciesFor(motives: Motive[]) {
  return SPECIES[motives[0] ?? 'saglik'];
}

export function persona(p: Profile): Persona {
  const score: Record<Pattern, number> = { sabahci: 0, gergin: 0, mola: 0, keyif: 0, dalgin: 0 };
  for (const t of p.triggers) score[WEIGHT[t][0]] += WEIGHT[t][1];
  if (p.firstCig === 'lt5') score.sabahci += 1.5;
  else if (p.firstCig === '6-30') score.sabahci += 0.5;
  if (p.conditions.includes('ruh')) score.gergin += 1;
  if (p.cpd <= 5) score.sabahci = 0;
  const order: Pattern[] = ['gergin', 'mola', 'keyif', 'sabahci', 'dalgin'];
  const pattern = p.triggers.length
    ? order.reduce((best, k) => (score[k] > score[best] ? k : best), order[0])
    : p.firstCig === 'lt5' ? 'sabahci' : 'dalgin';
  const age = ageAt(p, p.quitAt);
  const roots: Roots = p.smokedYears >= 20 ? 'koklu' : p.smokedYears <= 6 || (age < 28 && p.smokedYears <= 9) ? 'taze' : 'yerlesik';
  const d = dependence(p);
  const x = PATTERN[pattern];
  const depth =
    roots === 'koklu'
      ? `${p.smokedYears} yıllık bir alışkanlık bu. Uzun yıllar içenler de bırakmaktan fayda görüyor.`
      : roots === 'taze'
        ? 'Alışkanlığın daha yeni. Ne kadar erken bırakırsan kazancın o kadar büyük.'
        : 'Alışkanlığın günlük hayatına yerleşmiş. Günün içindeki yerlerini tek tek değiştireceksin.';
  const sp = speciesFor(p.motives);
  return {
    pattern, roots,
    title: `${ROOTS[roots]} ${x.noun}`,
    summary: `${x.summary} ${depth}`,
    strength: x.strength,
    watch: d.level === 'yuksek' && pattern !== 'sabahci' ? `${x.watch} Nikotin ihtiyacın yüksek, ilk üç günü boş geçirme.` : x.watch,
    species: sp.s, speciesName: sp.name, speciesWhy: sp.why,
  };
}

export function motiveLine(p: Profile): string {
  return MOTIVES[p.motives[0] ?? 'saglik'].line;
}

export function triggerPlans(p: Profile) {
  return p.triggers.map((t) => ({ id: t, ...TRIGGERS[t] }));
}
