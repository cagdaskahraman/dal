<p align="center">
  <a href="https://cagdaskahraman.github.io/dal/"><img src="public/paylasim.png" alt="Dal: içmediğin her dal, ağacında bir çiçek açar." width="720"></a>
</p>

# Dal

Sigarayı bırakmak isteyenler için oyunlaştırılmış, kişiye göre değişen bir uygulama. İçmediğin her dal, ağacında bir yaprak ya da çiçek olur.

### [Uygulamayı aç →](https://cagdaskahraman.github.io/dal/)

Ücretsiz, reklamsız, hesap istemez. Telefona kurulur ve internetsiz çalışır.

## Neler var?

<p align="center"><img src="docs/mevsimler.png" alt="Aynı ağaç dört ayrı anda: karlı bir kış sabahı, bahar öğleni, yaz akşamı ve bir yıl sonrasının yıldızlı gecesi." width="820"></p>

- **Yaşayan ağacın:** Türü bırakma sebebine göre seçilir, dallarının biçimi sana özeldir. Gökyüzü gerçek saate, mevsime ve ayın evresine göre değişir. Hiç içmeden biten her gün, gece bir yıldız olur.
- **Ağacına dokun:** Dalını çekip bırakınca esner, yaprakları dökülür, laleleri çalınır. Dokunduğun her çiçek, meyve ve yıldız hangi günden kaldığını söyler.
- **Gölge oyunu:** İstek, Karagöz perdesinde ipli bir kukla olur: Nikotin Efendi. "İçmem" dedikçe küçülür, "içemem" dedikçe büyür.
- **Ebru teknesi:** Boya damlat, bizle çiz, tarakla tara. Usta sana lale ve gelgit de gösterir. Yaptığını panona as ya da görselini al.
- **Zaman yolculuğu:** Kaydırıcıyı çek, ağacının ve hayatının on yıl sonrasını gör. İstersen içmeye devam etseydin nasıl olurdu, ona da bak.
- **Kuş postası:** Sevdiklerin sana mektup yazar, kuş ağacına konar. Mühürlü mektuplar zor bir anında karşına çıkar. Gelecekteki kendine de yazabilirsin.
- **Kriz hava durumu:** Tetikleyicilerinden ve kayıtlarından, önündeki 24 saatte isteğin ne zaman sertleşebileceğini tahmin eder.
- **Ağacının ezgisi:** Her ağaç kendi makamında, yalnız ona ait bir ezgi çalar. Sağlık eşiklerini geçtikçe yeni çalgılar katılır.
- **Sağlık takvimi:** İlk 20 dakikadan yıllar sonrasına uzanan 16 eşik, her biri kaynağıyla.
- **Birikim:** Sigaraya gitmeyen para, hedeflerin ve zam takibi.
- **Krizdeyim düğmesi:** İstek geçene kadar kukla oynat, ebru yap, çini çiz, karo diz, dumanı nefesinle dağıt ya da planına bak.
- **Kişisel plan:** Yaşına, alışkanlığına, sebeplerine ve tetikleyicilerine göre değişen görevler ve öneriler.
- **Kaçamak dünyanın sonu değil:** Sayaç sıfırlanmaz, gövdede bir budak kalır, ağaç büyümeye devam eder.

## Telefona kurulum

- **iPhone:** Adresi Safari'de aç, **Paylaş > Ana Ekrana Ekle** de. Sorulara ana ekrandaki simgeden açtıktan sonra başla.
- **Android:** Adresi Chrome'da aç, uygulamadaki **Kur** düğmesini ya da tarayıcı menüsünü kullan.

## Gizlilik

Yazdıkların yalnız kendi cihazında durur. Hesap, reklam ve izleme aracı yoktur. Kayıtlar cihazlar arasında eşitlenmez; telefon değiştirmeden önce **Sen** ekranından yedek al.

Kuş postasında mektup, gönderilen bağlantının içinde taşınır ve bir sunucuda durmaz; bağlantıyı gören herkes okuyabilir. Mikrofon yalnız Üfle aracında, izin verirsen açılır. Üflemenin gücü ölçülür, ses kaydedilmez.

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
| `src/tree/`, `src/tiles/` | Ağaç, gökyüzü ve çini çizimleri |
| `src/golge/` | İpli kuklaların çizimi ve hareketi |
| `src/audio/` | Makamlar, tel ve kukla sesleri, üfleme ölçümü |
| `src/screens/` | Ekranlar |

- **Para:** Yeni fiyat yalnız girildiği günden sonrasını etkiler.
- **Sağlık eşikleri:** İlk 72 saatin eşikleri son içilen daldan, sonrakiler bırakış tarihinden sayılır.
- **Gökyüzü:** Gün doğumu ve batımı Türkiye'nin orta enlemi için yaklaşık hesaplanır, konum istenmez.
- **Ebru:** Her el hareketi, boyanın alanını koruyan kapalı bir formüldür ([Mathematical Marbling](https://people.csail.mit.edu/jaffer/Marbling/Mathematics)). Kayıtta resim değil hareketler durur.
- **Kriz tahmini:** Tetikleyicilerin olağan saatleriyle başlar, kayıtlar biriktikçe onlara yaslanır. Tıbbi bir ölçüm değildir.
- **Bağımlılık puanı:** Sigara İçme Ağırlığı Ölçeği (HSI, 0-6).
- **Kazanılan süre:** Dal başına ortalama 20 dakika (erkek 17, kadın 22). Nüfus ortalamasıdır, kişisel tahmin değildir.

</details>

## Yazı tipleri

Kufam ve Alegreya Sans, SIL Open Font License. Lisans metinleri [src/fonts](src/fonts) içinde.
