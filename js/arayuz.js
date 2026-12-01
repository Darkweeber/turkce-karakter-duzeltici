(function (D) {
  'use strict';

  var EN_BUYUK_DOSYA = 25 * 1024 * 1024;
  var ORNEK = [
    'HASTA LÄ°STESÄ° â€“ Ã‡ocuk SaÄŸlÄ±ÄŸÄ± PolikliniÄŸi',
    'AdÄ± SoyadÄ±;DoÄŸum Tarihi;Åžikayet',
    'AyÅŸe YÄ±lmaz;12.03.2019;AteÅŸ, Ã¶ksÃ¼rÃ¼k',
    'Ã–mer Ã‡elik;05.11.2020;KarÄ±n aÄŸrÄ±sÄ±',
    '',
    'Eski sistemden: Ýstanbul Þiþli Hastanesi, daðýtým listesi'
  ].join('\n');

  var dosyaDurumu = { ad: '', metin: '' };

  function $(id) { return document.getElementById(id); }

  function secenekler() {
    return { mojibake: true, eskiAnsi: $('sec-eski-ansi').checked, htmlVarlik: $('sec-html').checked };
  }

  function raporMetni(r) {
    if (!r.toplam) return '';
    var parcalar = [];
    if (r.mojibake) parcalar.push(r.mojibake + ' bozuk UTF-8 karakteri');
    if (r.eskiAnsi) parcalar.push(r.eskiAnsi + ' eski Windows karakteri');
    if (r.htmlVarlik) parcalar.push(r.htmlVarlik + ' HTML varlığı');
    return '✔ ' + parcalar.join(', ') + ' düzeltildi.';
  }

  /* ---------- Metin ---------- */

  function metniDuzelt() {
    var girdi = $('girdi').value;
    var sonuc = D.duzelt(girdi, secenekler());
    $('cikti').value = sonuc.metin;
    var rapor = $('rapor');
    if (!girdi) {
      rapor.textContent = '';
      rapor.className = 'rapor';
    } else if (sonuc.rapor.toplam) {
      rapor.textContent = raporMetni(sonuc.rapor);
      rapor.className = 'rapor basarili';
    } else {
      rapor.textContent = 'Bozuk karakter bulunamadı.' + (girdi.indexOf('�') >= 0
        ? ' Metinde � var: bu karakterler kaybolmuş, asıl dosyayı Dosya sekmesinden yükleyin.' : '');
      rapor.className = 'rapor';
    }
  }

  var ARACLAR = {
    buyuk: D.buyukHarf,
    kucuk: D.kucukHarf,
    baslik: D.baslikDuzeni,
    ascii: D.asciiyeCevir,
    slug: function (m) { return m.split('\n').map(D.slug).join('\n'); }
  };

  function kopyala() {
    var cikti = $('cikti');
    var dugme = $('kopyala');
    var bitti = function () {
      dugme.textContent = 'Kopyalandı ✓';
      setTimeout(function () { dugme.textContent = 'Kopyala'; }, 1500);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(cikti.value).then(bitti, function () { cikti.select(); document.execCommand('copy'); bitti(); });
    } else {
      cikti.select();
      document.execCommand('copy');
      bitti();
    }
  }

  /* ---------- Dosya ---------- */

  function dosyaOku(dosya) {
    if (!dosya) return;
    if (dosya.size > EN_BUYUK_DOSYA) {
      alert('Dosya 25 MB\'tan büyük.');
      return;
    }
    var okuyucu = new FileReader();
    okuyucu.onload = function () {
      var cozulen = D.baytlariCoz(new Uint8Array(okuyucu.result));
      var sonuc = D.duzelt(cozulen.metin, secenekler());
      dosyaDurumu = { ad: dosya.name, metin: sonuc.metin };

      $('dosya-adi').textContent = dosya.name + ' (' + Math.ceil(dosya.size / 1024) + ' KB)';
      $('dosya-kodlama').textContent = cozulen.kodlama;
      var kodlamaDuzeltildi = cozulen.kodlama.indexOf('1254') >= 0;
      $('dosya-rapor').textContent = (raporMetni(sonuc.rapor).replace('✔ ', '') ||
        (kodlamaDuzeltildi ? 'Kodlama UTF-8\'e çevrildi.' : 'Bozuk karakter bulunamadı.'));
      $('bom-ekle').checked = /\.(csv|tsv|txt)$/i.test(dosya.name);
      $('onizleme').value = sonuc.metin.slice(0, 3000);
      $('dosya-sonucu').hidden = false;
    };
    okuyucu.readAsArrayBuffer(dosya);
  }

  function indir() {
    var baytlar = D.utf8Baytlari(dosyaDurumu.metin, $('bom-ekle').checked);
    var blob = new Blob([baytlar], { type: 'text/plain;charset=utf-8' });
    var nokta = dosyaDurumu.ad.lastIndexOf('.');
    var ad = nokta > 0
      ? dosyaDurumu.ad.slice(0, nokta) + '_duzeltildi' + dosyaDurumu.ad.slice(nokta)
      : dosyaDurumu.ad + '_duzeltildi.txt';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- Sekmeler ---------- */

  function sekmeAc(ad) {
    ['metin', 'dosya'].forEach(function (s) {
      var etkin = s === ad;
      $(s + '-sekmesi').classList.toggle('etkin', etkin);
      $(s + '-sekmesi').setAttribute('aria-selected', String(etkin));
      $(s + '-paneli').hidden = !etkin;
    });
  }

  /* ---------- Bağlama ---------- */

  $('girdi').addEventListener('input', metniDuzelt);
  $('sec-eski-ansi').addEventListener('change', metniDuzelt);
  $('sec-html').addEventListener('change', metniDuzelt);
  $('ornek').addEventListener('click', function () { $('girdi').value = ORNEK; metniDuzelt(); });
  $('temizle').addEventListener('click', function () { $('girdi').value = ''; metniDuzelt(); $('girdi').focus(); });
  $('kopyala').addEventListener('click', kopyala);

  document.querySelectorAll('[data-arac]').forEach(function (dugme) {
    dugme.addEventListener('click', function () {
      $('cikti').value = ARACLAR[dugme.getAttribute('data-arac')]($('cikti').value);
    });
  });

  $('metin-sekmesi').addEventListener('click', function () { sekmeAc('metin'); });
  $('dosya-sekmesi').addEventListener('click', function () { sekmeAc('dosya'); });

  $('dosya-girdisi').addEventListener('change', function (e) { dosyaOku(e.target.files[0]); e.target.value = ''; });
  var alan = $('birakma-alani');
  ['dragenter', 'dragover'].forEach(function (olay) {
    alan.addEventListener(olay, function (e) { e.preventDefault(); alan.classList.add('uzerinde'); });
  });
  ['dragleave', 'drop'].forEach(function (olay) {
    alan.addEventListener(olay, function (e) { e.preventDefault(); alan.classList.remove('uzerinde'); });
  });
  alan.addEventListener('drop', function (e) { dosyaOku(e.dataTransfer.files[0]); });
  $('indir').addEventListener('click', indir);
})(window.Duzeltici);
