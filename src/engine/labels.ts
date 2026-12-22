import type { Condition, FirstCig, Motive, Trigger } from './types';

export const MOTIVES: Record<Motive, { label: string; line: string }> = {
  aile: { label: 'Ailem', line: 'sevdiklerinin yanında daha uzun kalmak' },
  saglik: { label: 'Sağlığım', line: 'bedenine sahip çıkmak' },
  para: { label: 'Param', line: 'parana sahip çıkmak' },
  nefes: { label: 'Nefesim ve spor', line: 'merdiveni soluksuz kalmadan çıkmak' },
  gorunum: { label: 'Cildim, dişim, kokum', line: 'aynada ve havada farkı görmek' },
  ozgurluk: { label: 'Özgürlüğüm', line: 'bir pakete bağlı yaşamamak' },
  bebek: { label: 'Bebeğim', line: 'bebeğine dumansız bir ev kurmak' },
};

export const TRIGGERS: Record<Trigger, { label: string; at: string; plan: string }> = {
  kahve: { label: 'Çay ve kahve', at: 'çay ya da kahve içerken', plan: 'Bardağı sigara tuttuğun elinle tut. İlk hafta kahveyi başka bir yerde, ayakta iç.' },
  yemek: { label: 'Yemek sonrası', at: 'yemekten kalkınca', plan: 'Son lokmada sofradan kalk, dişini fırçala ya da beş dakika yürü.' },
  stres: { label: 'Stres', at: 'gerildiğinde', plan: 'Önce on yavaş nefes al, sonra karar ver. Gerginlik nikotinsiz de iner.' },
  alkol: { label: 'Alkol', at: 'içki masasında', plan: 'İlk ay içkili masaları seyrelt. Gideceksen bıraktığını masadakilere baştan söyle.' },
  araba: { label: 'Araba', at: 'direksiyondayken', plan: 'Küllüğü sök, yerine sakız koy. Bildiğin bir şarkı listesi aç.' },
  mola: { label: 'Mola ve arkadaşlar', at: 'molaya çıkınca', plan: 'Molaya çık ama içenlerin yanına değil: bir tur yürü, sonra yanlarına dön.' },
  sabah: { label: 'Sabah ilk iş', at: 'uyanır uyanmaz', plan: 'Sırayı değiştir: önce su, sonra duş, sonra kahvaltı. Paketin durduğu yer boş kalsın.' },
  sikinti: { label: 'Can sıkıntısı', at: 'canın sıkılınca', plan: 'Elini meşgul et: bir çini çiz, bulaşığı yıka, birini ara.' },
  telefon: { label: 'Telefon ve ekran', at: 'telefonda konuşurken', plan: 'Konuşurken yürü ya da eline kalem al. Balkona çıkma.' },
};

export const CONDITIONS: Record<Condition, string> = {
  kalp: 'Kalp, damar ya da tansiyon',
  solunum: 'Astım ya da KOAH',
  diyabet: 'Diyabet',
  ruh: 'Kaygı ya da depresyon',
};

export const FIRST_CIG: Record<FirstCig, string> = {
  lt5: 'İlk 5 dakikada',
  '6-30': 'Yarım saat içinde',
  '31-60': 'Bir saat içinde',
  gt60: 'Bir saatten sonra',
};
