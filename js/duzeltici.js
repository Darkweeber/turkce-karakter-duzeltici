/*
 * Türkçe Karakter Düzeltici — çekirdek
 * Tarayıcıda window.Duzeltici olarak, Node.js'te require() ile kullanılır. DOM'a dokunmaz.
 */
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else kok.Duzeltici = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------
   * Karakter -> bayt tablosu
   * UTF-8 metin yanlışlıkla Windows-1252 / Windows-1254 / ISO-8859-1 olarak
   * okunduğunda her bayt tek bir karaktere dönüşür ("ç" -> "Ã§").
   * Bu tablo o karakterleri tekrar bayta çevirmemizi sağlar.
   * ------------------------------------------------------------------ */
  var CP1252_OZEL = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86,
    0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C,
    0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95,
    0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B,
    0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F
  };
  // Windows-1254'te Latin-1'den farklı olan Türkçe harfler
  var CP1254_OZEL = { 0x011E: 0xD0, 0x0130: 0xDD, 0x015E: 0xDE, 0x011F: 0xF0, 0x0131: 0xFD, 0x015F: 0xFE };

  function bayt(kod) {
    if (kod < 0x100) return kod; // ASCII, C1 kontrol karakterleri ve Latin-1
    if (CP1252_OZEL[kod] !== undefined) return CP1252_OZEL[kod];
    if (CP1254_OZEL[kod] !== undefined) return CP1254_OZEL[kod];
    return -1;
  }

  /** Düzeltme sonucu ortaya çıkan karakterin gerçekçi olup olmadığı (yanlış pozitifleri önler). */
  function makul(kod) {
    return (kod >= 0x80 && kod <= 0x17F) ||   // C1 (iki kez bozulmada ara adım) + Latin-1 Ek + Latin Genişletilmiş-A
      (kod >= 0x2010 && kod <= 0x205E) ||      // tire, tırnak, üç nokta...
      kod === 0x20AC || kod === 0x20BA ||      // € ₺
      kod === 0x2122 ||                        // ™
      (kod >= 0x1F300 && kod <= 0x1FAFF);      // emoji
  }

  function utf8Coz(b) {
    var n = b.length;
    var kod;
    if (n === 2) kod = ((b[0] & 0x1F) << 6) | (b[1] & 0x3F);
    else if (n === 3) kod = ((b[0] & 0x0F) << 12) | ((b[1] & 0x3F) << 6) | (b[2] & 0x3F);
    else kod = ((b[0] & 0x07) << 18) | ((b[1] & 0x3F) << 12) | ((b[2] & 0x3F) << 6) | (b[3] & 0x3F);
    var enAz = n === 2 ? 0x80 : n === 3 ? 0x800 : 0x10000;
    if (kod < enAz || kod > 0x10FFFF || (kod >= 0xD800 && kod <= 0xDFFF)) return -1;
    return kod;
  }

  function baslangicUzunlugu(b) {
    if (b >= 0xC2 && b <= 0xDF) return 2;
    if (b >= 0xE0 && b <= 0xEF) return 3;
    if (b >= 0xF0 && b <= 0xF4) return 4;
    return 0;
  }

  /** Tek geçişte UTF-8 -> Windows-125x bozulmasını geri alır. */
  function mojibakeTekGecis(metin) {
    var cikti = '';
    var sayi = 0;
    var i = 0;
    while (i < metin.length) {
      var b0 = bayt(metin.charCodeAt(i));
      var n = b0 >= 0 ? baslangicUzunlugu(b0) : 0;
      if (n && i + n <= metin.length) {
        var dizi = [b0];
        for (var k = 1; k < n; k++) {
          var b = bayt(metin.charCodeAt(i + k));
          if (b < 0x80 || b > 0xBF) break;
          dizi.push(b);
        }
        if (dizi.length === n) {
          var kod = utf8Coz(dizi);
          if (kod >= 0 && makul(kod)) {
            cikti += String.fromCodePoint(kod);
            sayi++;
            i += n;
            continue;
          }
        }
      }
      cikti += metin[i];
      i++;
    }
    return { metin: cikti, sayi: sayi };
  }

  /** "Ã§alÄ±ÅŸma" -> "çalışma". İki kez bozulmuş metinler için birkaç tur uygulanır. */
  function mojibakeDuzelt(metin) {
    var toplam = 0;
    for (var tur = 0; tur < 3; tur++) {
      var sonuc = mojibakeTekGecis(metin);
      if (!sonuc.sayi) break;
      metin = sonuc.metin;
      toplam += sonuc.sayi;
    }
    return { metin: metin, sayi: toplam };
  }

  /** Windows-1254 metnin Latin-1/1252 olarak okunması: "Ýstanbul þiþli dað" -> "İstanbul şişli dağ" */
  var ANSI_HARITA = { 'ý': 'ı', 'þ': 'ş', 'ð': 'ğ', 'Ý': 'İ', 'Þ': 'Ş', 'Ð': 'Ğ' };
  function eskiAnsiDuzelt(metin) {
    var sayi = 0;
    var cikti = metin.replace(/[ýþðÝÞÐ]/g, function (h) { sayi++; return ANSI_HARITA[h]; });
    return { metin: cikti, sayi: sayi };
  }

  var VARLIKLAR = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü',
    gbreve: 'ğ', Gbreve: 'Ğ', scedil: 'ş', Scedil: 'Ş', imath: 'ı', inodot: 'ı', Idot: 'İ',
    acirc: 'â', Acirc: 'Â', icirc: 'î', Icirc: 'Î', ucirc: 'û', Ucirc: 'Û',
    euro: '€', copy: '©', reg: '®', deg: '°', laquo: '«', raquo: '»',
    ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…'
  };

  /** "&ccedil;" ve "&#305;" gibi HTML varlıklarını karaktere çevirir. */
  function htmlVarlikCoz(metin) {
    var sayi = 0;
    var cikti = metin.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[A-Za-z]{2,8});/g, function (tum, govde) {
      var kod = -1;
      if (govde[0] === '#') {
        kod = govde[1] === 'x' || govde[1] === 'X' ? parseInt(govde.slice(2), 16) : parseInt(govde.slice(1), 10);
        if (!(kod > 0 && kod <= 0x10FFFF) || (kod >= 0xD800 && kod <= 0xDFFF)) return tum;
        sayi++;
        return String.fromCodePoint(kod);
      }
      if (Object.prototype.hasOwnProperty.call(VARLIKLAR, govde)) {
        sayi++;
        return VARLIKLAR[govde];
      }
      return tum;
    });
    return { metin: cikti, sayi: sayi };
  }

  var VARSAYILAN_SECENEKLER = { mojibake: true, eskiAnsi: true, htmlVarlik: false };

  /**
   * Tüm düzeltmeleri sırayla uygular.
   * @returns {{ metin: string, rapor: { mojibake: number, eskiAnsi: number, htmlVarlik: number, toplam: number } }}
   */
  function duzelt(metin, secenekler) {
    var s = Object.assign({}, VARSAYILAN_SECENEKLER, secenekler || {});
    var rapor = { mojibake: 0, eskiAnsi: 0, htmlVarlik: 0, toplam: 0 };
    var sonuc;
    metin = String(metin == null ? '' : metin);

    if (s.htmlVarlik) { sonuc = htmlVarlikCoz(metin); metin = sonuc.metin; rapor.htmlVarlik = sonuc.sayi; }
    if (s.mojibake) { sonuc = mojibakeDuzelt(metin); metin = sonuc.metin; rapor.mojibake = sonuc.sayi; }
    if (s.eskiAnsi) { sonuc = eskiAnsiDuzelt(metin); metin = sonuc.metin; rapor.eskiAnsi = sonuc.sayi; }

    rapor.toplam = rapor.mojibake + rapor.eskiAnsi + rapor.htmlVarlik;
    return { metin: metin, rapor: rapor };
  }

  /* ------------------------------------------------------------------
   * Dosya baytlarını çözme (kodlama tespiti)
   * ------------------------------------------------------------------ */
  function baytlariCoz(baytlar) {
    var b = baytlar instanceof Uint8Array ? baytlar : new Uint8Array(baytlar);
    if (b.length >= 3 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) {
      return { kodlama: 'UTF-8 (BOM)', metin: new TextDecoder('utf-8').decode(b.subarray(3)) };
    }
    if (b.length >= 2 && b[0] === 0xFF && b[1] === 0xFE) {
      return { kodlama: 'UTF-16 LE', metin: new TextDecoder('utf-16le').decode(b.subarray(2)) };
    }
    if (b.length >= 2 && b[0] === 0xFE && b[1] === 0xFF) {
      return { kodlama: 'UTF-16 BE', metin: new TextDecoder('utf-16be').decode(b.subarray(2)) };
    }
    try {
      return { kodlama: 'UTF-8', metin: new TextDecoder('utf-8', { fatal: true }).decode(b) };
    } catch (e) {
      return { kodlama: 'Windows-1254 (Türkçe ANSI)', metin: new TextDecoder('windows-1254').decode(b) };
    }
  }

  /** Metni UTF-8 baytlarına çevirir; Excel'in Türkçe karakterleri doğru açması için isteğe bağlı BOM ekler. */
  function utf8Baytlari(metin, bomEkle) {
    var govde = new TextEncoder().encode(metin);
    if (!bomEkle) return govde;
    var sonuc = new Uint8Array(govde.length + 3);
    sonuc.set([0xEF, 0xBB, 0xBF], 0);
    sonuc.set(govde, 3);
    return sonuc;
  }

  /* ------------------------------------------------------------------
   * Türkçe büyük/küçük harf ve ASCII dönüşümleri
   * ------------------------------------------------------------------ */
  function buyukHarf(metin) {
    return String(metin).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
  }

  function kucukHarf(metin) {
    return String(metin).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  }

  function baslikDuzeni(metin) {
    return kucukHarf(metin).replace(/(^|[\s\-–—(\/"“«])([^\s\-–—(\/"“«])/g, function (tum, once, harf) {
      return once + buyukHarf(harf);
    });
  }

  var ASCII_HARITA = {
    'ç': 'c', 'Ç': 'C', 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I', 'ö': 'o', 'Ö': 'O',
    'ş': 's', 'Ş': 'S', 'ü': 'u', 'Ü': 'U', 'â': 'a', 'Â': 'A', 'î': 'i', 'Î': 'I', 'û': 'u', 'Û': 'U'
  };

  /** SMS, eski sistemler ve dosya adları için: "Çağlar" -> "Caglar" */
  function asciiyeCevir(metin) {
    return String(metin).replace(/[çÇğĞıİöÖşŞüÜâÂîÎûÛ]/g, function (h) { return ASCII_HARITA[h]; });
  }

  /** Dosya adı / URL için: "Nöbet Listesi — Aralık 2026!" -> "nobet-listesi-aralik-2026" */
  function slug(metin) {
    return asciiyeCevir(kucukHarf(metin))
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  return {
    duzelt: duzelt,
    mojibakeDuzelt: mojibakeDuzelt,
    eskiAnsiDuzelt: eskiAnsiDuzelt,
    htmlVarlikCoz: htmlVarlikCoz,
    baytlariCoz: baytlariCoz,
    utf8Baytlari: utf8Baytlari,
    buyukHarf: buyukHarf,
    kucukHarf: kucukHarf,
    baslikDuzeni: baslikDuzeni,
    asciiyeCevir: asciiyeCevir,
    slug: slug
  };
});
