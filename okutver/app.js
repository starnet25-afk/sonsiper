// OkutVer: kartlar yalnız bu telefonda durur (localStorage).
const A = window.Android || { appVersion: () => 'deneme', ready() { }, checkNow() { gunYok(); }, reload() { }, apkKur() { }, apkIndir() { }, paylas: m => { window.sonPaylas = m; }, resim: (b, m) => { window.sonResim = b; }, kopyala: m => { window.sonKopya = m; }, parlak() { } };
const RENK = ['#0b5345', '#1c3f8c', '#8c1d3f', '#5b2a86', '#8a4b08', '#2d3436'];
const wifiKac = t => t.replace(/[\\;,:"]/g, '\\$&'), ilk = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
/* Türler. alan: [ad, etiket, açıklama, giriş özellikleri, zorunlu mu, denetim → hata yazısı]. ust/alt: karttaki iki satır.
   qr: QR'ın içeriği; duz: internetsiz hali (varsa anahtar çıkar); yazi: "Gönder" ile giden; kopya: [düğme, metin] */
const TUR = {
  iban: { ad: 'IBAN', ac: 'Kopyalanacak hesap, istersen tutar', cz: '<path d="M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
    alan: [['iban', 'IBAN', '', 'autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="TR.. .... .... .... .... .... .."', 1, v => ibanHata(ibanDuz(v))], ['ad', 'Ad soyad ya da firma adı', 'Bankadaki hesap adıyla aynı olsun.', 'maxlength="80" autocapitalize="words"', 1], ['tel', 'Telefon', '', 'type="tel" maxlength="20"']],
    ust: k => k.ad, alt: k => ibanBol(k.iban), yan: k => banka(k.iban), qr: k => SITE + '#' + paketle(1, k), duz: duzYazi, yazi: k => duzYazi(k) + '\n\nKopyalamak için: ' + TUR.iban.qr(k), kopya: k => ['IBAN\'ı kopyala', k.iban] },
  link: { ad: 'Link', ac: 'Site, Instagram, video', cz: '<path d="M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1-1"/>',
    alan: [['url', 'Link', 'Yapıştırabilir ya da başka uygulamada Paylaş\'a basıp OkutVer\'i seçebilirsin.', 'type="url" inputmode="url" maxlength="1500" autocapitalize="none" placeholder="instagram.com/…"', 1, v => urlDuz(v) ? '' : 'Bu bir link gibi görünmüyor. Örnek: instagram.com/adim']],
    ust: k => new URL(k.url).hostname.replace(/^www\./, ''), alt: k => k.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), qr: k => k.url, yazi: k => k.url, kopya: k => ['Linki kopyala', k.url] },
  kisi: { ad: 'Kartvizit', ac: 'Bütün bilgilerin tek QR\'da', cz: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c1-2 5-2 6 0M15 10h3M15 14h3"/>',
    alan: [['ad', 'Ad soyad', '', 'maxlength="60" autocapitalize="words"', 1], ['unvan', 'İş ya da firma', '', 'maxlength="60"'], ['tel', 'Telefon', '', 'type="tel" maxlength="20"', 0, v => telDuz(v) ? '' : 'Numarayı 05xx xxx xx xx gibi yaz.'], ['wa', 'WhatsApp numarası', '', 'type="tel" maxlength="20"', 0, v => telDuz(v) ? '' : 'Numarayı 05xx xxx xx xx gibi yaz.'], ['eposta', 'E-posta', '', 'type="email" maxlength="80" autocapitalize="none"', 0, v => /^\S+@\S+\.\S+$/.test(v) ? '' : 'E-posta eksik görünüyor.'], ['insta', 'Instagram', '', 'maxlength="80" autocapitalize="none" placeholder="kullanıcı adı"', 0, v => instaDuz(v) ? '' : 'Yalnız kullanıcı adını yaz.'], ['site', 'Web sitesi', '', 'inputmode="url" maxlength="200" autocapitalize="none"', 0, v => urlDuz(v) ? '' : 'Adres eksik görünüyor. Örnek: firmam.com'], ['adres', 'Adres', '', 'maxlength="160"'], ['iban', 'IBAN', '', 'autocapitalize="characters" autocomplete="off" spellcheck="false"', 0, v => ibanHata(ibanDuz(v))]],
    ust: k => k.ad, alt: k => k.unvan || k.tel || k.eposta || 'Kartvizit', qr: k => SITE + '#' + paketle(2, k), duz: vcard, yazi: k => [k.ad, k.unvan, k.tel].filter(Boolean).join('\n') + '\n\nKartvizitim: ' + TUR.kisi.qr(k), kopya: k => ['Linki kopyala', TUR.kisi.qr(k)] },
  wifi: { ad: 'Wi-Fi', ac: 'Okutan şifresiz bağlanır', cz: '<path d="M2 9c6-5 14-5 20 0M5.500 13c4-3 9-3 13 0M9 16.500c2-1.500 4-1.500 6 0M12 20h.01"/>',
    alan: [['ag', 'Ağın adı', 'Büyük küçük harfine kadar aynı yaz.', 'maxlength="32" autocapitalize="none" autocomplete="off" spellcheck="false"', 1], ['sifre', 'Şifre', 'Ağ şifresizse boş bırak.', 'maxlength="63" autocapitalize="none" autocomplete="off" spellcheck="false"', 0, v => v.length < 8 ? 'Wi-Fi şifresi en az 8 karakter olur.' : '']],
    ust: k => k.ag, alt: () => 'Wi-Fi ağı', qr: k => `WIFI:T:${k.sifre ? 'WPA' : 'nopass'};S:${wifiKac(k.ag)};${k.sifre ? `P:${wifiKac(k.sifre)};` : ''};`, yazi: k => `Wi-Fi: ${k.ag}` + (k.sifre ? `\nŞifre: ${k.sifre}` : ''), kopya: k => k.sifre ? ['Şifreyi kopyala', k.sifre] : ['Ağın adını kopyala', k.ag] },
  wa: { ad: 'WhatsApp', ac: 'Sana yazılacak sohbet açılır', cz: '<path d="M4 20l1.500-4A8 8 0 1 1 9 19zM9 10h6M9 13h4"/>',
    alan: [['tel', 'WhatsApp numaran', '', 'type="tel" maxlength="20"', 1, v => telDuz(v) ? '' : 'Numarayı 05xx xxx xx xx gibi yaz.'], ['mesaj', 'Hazır mesaj', 'Okutan kişinin yazma alanına gelir, göndermek ona kalır.', 'maxlength="200" placeholder="Merhaba, sipariş vermek istiyorum"']],
    ust: k => k.tel, alt: k => k.mesaj || 'WhatsApp sohbeti', qr: k => 'https://wa.me/' + telDuz(k.tel) + (k.mesaj ? '?text=' + encodeURIComponent(k.mesaj) : ''), yazi: k => TUR.wa.qr(k), kopya: k => ['Linki kopyala', TUR.wa.qr(k)] },
  konum: { ad: 'Konum', ac: 'Okutunca harita açılır', cz: '<path d="M12 21c5-6 7-8 7-11a7 7 0 0 0-14 0c0 3 2 5 7 11z"/><circle cx="12" cy="10" r="2.500"/>',
    alan: [['yer', 'Adres ya da harita linki', '', 'maxlength="500"', 1]],
    ust: k => k.baslik || 'Konum', alt: k => k.yer, qr: k => /^https?:\/\//i.test(k.yer) && urlDuz(k.yer) || harita(k.yer), yazi: k => TUR.konum.qr(k), kopya: k => ['Linki kopyala', TUR.konum.qr(k)] },
  yazi: { ad: 'Yazı', ac: 'Adres, not, sipariş', cz: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
    alan: [['yazi', 'Yazı', 'En çok 600 harf.', 'maxlength="600" rows="6"', 1]],
    ust: k => ilk(k.yazi.split('\n')[0], 40), alt: () => 'Yazı', qr: k => SITE + '#' + paketle(3, k), duz: k => k.yazi, yazi: k => k.yazi, kopya: k => ['Yazıyı kopyala', k.yazi] }
};
const simge = t => `<svg class="s" viewBox="0 0 24 24" aria-hidden="true">${TUR[t].cz}</svg>`;
let L = []; try { L = (JSON.parse(localStorage.getItem('kartlar')) || []).filter(k => TUR[k.tur]); } catch { }
let yer = 'liste', kart = null, taslak = null, denetledi = false, duz = false, ek = {};
const sakla = () => localStorage.setItem('kartlar', JSON.stringify(L)), kayitli = () => L.some(k => k.id === kart.id);
const ust = (b, geri, sag = '') => $('ust').innerHTML = (geri ? '<button data-a="geri">Geri</button>' : '') + `<b>${esc(b)}</b>` + sag;

function ciz() {
  $('alt').innerHTML = yer === 'liste' ? `Designed ByNoKTa<br><button data-a="denetle">Sürüm ${esc(A.appVersion())}, güncellemeyi denetle</button>` : '';
  A.parlak(yer === 'qr'); ({ liste, form, qr })[yer](); scrollTo(0, 0);
}
const turler = () => `<div class="tur">${Object.keys(TUR).map(t => `<button data-a="yeni" data-t="${t}">${simge(t)}<b>${TUR[t].ad}</b><small>${TUR[t].ac}</small></button>`).join('')}</div>`;
function liste() {
  ust('OkutVer');
  $('ekran').innerHTML = L.length ? L.map(k => { const t = TUR[k.tur]; return `<button class="bk" style="--r:${RENK[k.renk] || RENK[0]}" data-a="ac" data-i="${k.id}"><small>${simge(k.tur)}<span class="tek">${esc(k.baslik || t.ad)}</span><span class="yer">${esc(t.yan ? t.yan(k) : '')}</span></small><strong>${esc(t.ust(k))}</strong><span class="tek">${esc(t.alt(k))}</span></button>`; }).join('') + '<button class="ana" data-a="ekle">Yeni QR yap</button><p class="sol">QR\'ı göstermek için karta dokun.</p>'
    : `<h1>Neyi QR yapalım?</h1><p>Bir kez yaz. Karşındaki kişi kamerasını QR'a tutunca bilgi onun telefonunda açılır, uygulama kurması gerekmez.</p>${turler()}<p class="sol">Yazdıkların yalnız bu telefonda saklanır.</p>`;
}
function form() {
  const t = TUR[taslak.tur]; ust((taslak.id ? 'Düzenle: ' : 'Yeni: ') + t.ad, true);
  $('ekran').innerHTML = `<form class="kart" id="f" novalidate>${t.alan.map(([a, e, ac, oz, z]) => `<label>${e}${z ? '' : ' (istersen)'}${a === 'yazi' ? `<textarea id="yazi" ${oz}>${esc(taslak.yazi)}</textarea>` : `<input id="${a}" ${oz} value="${esc(a === 'iban' ? ibanBol(taslak.iban || '') : taslak[a])}">`}<small id="${a}B">${ac}</small></label>`).join('')}
${taslak.tur === 'konum' ? '<button type="button" class="hafif" data-a="burada">Şu an bulunduğum yeri kullan</button>' : ''}
<label>Kartın adı (istersen)<input id="baslik" maxlength="24" placeholder="Ev, Dükkân" value="${esc(taslak.baslik)}"><small>Listede bulman için.</small></label>
<div class="renk" role="radiogroup" aria-label="Kart rengi">${RENK.map((r, i) => `<button type="button" role="radio" aria-checked="${i === taslak.renk}" aria-label="Renk ${i + 1}" style="--r:${r}" data-a="renk" data-i="${i}"></button>`).join('')}</div>
<button class="ana">Kaydet ve QR'ı göster</button></form>`;
  $('f').onsubmit = e => { e.preventDefault(); kaydet(); };
  for (const [d, , ac] of t.alan) if (d !== 'iban') $(d).oninput = () => not(d, ac);
  if ($('iban')) {
    $('iban').oninput = e => { // TR elle yazılmasa da olur; boşluklar kendiliğinden gelir
      const g = e.target, son = g.selectionStart === g.value.length, sil = (e.inputType || '').startsWith('delete'); let d = ibanDuz(g.value);
      if (/^\d/.test(d)) d = 'TR' + d; d = d.slice(0, 26); if (!sil && son) g.value = ibanBol(d); ibanBak(false);
    };
    $('iban').onblur = () => ibanBak(true); ibanBak(false);
  }
}
function ibanBak(kesin) {
  const d = ibanDuz($('iban').value), h = ibanHata(d), goster = d && h && (kesin || d.length >= 26);
  not('iban', goster ? h : d && !h ? 'IBAN doğru' + (banka(d) ? ': ' + banka(d) : '') : 'Bankanın uygulamasından kopyalayıp yapıştırabilirsin.', goster);
}
function not(a, m, hata) { $(a + 'B').className = hata ? 'hata' : ''; $(a + 'B').textContent = m; }
function kaydet() {
  const k = { id: taslak.id || Date.now().toString(36), tur: taslak.tur, renk: taslak.renk, baslik: $('baslik').value.trim() }; let hatali;
  for (const [a, e, ac, , z, bak] of TUR[k.tur].alan) {
    let v = $(a).value; if (a === 'yazi') v = v.trim(); else if (a !== 'sifre' && a !== 'ag') v = v.replace(/\s+/g, ' ').trim(); if (a === 'iban') v = ibanDuz(v);
    const h = !v ? z ? 'Burayı doldurman gerekiyor.' : '' : bak ? bak(v) : ''; if (h) { not(a, h, true); hatali ??= a; } else if (a !== 'iban') not(a, ac);
    if (a === 'url') v = urlDuz(v); if (a === 'insta') v = instaDuz(v); k[a] = v;
  }
  if (hatali) { $(hatali).focus(); return; }
  const n = L.findIndex(x => x.id === k.id); if (n < 0) L.push(k); else L[n] = k; sakla(); goster(k);
}
function goster(k) { kart = k; ek = {}; duz = false; yer = 'qr'; ciz(); }
const veri = () => ({ ...kart, ...ek }), T = () => TUR[kart.tur], icerik = () => duz && T().duz ? T().duz(veri()) : T().qr(veri());
function qr() {
  const t = T(), k = kayitli(); ust(kart.baslik || t.ad, true, k ? '<button data-a="duzenle">Düzenle</button>' : '');
  $('ekran').innerHTML = `<div class="qr"><canvas id="c" role="img" aria-label="${t.ad} QR kodu"></canvas><b>${esc(t.ust(kart))}</b><span>${esc(ilk(t.alt(kart), 90))}</span><span id="ozet"></span></div>
${k ? '' : '<button class="ana" data-a="tut">Listeme kaydet</button>'}<div class="iki"><button class="${k ? 'ana' : 'hafif'}" data-a="gonder">Gönder</button><button class="hafif" data-a="resim">QR resmini gönder</button><button class="hafif" data-a="kopya">${esc(t.kopya(kart)[0])}</button></div>
${kart.tur === 'iban' ? '<div class="kart"><h2>Bu seferlik ekle</h2><label>Tutar (TL)<input id="tutar" inputmode="decimal" maxlength="14" placeholder="1.250,50"><small id="tutarB"></small></label><label>Açıklama<input id="not" maxlength="100" placeholder="Aralık kirası"></label></div>' : ''}
${t.duz ? `<div class="kart"><div class="sat"><div><b id="duzE">İnternetsiz QR</b><p class="sol">${kart.tur === 'kisi' ? 'Açıksa QR doğrudan rehber kartı olur.' : 'Açıksa bilgiler düz yazı olarak çıkar.'} Karşı tarafta internet yoksa kullan.</p></div><button class="ac" role="switch" aria-labelledby="duzE" aria-checked="${duz}" data-a="duz"></button></div></div>` : ''}
${k ? '<button class="hafif kirmizi" data-a="sil">Bu kartı sil</button>' : ''}`;
  if (kart.tur === 'iban') {
    $('tutar').oninput = () => { const n = tutarOku($('tutar').value); ek.tutar = n || 0; not('tutar', n === null ? 'Tutarı 1250 ya da 1.250,50 gibi yaz.' : '', true); qrCiz(); };
    $('not').oninput = () => { ek.not = $('not').value.trim(); qrCiz(); };
  }
  qrCiz();
}
/** Kenarında 4 karelik boşlukla QR çizer */
function qrBas(x, yazi, sol, y, en) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; const q = qrcode(0, yazi.length > 400 ? 'L' : 'M'); q.addData(yazi); q.make(); const n = q.getModuleCount(), b = Math.floor(en / (n + 8)), p = Math.floor((en - b * n) / 2);
  x.fillStyle = '#fff'; x.fillRect(sol, y, en, en); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(sol + p + c * b, y + p + r * b, b, b);
}
const ozet = () => [ek.tutar ? tutarYaz(ek.tutar) + ' TL' : '', ek.not].filter(Boolean).join(', ');
function qrCiz() { const c = $('c'); c.width = c.height = 990; qrBas(c.getContext('2d'), icerik(), 0, 0, 990); $('ozet').textContent = ozet(); }
async function resimYap() {
  await document.fonts.load('900 60px Overpass', 'Aış'); await document.fonts.load('400 40px Overpass', 'Aış');
  const t = T(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1440; x.fillStyle = RENK[kart.renk] || RENK[0]; x.fillRect(0, 0, 1080, 1440);
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(60, 60, 960, 1240, 48); x.fill(); qrBas(x, icerik(), 120, 90, 840); x.textAlign = 'center'; x.fillStyle = '#10231e';
  const yaz = (m, y, boy, kal) => { do x.font = `${kal} ${boy}px Overpass`; while (x.measureText(m).width > 880 && --boy > 26); while (x.measureText(m).width > 880) m = m.slice(0, -2) + '…'; x.fillText(m, 540, y); };
  yaz(t.ust(kart), 1000, 60, 900); yaz(t.alt(kart), 1072, 44, 700); yaz([t.yan ? t.yan(kart) : '', ozet()].filter(Boolean).join(', '), 1138, 40, 400);
  yaz('Telefon kamerasıyla okut', 1240, 36, 400); x.fillStyle = '#fff'; yaz('Designed ByNoKTa', 1384, 34, 700); return c.toDataURL('image/png').split(',')[1];
}
const sayfa = h => { $('kat').innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; $('kat').className = 'a'; $('kat').querySelector('button')?.focus({ focusVisible: false }); }, kapat = () => { $('kat').className = ''; $('kat').innerHTML = ''; };
const IS = {
  ekle: () => sayfa('<h2>Neyi QR yapalım?</h2>' + turler()), yeni: b => { kapat(); taslak = { tur: b.dataset.t, renk: L.length % RENK.length }; yer = 'form'; ciz(); }, ac: b => goster(L.find(k => k.id === b.dataset.i)),
  duzenle: () => { taslak = { ...kart }; yer = 'form'; ciz(); }, geri: () => geri(), renk: b => { taslak.renk = +b.dataset.i; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b)); },
  burada: () => { not('yer', 'Konum alınıyor'); navigator.geolocation.getCurrentPosition(p => { if (!$('yer')) return; $('yer').value = p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6); not('yer', 'Konum alındı.'); }, () => { if ($('yer')) not('yer', 'Konum alınamadı. Telefonun konumunu açıp izin ver ya da adresi yaz.', true); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 }); },
  tut: () => { L.push(kart); sakla(); ciz(); bildir('Listene kaydedildi'); }, gonder: () => A.paylas(T().yazi(veri())), resim: async () => A.resim(await resimYap(), kart.tur === 'wifi' ? '' : T().yazi(veri())), kopya: () => { A.kopyala(T().kopya(veri())[1]); bildir('Kopyalandı'); },
  duz: b => { duz = !duz; b.setAttribute('aria-checked', duz); qrCiz(); },
  sil: () => sayfa(`<h2>Kart silinsin mi?</h2><p>${esc(kart.baslik || T().ad)}: ${esc(T().ust(kart))}</p><button class="ana" data-a="kapat">Vazgeç</button><button class="hafif kirmizi" data-a="silKesin">Kartı sil</button>`), silKesin: () => { L = L.filter(k => k.id !== kart.id); sakla(); kapat(); yer = 'liste'; ciz(); bildir('Kart silindi'); },
  kapat, denetle: () => { denetledi = true; bildir('Denetleniyor'); A.checkNow(); }, yenile: () => A.reload(), apk: () => A.apkKur(), apkTar: () => { kapat(); A.apkIndir(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) IS[b.dataset.a](b); else if (e.target === $('kat')) kapat(); });
