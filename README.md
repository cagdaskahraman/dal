# Dal

Sigarayı bırakmak isteyenler için oyunlaştırılmış, kişiye göre değişen bir uygulama. İçilmeyen her dal, kullanıcının ağacında bir yaprak ya da çiçek olur.

- Telefona kurulabilir ve internetsiz çalışır (PWA).
- Hesap yok, sunucu yok. Veriler yalnız cihazda, `localStorage` içinde `dal.v1` anahtarında durur.
- Yedek indirme ve yükleme **Sen** ekranındadır.

## Çalıştırma

```bash
npm install
```

```bash
npm run dev
```

Adres: http://localhost:5173

| Komut | Ne yapar |
|---|---|
| `npm test` | Hesap, sağlık takvimi, kişiselleştirme, ağaç ve kayıt testleri |
| `npm run typecheck` | Tip denetimi |
| `npm run build` | `dist/` klasörüne yayına hazır sürüm |
| `npm run preview` | Yayın sürümünü http://localhost:4173 adresinde açar |

## Yayınlama

Telefona kurulum ve internetsiz çalışma için uygulamanın HTTPS üzerinden yayınlanması gerekir.

**GitHub Pages:** `.github/workflows/yayin.yml` hazır. `main` dalına her gönderimde testleri çalıştırır, geçerse yayınlar.

1. GitHub'da `dal` adında bir depo aç. Ücretsiz planda Pages yalnız herkese açık depolarda çalışır.
2. Depoda **Settings > Pages > Source** ayarını **GitHub Actions** yap.
3. Kodu `main` dalına gönder. Adres `https://KULLANICI.github.io/dal/` olur.

**Başka bir yer:** `npm run build` çıktısı olan `dist/` klasörünü yükle. Alt klasörde de çalışır. Bağlantı ön izlemesinin görsel göstermesi için adresi derlerken ver:

```bash
SITE_URL=https://ornek.com npm run build
```

Bilinmesi gerekenler:

- Kayıtlar adrese bağlıdır. `localhost` üzerindeki kayıtlar yayın adresine kendiliğinden geçmez, yedekle taşınır. Alan adı değişirse aynı şey kullanıcılar için de geçerlidir.
- iPhone'da ana ekrandaki uygulama Safari'nin kayıtlarını görmez. Bu yüzden kurulum adımı sorulardan önce gösterilir.
- Yayın sürümündeki güvenlik ilkesi (`vite.config.ts` içinde `CSP`) uygulamanın başka adreslere bağlanmasını engeller. Dış servis eklenirse orası da güncellenmelidir.

## Klasörler

| Yer | İçerik |
|---|---|
| `src/engine/` | Arayüzden bağımsız hesaplar: para, dal, sağlık eşikleri, kişilik, görevler, karolar |
| `src/engine/sources.ts` | Uygulamada gösterilen bütün kaynaklar ve bağlantıları |
| `src/engine/health.ts` | Sağlık takvimi |
| `src/state/` | Kayıt, yedek, takvim dosyası |
| `src/tree/`, `src/tiles/` | Ağaç ve çini çizimleri |
| `src/screens/` | Ekranlar |
| `tests/` | Testler |

## Hesap kuralları

- **Para:** Fiyat geçmişi tutulur. Yeni fiyat yalnız girildiği günden sonrasını etkiler.
- **Sağlık eşikleri:** İlk 72 saatin eşikleri son içilen daldan, sonrakiler bırakış tarihinden sayılır.
- **Kaçamak:** Sayacı sıfırlamaz. İçilen dallar ve parası düşülür, gövdede bir budak kalır. Kazanılmış karo geri alınmaz.
- **Bağımlılık puanı:** Sigara İçme Ağırlığı Ölçeği (HSI, 0-6).
- **Kazanılan süre:** Dal başına ortalama 20 dakika (erkek 17, kadın 22). Bu bir nüfus ortalamasıdır, kişisel tahmin değildir.

## Sağlık bilgisi

Metinler CDC, NHS, T.C. Sağlık Bakanlığı, Yeşilay, NCI ve hakemli çalışmalara dayanır. Kaynakların süre konusunda ayrıştığı yerler uygulama içinde belirtilir. Uygulama tıbbi tavsiye vermez; ilaç ve nikotin desteği için hekime ya da ALO 171'e yönlendirir. İçerik bir hekim tarafından gözden geçirilmemiştir.

## Yazı tipleri

Kufam ve Alegreya Sans, SIL Open Font License. Lisans metinleri `src/fonts/` içinde.
