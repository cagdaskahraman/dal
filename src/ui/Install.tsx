import type { AppState } from '../engine/types';
import { promptInstall, useInstallMode } from '../state/install';
import { saveBackup } from '../state/ics';

const ADD_STEPS = (
  <>
    <li>Paylaş simgesine dokun. Görmüyorsan önce ••• düğmesine bas.</li>
    <li>“Ana Ekrana Ekle”yi seç.</li>
    <li>Dal’ı ana ekrandaki simgesinden aç.</li>
  </>
);

/**
 * iPhone'da ana ekrandaki uygulama Safari'nin kayıtlarını görmez, Safari de uzun süre açılmayan
 * sitelerin kayıtlarını silebilir. Bu yüzden kurulum sorulardan önce gösterilir.
 */
export function InstallFirst({ inApp }: { inApp: boolean }) {
  return (
    <div className="install">
      {inApp && <p>Bu sayfa başka bir uygulamanın içinde açılmış. Önce Safari’de aç.</p>}
      <ol className="steps">{ADD_STEPS}</ol>
      <p>Sorulara orada başla. Burada yazdıkların ana ekrandaki uygulamaya geçmez.</p>
    </div>
  );
}

/** Ana ekranın sonundaki blok: soruları tarayıcıda cevaplamış olanlar için. */
export function InstallBlock({ st }: { st: AppState }) {
  const mode = useInstallMode();
  if (mode === 'istem') {
    return (
      <section className="block">
        <h2>Dal’ı bu cihaza kur</h2>
        <p>Kendi simgesiyle açılır, internetsiz de çalışır. Kayıtların olduğu gibi kalır.</p>
        <button type="button" className="btn ghost" onClick={promptInstall}>Kur</button>
      </section>
    );
  }
  if (mode !== 'ios' && mode !== 'ios-uygulama') return null;
  return (
    <section className="block">
      <h2>Kayıtlarını ana ekrana taşı</h2>
      <p>Safari, uzun süre açmadığın sitelerin kayıtlarını silebilir. Ana ekrandaki Dal ayrı çalışır, bu yüzden yedeğini de taşıman gerekiyor.</p>
      <button type="button" className="btn ghost" onClick={() => saveBackup(st, new Date())}>Yedeğini kaydet</button>
      <ol className="steps">
        <li>Yukarıdaki düğmeyle yedeğini Dosyalar’a kaydet.</li>
        {mode === 'ios-uygulama' && <li>Bu sayfayı Safari’de aç.</li>}
        {ADD_STEPS}
        <li>“Yedeğim var”a dokun ve kaydettiğin dosyayı seç.</li>
      </ol>
    </section>
  );
}
