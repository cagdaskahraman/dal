import type { AppState } from './types';
import { computeStats, type Stats } from './stats';
import { num } from './format';
import { partOfDay, phaseOf, dayKey } from './time';
import { persona, type Pattern } from './persona';
import { MOTIVES, TRIGGERS } from './labels';
import { hash } from './rng';
import { smokeClouds } from './health';
import { specialDay } from './sky';

const HELLO = { sabah: 'Günaydın', ogle: 'Merhaba', aksam: 'İyi akşamlar', gece: 'İyi geceler' };

export function greeting(st: AppState, now: Date): string {
  const n = st.profile!.name.trim();
  return n ? `${HELLO[partOfDay(now)]} ${n}` : HELLO[partOfDay(now)];
}

const MORNING: Record<Pattern, string> = {
  sabahci: 'En zor yarım saatin bu. Önce su, sonra duş, sonra kahvaltı.',
  gergin: 'Güne on yavaş nefesle başla, gerginlik seni beklemesin.',
  mola: 'Bugünkü ilk molada ne yapacağını şimdiden seç.',
  keyif: 'Çayın yerinde duruyor. Eksik olan yalnız dumanı.',
  dalgin: 'Yola çıkmadan cebine sakız koy, elin boş kalmasın.',
};

/** Paylaşılan görseldeki cümle. Kaçamak varsa "dumansız" demez: başkasına gösterilen söz doğru olmalı. */
export function shareLine(s: Pick<Stats, 'avoided' | 'slipped'>): string {
  if (s.avoided < 1) return s.slipped ? 'Yeniden başladım.' : 'Dumansız ilk saatlerim.';
  return s.slipped ? `Bıraktığımdan beri ${num(s.avoided)} dal içmedim.` : `Dumansız. ${num(s.avoided)} dal içmedim.`;
}

/** Ana ekrandaki tek cümle: evreye, saate ve kişiliğe göre değişir. */
export function dailyLine(st: AppState, now: Date): string {
  const p = st.profile!;
  const s = computeStats(st, now);
  const who = persona(p);
  const phase = phaseOf(s.days, s.prep);
  const part = partOfDay(now);
  const motive = MOTIVES[p.motives[0] ?? 'saglik'].line;
  const t = p.triggers[hash(dayKey(now)) % Math.max(1, p.triggers.length)];
  const clouds = smokeClouds(st, now).left;
  if (phase === 'hazirlik') return 'Fidanın hazır. O güne kadar evi ve kendini hazırla.';
  if (s.sinceLast < 1 && s.slipped > 0) return 'O sigara geride kaldı. Ağacın yerinde duruyor, sen de.';
  const special = specialDay(now);
  if (special) return special;
  if (part === 'sabah' && s.days < 60) return MORNING[who.pattern];
  if (part === 'gece') return 'Bir gün daha dumansız bitti. Uyku da iyileşmenin parçası.';
  switch (phase) {
    case 'ilk72': return 'En dik yerdesin. Bugünün işi yalnız bugünü geçirmek.';
    case 'ilkhafta': return 'Zirveyi aştın. İstekler hâlâ gelir ama artık iniştesin.';
    case 'ilkay': return t ? `Sigara bugün ${TRIGGERS[t].at} aklına gelebilir. Planın hazır.` : 'Her gün biraz daha seyrekleşiyor.';
    case 'ucay': return `Sebebin değişmedi: ${motive}.`;
    case 'ilkyil': return clouds > 0 ? `Gökyüzünde ${clouds} duman kaldı.` : 'Gökyüzün açık.';
    default: return 'Artık içmeyen birisin. Ağacın bunun kanıtı.';
  }
}
