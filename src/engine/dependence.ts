import type { FirstCig, Profile } from './types';

export type Level = 'dusuk' | 'orta' | 'yuksek';
const FIRST: Record<FirstCig, number> = { lt5: 3, '6-30': 2, '31-60': 1, gt60: 0 };

/** Heaviness of Smoking Index, 0-6. Sınırlar: 0-2 düşük, 3-4 orta, 5-6 yüksek. */
export function dependence(p: Profile): { score: number; level: Level; label: string; text: string } {
  const c = p.cpd <= 10 ? 0 : p.cpd <= 20 ? 1 : p.cpd <= 30 ? 2 : 3;
  const score = c + FIRST[p.firstCig];
  const level: Level = score <= 2 ? 'dusuk' : score <= 4 ? 'orta' : 'yuksek';
  return {
    score,
    level,
    label: level === 'dusuk' ? 'Düşük bağımlılık' : level === 'orta' ? 'Orta bağımlılık' : 'Yüksek bağımlılık',
    text:
      level === 'dusuk'
        ? 'Bedenin nikotine çok bağlı değil. Asıl iş alışkanlıkları değiştirmek.'
        : level === 'orta'
          ? 'Bedenin nikotini arayacak ama bu başa çıkılabilir bir düzey. İlk üç güne hazırlıklı gir.'
          : 'Bedenin nikotine güçlü biçimde alışmış. İrade tek başına yetmeyebilir: ALO 171’i ara, ilaç ve nikotin desteğini sor.',
  };
}
