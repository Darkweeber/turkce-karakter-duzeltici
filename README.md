# 🔤 Türkçe Karakter Düzeltici

[![CI](https://github.com/Darkweeber/turkce-karakter-duzeltici/actions/workflows/ci.yml/badge.svg)](https://github.com/Darkweeber/turkce-karakter-duzeltici/actions/workflows/ci.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Gizlilik](https://img.shields.io/badge/veriler-tarayıcıdan%20çıkmaz-brightgreen)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-green.svg)](LICENSE)

`GÃ¼ncel hasta listesi` → `Güncel hasta listesi`

HBYS raporları, Excel'de açılan CSV'ler ve eski veritabanlarından gelen **bozuk Türkçe karakterleri** tek tıkla düzelten araç.
Her şey tarayıcıda çalışır; hasta listesi gibi hassas veriler hiçbir sunucuya gönderilmez.

**🔗 Kullan:** https://darkweeber.github.io/turkce-karakter-duzeltici/

![Ekran görüntüsü](docs/ekran.png)

## ✨ Neleri düzeltir?

| Bozuk görünüm | Nedeni | Sonuç |
|---------------|--------|-------|
| `Ã§alÄ±ÅŸma`, `Ä°stanbul`, `â€œtÄ±rnakâ€` | UTF-8 metin Windows-1254/1252 (ANSI) olarak açılmış | `çalışma`, `İstanbul`, `“tırnak”` |
| `ÃƒÂ§` | Aynı hata iki kez yapılmış | `ç` |
| `Ýstanbul þiþli dað` | Türkçe Windows (1254) metni Batı Avrupa (1252) olarak okunmuş | `İstanbul şişli dağ` |
| `&ccedil;i&ccedil;ek`, `&#305;` | HTML varlıkları (isteğe bağlı) | `çiçek`, `ı` |
| `â‚º`, `ðŸ˜€` | Para birimi, emoji | `₺`, `😀` |

**Dosya modu:** `.csv`, `.txt`, `.sql`, `.json`… yükleyin; kodlama (UTF-8 / UTF-8 BOM / UTF-16 / Windows-1254) otomatik algılanır,
düzeltilen dosya UTF-8 olarak indirilir. **Excel için BOM** seçeneğiyle CSV'ler Excel'de Türkçe karakterleriyle açılır.

**Ek araçlar:** Türkçe kurallara uygun `BÜYÜK HARF` / `küçük harf` / `Başlık Düzeni` (i→İ, ı→I),
SMS ve eski sistemler için `ASCII` (`Çağlar` → `Caglar`) ve `dosya-adi` biçimi.

## 🛡️ Yanlış düzeltmeye karşı

Düzgün metne dokunmamak için yalnızca **geçerli bir UTF-8 dizisi** oluşturan ve sonucu gerçekçi bir karaktere
(Türkçe/Latin harfler, tırnak ve tireler, ₺ €, emoji) karşılık gelen bozulmalar düzeltilir.
`GENÇ’İN`, `hâlâ`, `Café` gibi metinler olduğu gibi kalır; bu durumlar birim testleriyle güvence altındadır.

> `�` ya da `?` olmuş karakterler metinden geri getirilemez — asıl dosyayı **Dosya** sekmesinden yükleyin.

## 🧩 Kendi projenizde kullanmak

`js/duzeltici.js` bağımlılıksızdır; tarayıcıda `window.Duzeltici`, Node.js'te `require()` ile kullanılır:

```js
const D = require('./js/duzeltici.js');

D.duzelt('GÃ¼ncel Ä°laÃ§ listesi').metin;   // 'Güncel İlaç listesi'
D.duzelt('Ýstanbul').rapor;                 // { mojibake: 0, eskiAnsi: 1, htmlVarlik: 0, toplam: 1 }
D.baytlariCoz(dosyaBaytlari);               // { kodlama: 'Windows-1254 (Türkçe ANSI)', metin: '…' }
D.buyukHarf('istanbul');                    // 'İSTANBUL'
D.slug('Nöbet Listesi — Aralık 2026');      // 'nobet-listesi-aralik-2026'
```

## 🧪 Geliştirme

```bash
npm test     # node:test ile birim testleri (bağımlılık yok)
npm start    # http://localhost:8080
```

## 📄 Lisans

[MIT](LICENSE) © Berat Çağlar
