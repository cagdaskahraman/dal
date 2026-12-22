import { Sheet } from '../ui/kit';

export function AboutSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Gizlilik ve sorumluluk" onClose={onClose}>
      <dl className="facts">
        <div><dt>Verilerin nerede?</dt><dd>Yazdıkların yalnız bu cihazda, tarayıcının kayıt alanında durur. Dal’da hesap, reklam ve izleme aracı yok. Uygulamayı yayınlayan kişi yazdıklarını göremez.</dd></div>
        <div><dt>Siteyi barındıran ne görür?</dt><dd>Her internet sitesinde olduğu gibi, barındırma hizmeti IP adresini ve tarayıcı türünü görebilir. Sağlık ve sigara bilgilerin bu isteğin içinde yer almaz.</dd></div>
        <div><dt>Mikrofon</dt><dd>Yalnız Üfle aracında, sen açarsan çalışır. Üflemenin gücü ölçülür, ses kaydedilmez ve cihazından çıkmaz.</dd></div>
        <div><dt>Kuş postası</dt><dd>Mektuplar bağlantının içinde taşınır, bir sunucuda durmaz. Bağlantıyı gören herkes okuyabilir. Davette adın, ağacın, gün ve dal sayın vardır; sağlık ve para bilgilerin yoktur.</dd></div>
        <div><dt>Nasıl silinir?</dt><dd>Sen ekranındaki “Her şeyi sil” kayıtlarını bu cihazdan kaldırır. İndirdiğin yedekler sende kalır ve şifreli değildir, kiminle paylaştığına dikkat et.</dd></div>
        <div><dt>Dal doktor değildir</dt><dd>Bilgi verir ve destek olur, teşhis koymaz, tedavinin yerini tutmaz. Süreler ortalamadır, sende farklı olabilir. Hastalığın varsa ya da düzenli ilaç kullanıyorsan sigarayı bıraktığını doktoruna söyle.</dd></div>
        <div><dt>Acil durum</dt><dd>Göğüs ağrısı, nefes alamama ya da kendine zarar verme düşüncesi varsa hemen <a href="tel:112">112</a>’yi ara.</dd></div>
        <div><dt>Kaynaklar</dt><dd>Sağlık bilgileri yanında yazan kurum ve araştırmalardan derlendi. Bu kurumların Dal ile bir bağı yok.</dd></div>
      </dl>
    </Sheet>
  );
}
