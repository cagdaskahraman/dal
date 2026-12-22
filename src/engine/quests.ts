import type { AppState, Motive, Trigger } from './types';
import { computeStats } from './stats';
import { dayKey, phaseOf, type Phase } from './time';
import { hash, rng } from './rng';
import type { Pattern } from './persona';
import { persona } from './persona';

export interface Quest {
  id: string;
  title: string;
  why: string;
  xp: number;
  triggers?: Trigger[];
  motives?: Motive[];
  patterns?: Pattern[];
  phases?: Phase[];
}

const EARLY: Phase[] = ['ilk72', 'ilkhafta', 'ilkay'];
const LATE: Phase[] = ['ucay', 'ilkyil', 'sonrasi'];

export const QUESTS: Quest[] = [
  { id: 'su', title: 'İstek geldiğinde bir bardak suyu yavaş yavaş bitir', why: 'Elin ve ağzın meşgul kalır, dakikalar geçer.', xp: 10 },
  { id: 'yuru10', title: 'On dakika yürü', why: 'Kısa bir yürüyüş isteği dağıtmanın en kolay yollarından.', xp: 15 },
  { id: 'nefes3', title: 'Üç kez nefes egzersizi yap', why: 'Kriz gelmeden çalışırsan kriz anında elin alışık olur.', xp: 15 },
  { id: 'soyle', title: 'Bıraktığını bir kişiye daha söyle', why: 'Bilen her kişi bir destek.', xp: 15, phases: EARLY },
  { id: 'temizle', title: 'Evdeki küllük ve çakmakları kaldır', why: 'Göz önünde olmayan şey aklına daha az gelir.', xp: 15, phases: ['ilk72', 'ilkhafta'] },
  { id: 'camasir', title: 'Montunu ve perdeleri yıka', why: 'Eski koku eski alışkanlığı çağırır.', xp: 15, phases: EARLY },
  { id: 'atistir', title: 'Yanına havuç, elma ya da şekersiz sakız al', why: 'Ulusal Kanser Enstitüsü ağzı oyalamayı öneriyor.', xp: 10, phases: EARLY },
  { id: 'kafein', title: 'Bugün kahveyi bir fincan azalt', why: 'Huzursuzluk ve uykusuzluk için önerilen adımlardan biri.', xp: 10, phases: ['ilk72', 'ilkhafta'] },
  { id: 'uyku', title: 'Yarım saat erken yat', why: 'Yorgunken istek daha ağır gelir.', xp: 10 },
  { id: 'mektup', title: 'Kendine yazdığın notu oku ya da yenile', why: 'Zor anda okuyacağın söz, senin sözün olsun.', xp: 10 },
  { id: 'ara171', title: 'ALO 171’i ara, planını birlikte yap', why: 'Ücretsiz, 7 gün 24 saat açık. Seni sonra geri de arıyorlar.', xp: 25, phases: ['hazirlik', 'ilk72', 'ilkhafta'] },

  { id: 'kahve-el', title: 'Bugün bardağı öteki elinle tut', why: 'Sigara elini meşgul etmek alışkanlığın zincirini kırar.', xp: 10, triggers: ['kahve'] },
  { id: 'kahve-yer', title: 'Çayını her zamankinden başka bir yerde iç', why: 'Yer değişince eski sahne kurulmaz.', xp: 10, triggers: ['kahve'] },
  { id: 'yemek-dis', title: 'Yemekten hemen sonra dişini fırçala', why: 'Yemeğin bittiğini sigara değil, diş macunu söylesin.', xp: 10, triggers: ['yemek'] },
  { id: 'yemek-kalk', title: 'Son lokmada sofradan kalk', why: 'En zor on dakikayı ayakta geçir.', xp: 10, triggers: ['yemek'] },
  { id: 'stres-10', title: 'Gerildiğin ilk anda on yavaş nefes al', why: 'Aradığın duraklama bu.', xp: 15, triggers: ['stres'] },
  { id: 'stres-yaz', title: 'Seni geren üç şeyi kâğıda yaz', why: 'Kafandaki fırtına kâğıtta küçülür.', xp: 10, triggers: ['stres'] },
  { id: 'alkol-ilk', title: 'Masaya oturur oturmaz bıraktığını söyle', why: 'Sonradan söylemek daha zor.', xp: 15, triggers: ['alkol'] },
  { id: 'araba-koku', title: 'Arabanın içini temizle, küllüğe sakız koy', why: 'Elin aynı yere gidecek, bu kez başka şey bulacak.', xp: 15, triggers: ['araba'] },
  { id: 'araba-sarki', title: 'Yol için yirmi dakikalık bir şarkı listesi yap', why: 'Yolun uzunluğunu dalla değil şarkıyla ölç.', xp: 10, triggers: ['araba'] },
  { id: 'mola-tur', title: 'Molada binanın çevresinde bir tur at', why: 'Mola senin hakkın, sigara değil.', xp: 10, triggers: ['mola'] },
  { id: 'mola-cumle', title: '“Bıraktım, sağ ol” cümlesini bir kez sesli söyle', why: 'Prova edilen cevap dilin ucunda durur.', xp: 10, triggers: ['mola', 'alkol'] },
  { id: 'sabah-sira', title: 'Sabah sırasını değiştir: su, duş, kahvaltı', why: 'İlk yarım saati doldurursan ilk istek boşa düşer.', xp: 15, triggers: ['sabah'] },
  { id: 'sabah-not', title: 'Yarın sabah göreceğin yere bir not bırak', why: 'Uykulu halin plan yapamaz, akşamki halin yapabilir.', xp: 10, triggers: ['sabah'] },
  { id: 'sikinti-liste', title: 'Beş dakikada yapılacak beş işlik bir liste çıkar', why: 'Can sıkıntısı geldiğinde düşünmen gerekmesin.', xp: 10, triggers: ['sikinti'] },
  { id: 'telefon-kalem', title: 'Telefonda konuşurken bir şeyler karala', why: 'Boş el sigara arar.', xp: 10, triggers: ['telefon'] },

  { id: 'aile-vakit', title: 'Sigara molası kadar bir süreyi ailenden birine ayır', why: 'O on dakikalar artık sizin.', xp: 15, motives: ['aile'] },
  { id: 'aile-ara', title: 'Bıraktığını duyunca en çok sevinecek kişiyi ara', why: 'Sebebinin sesini duy.', xp: 15, motives: ['aile'] },
  { id: 'para-ayir', title: 'Bugünkü sigara parasını ayrı bir yere koy', why: 'Gözünle gördüğün para gerçek olur.', xp: 15, motives: ['para'] },
  { id: 'para-hedef', title: 'Birikim hedefine bak, fiyatını güncelle', why: 'Neye yaklaştığını bil.', xp: 10, motives: ['para'] },
  { id: 'spor-merdiven', title: 'Bugün asansöre binme', why: 'Nefesindeki farkı en iyi merdiven anlatır.', xp: 15, motives: ['nefes', 'saglik'] },
  { id: 'saglik-tabak', title: 'Bir öğünde tabağının yarısını sebze yap', why: 'Tat duyun yerine gelirken iyi bir zaman.', xp: 10, motives: ['saglik', 'gorunum'] },
  { id: 'gorunum-foto', title: 'Yüzünün bir fotoğrafını çek, sakla', why: 'Bir ay sonra yan yana koyarsın.', xp: 10, motives: ['gorunum'] },
  { id: 'ozgur-cebi', title: 'Evden yalnız anahtar ve telefonla çık', why: 'Cebinde eksik olan şey artık yük değil.', xp: 10, motives: ['ozgurluk'] },
  { id: 'bebek-ev', title: 'Evi dumansız ilan et, misafire de söyle', why: 'Kural senin değil, evin olsun.', xp: 15, motives: ['bebek', 'aile'] },

  { id: 'keyif-yeni', title: 'Kahvenin yanına yeni bir eşlikçi seç', why: 'Bir hurma, bir parça çikolata, bir sayfa kitap.', xp: 10, patterns: ['keyif'] },
  { id: 'gergin-omuz', title: 'Günde üç kez omuzlarını indir, çeneni gevşet', why: 'Gerginlik önce bedende başlar.', xp: 10, patterns: ['gergin'] },
  { id: 'dalgin-say', title: 'Elinin kaç kez cebine gittiğini say', why: 'Fark etmek yarı yol.', xp: 10, patterns: ['dalgin'], phases: EARLY },

  { id: 'gec-destek', title: 'Bırakmaya çalışan birine tek bir cümle yaz', why: 'Anlattıkça senin sözün de sağlamlaşır.', xp: 15, phases: LATE },
  { id: 'gec-tat', title: 'Eskiden tadını alamadığın bir şey ye', why: 'Geri gelen duyunu kullan.', xp: 10, phases: LATE },
  { id: 'gec-plan', title: 'Önümüzdeki zor günü şimdiden planla', why: 'Düğün, sınav, tatil: istekler aylar sonra da uğrayabilir.', xp: 15, phases: LATE },
  { id: 'gec-hareket', title: 'Bu hafta geçen haftadan biraz uzun yürü', why: 'Akciğer işlevin artarken sınırını da ilerlet.', xp: 15, phases: LATE },
];