function geri() { yer = yer === 'form' && taslak.id ? 'qr' : 'liste'; ciz(); }
window.geriTus = () => { if ($('kat').className) { kapat(); return true; } if (yer !== 'liste') { geri(); return true; } return false; };
/** Başka uygulamada Paylaş → OkutVer: içinde link varsa link, yoksa yazı QR'ı hemen çıkar; istenirse kaydedilir */
window.paylasim = m => { const u = (m.match(/https?:\/\/[^\s<>"]+/i) || [])[0], url = u && u.length <= 1500 && urlDuz(u), o = { id: Date.now().toString(36), renk: L.length % RENK.length, baslik: '' }; kapat(); m = m.trim(); if (!url && m.length > 600) bildir('Yazı uzundu, ilk 600 harfi alındı'); goster(url ? { ...o, tur: 'link', url } : { ...o, tur: 'yazi', yazi: m.slice(0, 600) || ' ' }); };
// Güncelleme: uygulama her açılışta kendisi bakar, yeni sürüm varsa bu pencereler çıkar
window.gunHazir = v => sayfa(`<h2>Yeni sürüm hazır</h2><p>OkutVer ${esc(v)} indirildi. Kartların olduğu gibi kalır.</p><button class="ana" data-a="yenile">Şimdi güncelle</button><button class="hafif" data-a="kapat">Sonra</button>`);
window.gunApk = v => sayfa(`<h2>Yeni sürüm hazır</h2><p>OkutVer ${esc(v)} kurulmaya hazır. Kartların olduğu gibi kalır.</p><button class="ana" data-a="apk">Şimdi kur</button><button class="hafif" data-a="kapat">Sonra</button>`);
window.gunYok = () => { if (denetledi) bildir('En yeni sürümü kullanıyorsun'); denetledi = false; };
window.gunHata = () => { if (denetledi) bildir('Denetlenemedi, internetini kontrol et'); denetledi = false; };
window.apkIzin = () => sayfa('<h2>Yükleme izni</h2><p>Açılan ekranda OkutVer için anahtarı aç, sonra geri dön. Kurulum kendisi sürer.</p>'); window.apkKuruluyor = () => sayfa('<h2>Kuruluyor</h2><p>Telefon sorarsa Güncelle\'ye dokun.</p>');
window.apkHata = m => sayfa(`<h2>Güncelleme kurulmadı</h2><p>${m && m !== 'izin' ? esc(m) : 'Yükleme izni açılmadı ya da pencere kapandı. Yeniden dene, izin ekranı çıkarsa anahtarı açıp geri dön.'}</p><button class="ana" data-a="apk">Yeniden dene</button><button class="hafif" data-a="apkTar">Tarayıcıdan indirip kur</button><button class="hafif" data-a="kapat">Sonra</button>`);
window.resimHata = () => bildir('Resim hazırlanamadı, yeniden dene');
ciz(); A.ready();
