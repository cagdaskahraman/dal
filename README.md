<p align="center">
  <a href="https://cagdaskahraman.github.io/dal/"><img src="public/paylasim.png" alt="Dal: içmediğin her dal, ağacında bir çiçek açar." width="720"></a>
</p>

# Dal

Sigarayı bırakmak isteyenler için oyunlaştırılmış, kişiye göre değişen bir uygulama. İçmediğin her dal, ağacında bir yaprak ya da çiçek olur.

### [Uygulamayı aç →](https://cagdaskahraman.github.io/dal/)

Ücretsiz, reklamsız, hesap istemez. Telefona kurulur ve internetsiz çalışır.

## Neler var?

- **Ağacın:** Türü bırakma sebebine göre seçilir, dallarının biçimi sana özeldir. Sağlık eşiklerini geçtikçe gökyüzündeki duman dağılır.
- **Sağlık takvimi:** İlk 20 dakikadan yıllar sonrasına uzanan 16 eşik, her biri kaynağıyla.
- **Birikim:** Sigaraya gitmeyen para, hedeflerin ve zam takibi.
- **Krizdeyim düğmesi:** İstek geçene kadar çini çiz, nefes al ya da planına bak.
- **Kişisel plan:** Yaşına, alışkanlığına, sebeplerine ve tetikleyicilerine göre değişen görevler ve öneriler.
- **Kaçamak dünyanın sonu değil:** Sayaç sıfırlanmaz, gövdede bir budak kalır, ağaç büyümeye devam eder.

## Telefona kurulum

- **iPhone:** Adresi Safari'de aç, **Paylaş > Ana Ekrana Ekle** de. Sorulara ana ekrandaki simgeden açtıktan sonra başla.
- **Android:** Adresi Chrome'da aç, uygulamadaki **Kur** düğmesini ya da tarayıcı menüsünü kullan.

## Gizlilik

Yazdıkların yalnız kendi cihazında durur. Hesap, reklam ve izleme aracı yoktur. Kayıtlar cihazlar arasında eşitlenmez; telefon değiştirmeden önce **Sen** ekranından yedek al.

## Sağlık bilgisi

İçerik CDC, NHS, T.C. Sağlık Bakanlığı, Yeşilay, ABD Ulusal Kanser Enstitüsü ve hakemli araştırmalardan derlendi. Bütün kaynaklar bağlantılarıyla [burada](src/engine/sources.ts). Bu kurumların Dal ile bir bağı yoktur.

Dal tıbbi tavsiye vermez ve tedavinin yerini tutmaz. İçerik henüz bir hekim tarafından gözden geçirilmedi. Türkiye'de sigarayı bırakma desteği için **ALO 171**'i arayabilirsin.

## Geliştirme

React, TypeScript ve Vite ile yazıldı. Sunucu tarafı yoktur.

```bash
npm install
npm run dev
```

| Komut | Ne yapar |
|---|---|
| `npm test` | Testleri çalıştırır |
| `npm run build` | Yayın sürümünü `dist/` klasörüne derler |

`main` dalına gönderilen her değişiklik testlerden geçerse kendiliğinden yayınlanır.

<details>
<summary>Klasör yapısı ve hesap kuralları</summary>

| Yer | İçerik |
|---|---|
| `src/engine/` | Para, sağlık eşikleri, kişilik ve görev hesapları |
| `src/state/` | Kayıt, yedek ve takvim dosyası |
| `src/tree/`, `src/tiles/` | Ağaç ve çini çizimleri |
| `src/screens/` | Ekranlar |

- **Para:** Yeni fiyat yalnız girildiği günden sonrasını etkiler.
- **Sağlık eşikleri:** İlk 72 saatin eşikleri son içilen daldan, sonrakiler bırakış tarihinden sayılır.
- **Bağımlılık puanı:** Sigara İçme Ağırlığı Ölçeği (HSI, 0-6).
- **Kazanılan süre:** Dal başına ortalama 20 dakika (erkek 17, kadın 22). Nüfus ortalamasıdır, kişisel tahmin değildir.

</details>

## Yazı tipleri

Kufam ve Alegreya Sans, SIL Open Font License. Lisans metinleri [src/fonts](src/fonts) içinde.