export function questFits(q: Quest, st: AppState, now: Date): boolean {
  const p = st.profile!;
  const s = computeStats(st, now);
  const phase = phaseOf(s.days, s.prep);
  if (q.phases && !q.phases.includes(phase)) return false;
  if (q.triggers && !q.triggers.some((t) => p.triggers.includes(t))) return false;
  if (q.motives && !q.motives.some((m) => p.motives.includes(m))) return false;
  if (q.patterns && !q.patterns.includes(persona(p).pattern)) return false;
  return true;
}

/** Günün üç görevi. Kişiye özel olanlar öne çıkar, dünün görevleri tekrar gelmez. */
export function questsFor(st: AppState, now: Date, n = 3): Quest[] {
  const pick = (day: Date, avoid: Set<string>) => {
    const r = rng(hash(dayKey(day)) ^ st.profile!.seed);
    return QUESTS.filter((q) => questFits(q, st, now) && !avoid.has(q.id))
      .map((q) => {
        const personal = q.triggers || q.motives || q.patterns ? 1.9 : 1;
        return { q, k: Math.pow(r(), 1 / personal) };
      })
      .sort((a, b) => b.k - a.k)
      .slice(0, n)
      .map((x) => x.q);
  };
  const yesterday = new Date(now.getTime() - 86_400_000);
  return pick(now, new Set(pick(yesterday, new Set()).map((q) => q.id)));
}

export const PREP_STEPS = [
  { id: 'tarih', title: 'Tarihini bir kişiye söyle', why: 'Söz verilen gün ertelenmesi zor gündür.' },
  { id: 'at', title: 'Son paketi, küllükleri ve çakmakları at', why: 'İlk sabah evde hiç sigara olmasın.' },
  { id: 'atistirmalik', title: 'Sakız, havuç ve şekersiz bir şeyler al', why: 'İlk üç gün ağzın bir şey arayacak.' },
  { id: 'hat', title: 'ALO 171’i ara', why: 'Ücretsiz danışmanlık. İlaç ve nikotin desteğini de sorabilirsin.' },
  { id: 'not', title: 'Kendine bir not yaz', why: 'Kriz anında karşına bu not çıkacak.' },
];
