import type { Op } from './ebru';

export type Sex = 'kadin' | 'erkek' | 'belirtilmedi';
export type Product = 'paket' | 'sarma';
export type FirstCig = 'lt5' | '6-30' | '31-60' | 'gt60';
export type Currency = 'TRY' | 'EUR' | 'USD' | 'GBP';

export type Motive = 'aile' | 'saglik' | 'para' | 'nefes' | 'gorunum' | 'ozgurluk' | 'bebek';
export type Trigger =
  | 'kahve' | 'yemek' | 'stres' | 'alkol' | 'araba' | 'mola' | 'sabah' | 'sikinti' | 'telefon';
export type Condition = 'kalp' | 'solunum' | 'diyabet' | 'ruh';

/** Fiyatın geçerli olmaya başladığı an. `price`: pakette paket fiyatı, sarmada haftalık harcama. */
export interface PriceEntry {
  from: string;
  price: number;
}

export interface Profile {
  name: string;
  birthYear: number;
  sex: Sex;
  product: Product;
  /** Günde içilen dal sayısı */
  cpd: number;
  perPack: number;
  currency: Currency;
  prices: PriceEntry[];
  smokedYears: number;
  firstCig: FirstCig;
  /** İlk eleman asıl sebep */
  motives: Motive[];
  triggers: Trigger[];
  conditions: Condition[];
  /** Önceki en uzun bırakma, gün. 0: ilk deneme */
  bestPastDays: number;
  quitAt: string;
  seed: number;
}

export interface Slip {
  id: string;
  at: string;
  count: number;
  trigger?: Trigger;
}

export type Tool = 'golge' | 'ebru' | 'cini' | 'dizme' | 'nefes' | 'ufle' | 'sebep' | 'plan';

export interface Craving {
  id: string;
  at: string;
  trigger?: Trigger;
  intensity: number;
  outcome: 'gecti' | 'ictim';
  seconds: number;
  tool?: Tool;
  tileId?: string;
}

/** Noktalar -1000..1000 aralığında tam sayı: [x0, y0, x1, y1, ...] */
export interface Stroke {
  c: number;
  w: number;
  p: number[];
}

export interface Tile {
  id: string;
  at: string;
  strokes: Stroke[];
  ground: number;
  /** Ebruysa teknedeki hareketler; o zaman `strokes` boştur */
  ebru?: Op[];
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export interface Checkin {
  /** Yerel gün, YYYY-MM-DD */
  day: string;
  mood: Mood;
  craving: number;
}

export interface Goal {
  id: string;
  name: string;
  amount: number;
  createdAt: string;
  boughtAt?: string;
}

export interface Attempt {
  quitAt: string;
  endedAt: string;
  avoided: number;
  /** Yeniden kazanılabilsin diye geri alınan karoların puanı */
  xp?: number;
}

/** Kuş postası: sevdiklerinden ya da kendinden gelen mektup */
export interface Letter {
  id: string;
  from: string;
  text: string;
  at: string;
  /** Zor bir anda açılsın diye mühürlü */
  sealed: boolean;
  /** Kendine yazılan mektubun geleceği gün */
  openAt?: string;
  openedAt?: string;
  self?: boolean;
}

export type Theme = 'auto' | 'light' | 'dark';

export interface AppState {
  version: 1;
  profile: Profile | null;
  letter: string;
  slips: Slip[];
  cravings: Craving[];
  tiles: Tile[];
  checkins: Checkin[];
  quests: Record<string, string[]>;
  goals: Goal[];
  attempts: Attempt[];
  seen: string[];
  prep: string[];
  letters: Letter[];
  /** Son görülen yenilik duyurusu */
  news: number;
  theme: Theme;
}
