'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/duzeltici.js');

const PANGRAM = 'Pijamalı hasta yağız şoföre çabucak güvendi. PİJAMALI HASTA YAĞIZ ŞOFÖRE ÇABUCAK GÜVENDİ.';
const SEMBOLLER = 'Kâr “tırnak” – ‘tek’ — ₺100 … © 25°C € ™';

/** UTF-8 metni verilen kodlamayla yanlış okuyarak bozar (gerçek hayattaki hatanın aynısı). */
function boz(metin, kodlama) {
  const baytlar = Buffer.from(metin, 'utf8');
  if (kodlama === 'latin1') return baytlar.toString('latin1');
  return new TextDecoder(kodlama).decode(baytlar);
}

test('Windows-1252 ile bozulmuş metni geri getirir', () => {
  for (const ornek of [PANGRAM, SEMBOLLER]) {
    const sonuc = D.duzelt(boz(ornek, 'windows-1252'));
    assert.equal(sonuc.metin, ornek);
    assert.ok(sonuc.rapor.mojibake > 0);
  }
});

test('Windows-1254 (Türkçe Windows) ile bozulmuş metni geri getirir', () => {
  for (const ornek of [PANGRAM, SEMBOLLER]) {
    assert.equal(D.duzelt(boz(ornek, 'windows-1254')).metin, ornek);
  }
});

test('ISO-8859-1 (latin1) ile bozulmuş metni geri getirir', () => {
  assert.equal(D.duzelt(boz(PANGRAM, 'latin1')).metin, PANGRAM);
});

test('bilinen bozuk örnekler', () => {
  const ornekler = {
    'Ã§alÄ±ÅŸma': 'çalışma',
    'GÃ¼ncelleme': 'Güncelleme',
    'Ä°stanbul': 'İstanbul',
    'ÅžUBAT': 'ŞUBAT',
    'DaÄŸ': 'Dağ',
    'Ã–ÄžRENCÄ°': 'ÖĞRENCİ',
    'â€œMerhabaâ€\u009d': '“Merhaba”',
    'ðŸ˜€ gÃ¼lÃ¼mse': '😀 gülümse'
  };
  for (const [bozuk, dogru] of Object.entries(ornekler)) {
    assert.equal(D.duzelt(bozuk).metin, dogru, bozuk);
  }
});

test('iki kez bozulmuş metni de düzeltir', () => {
  for (const kodlama of ['windows-1252', 'windows-1254', 'latin1']) {
    const ikiKez = boz(boz('çalışma ağacı “Ş”', kodlama), kodlama);
    assert.equal(D.duzelt(ikiKez).metin, 'çalışma ağacı “Ş”', kodlama);
  }
});

test('düzgün Türkçe metne dokunmaz', () => {
  const metinler = [
    PANGRAM,
    SEMBOLLER,
    'GENÇ’İN Ç“ Ş° İ\u00A0x Ğ± — çok güzel',
    'hâlâ kâğıt Âdem',
    'C:\\Kullanıcılar\\Çağlar\\Masaüstü',
    'Café crème, naïve, Ærø, São Paulo'
  ];
  for (const m of metinler) {
    const sonuc = D.duzelt(m, { eskiAnsi: false });
    assert.equal(sonuc.metin, m, m);
    assert.equal(sonuc.rapor.toplam, 0, m);
  }
});

test('eski Windows (ý þ ð) karakterlerini düzeltir', () => {
  const sonuc = D.duzelt('Ýstanbul\'da þiþli daðýnýk ÞUBAT ÐÜL');
  assert.equal(sonuc.metin, 'İstanbul\'da şişli dağınık ŞUBAT ĞÜL');
  assert.equal(sonuc.rapor.eskiAnsi, 8);
  assert.equal(D.duzelt('þiþli', { eskiAnsi: false }).metin, 'þiþli');
});

test('HTML varlıklarını yalnızca istenirse çözer', () => {
  const html = 'G&uuml;ne&scedil;li &#305;&#x131;k &amp; &ccedil;i&ccedil;ek &bilinmeyen; &#0;';
  assert.equal(D.duzelt(html).metin, html);
  const sonuc = D.duzelt(html, { htmlVarlik: true });
  assert.equal(sonuc.metin, 'Güneşli ıık & çiçek &bilinmeyen; &#0;');
  assert.equal(sonuc.rapor.htmlVarlik, 7);
});

test('baytlariCoz kodlamayı tespit eder', () => {
  const utf8 = Buffer.from('çalışma', 'utf8');
  assert.deepEqual(D.baytlariCoz(utf8), { kodlama: 'UTF-8', metin: 'çalışma' });

  const bom = Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), utf8]);
  assert.deepEqual(D.baytlariCoz(bom), { kodlama: 'UTF-8 (BOM)', metin: 'çalışma' });

  const ansi = Uint8Array.from([0xE7, 0x61, 0x6C, 0xFD, 0xFE, 0x6D, 0x61, 0x20, 0xD0, 0xDD, 0xDE]);
  assert.deepEqual(D.baytlariCoz(ansi), { kodlama: 'Windows-1254 (Türkçe ANSI)', metin: 'çalışma ĞİŞ' });

  const utf16 = Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('ığ', 'utf16le')]);
  assert.equal(D.baytlariCoz(utf16).metin, 'ığ');
});

test('utf8Baytlari Excel için BOM ekler', () => {
  const b = D.utf8Baytlari('ş', true);
  assert.deepEqual(Array.from(b), [0xEF, 0xBB, 0xBF, 0xC5, 0x9F]);
  assert.deepEqual(Array.from(D.utf8Baytlari('ş', false)), [0xC5, 0x9F]);
});

test('Türkçe büyük/küçük harf dönüşümü', () => {
  assert.equal(D.buyukHarf('istanbul ılık iğne'), 'İSTANBUL ILIK İĞNE');
  assert.equal(D.kucukHarf('IŞIK İNCE DİYARBAKIR'), 'ışık ince diyarbakır');
  assert.equal(D.baslikDuzeni('AHMET IŞIK - iç hastalıkları (DAHİLİYE)'), 'Ahmet Işık - İç Hastalıkları (Dahiliye)');
  assert.equal(D.baslikDuzeni("ali'nin İLAÇLARI"), "Ali'nin İlaçları");
});

test('ASCII ve dosya adı dönüşümü', () => {
  assert.equal(D.asciiyeCevir('Çağlar Şükrü Iğdır İzmir kâr'), 'Caglar Sukru Igdir Izmir kar');
  assert.equal(D.slug('Nöbet Listesi — Aralık 2026!'), 'nobet-listesi-aralik-2026');
  assert.equal(D.slug('  ÇOCUK SAĞLIĞI / Poliklinik  '), 'cocuk-sagligi-poliklinik');
});

test('boş ve tanımsız girdiler', () => {
  assert.deepEqual(D.duzelt('').rapor, { mojibake: 0, eskiAnsi: 0, htmlVarlik: 0, toplam: 0 });
  assert.equal(D.duzelt(null).metin, '');
});
