// QR okutulunca açılan sayfa: bilgiler adresin # bölümünden okunur, hiçbir yere gönderilmez.
let k;
async function kopyala(m, ad) {
  let ok = true;
  try { await navigator.clipboard.writeText(m); }
  catch { const t = document.createElement('textarea'); t.value = m; t.readOnly = true; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  bildir(ok ? ad + ' kopyalandı' : 'Kopyalanamadı, basılı tutup seç');
}
const satir = (ad, deger, a) => deger ? `<div class="al"><div><small>${ad}</small><b>${esc(deger)}</b></div><button class="hafif" data-k="${a}" aria-label="${ad} kopyala">Kopyala</button></div>` : '';
const git = (ad, deger, dugme, u) => deger && u ? `<div class="al"><div><small>${ad}</small><b>${esc(deger)}</b></div><a class="hafif" rel="noreferrer" href="${esc(u)}">${dugme}</a></div>` : '';
const SAYFA = {
  1: () => `<div class="kart"><div><p class="sol">Para gönderilecek hesap</p><h1>${esc(k.ad)}</h1><p>${esc(banka(k.iban))}</p></div><button class="ana" data-k="iban">IBAN'ı kopyala</button>
${satir('IBAN', ibanBol(k.iban), 'iban')}${satir('Ad', k.ad, 'ad')}${k.tutar ? satir('Tutar', tutarYaz(k.tutar) + ' TL', 'tutar') : ''}${satir('Açıklama', k.not, 'not')}${satir('Telefon', k.tel, 'tel')}</div>
<p class="not">Bankanın uygulamasını aç, IBAN'ı yapıştır. Göndermeden önce bankanın gösterdiği alıcı adını kontrol et.</p>`,
  2: () => `<div class="kart"><div><h1>${esc(k.ad)}</h1><p>${esc(k.unvan)}</p></div><button class="ana" data-r="1">Rehbere ekle</button>
${git('Telefon', k.tel, 'Ara', telDuz(k.tel) && 'tel:+' + telDuz(k.tel))}${git('WhatsApp', k.wa, 'Yaz', telDuz(k.wa) && 'https://wa.me/' + telDuz(k.wa))}${git('E-posta', k.eposta, 'Gönder', 'mailto:' + encodeURIComponent(k.eposta).replace('%40', '@'))}${git('Instagram', k.insta && '@' + k.insta, 'Aç', instaDuz(k.insta) && 'https://www.instagram.com/' + instaDuz(k.insta))}${git('Web sitesi', k.site, 'Aç', urlDuz(k.site))}${git('Adres', k.adres, 'Harita', harita(k.adres))}${satir('IBAN', k.iban && ibanBol(k.iban), 'iban')}</div>`,
  3: () => `<div class="kart"><p class="metin">${esc(k.yazi)}</p><button class="ana" data-k="yazi">Yazıyı kopyala</button></div>`
};
function ciz() {
  const h = location.hash.slice(1); k = coz(h);
  $('ekran').innerHTML = k ? SAYFA[k.t]()
    : h ? '<div class="kart"><h1>Bu QR okunamadı</h1><p>Bilgiler eksik ya da bozuk gelmiş. Karşındaki kişiden QR\'ı yeniden göstermesini iste.</p></div>'
      : '<div class="kart"><h1>Bilgilerini QR ile ver</h1><p>IBAN, link, kartvizit, Wi-Fi ya da konum. Bir kez yaz, karşındaki kişi kamerasıyla okutsun.</p><a class="ana" href="OkutVer.apk">Android uygulamasını indir</a></div>';
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-r]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([vcard(k)], { type: 'text/vcard;charset=utf-8' })); a.download = 'kisi.vcf'; a.click(); bildir('Gelen dosyaya dokunup kişiyi kaydet'); return; }
  const b = e.target.closest('[data-k]'); if (!b) return; const a = b.dataset.k; kopyala(a === 'tutar' ? String(k.tutar).replace('.', ',') : k[a], { iban: 'IBAN', ad: 'Ad', tutar: 'Tutar', not: 'Açıklama', tel: 'Telefon', yazi: 'Yazı' }[a]);
});
addEventListener('hashchange', ciz); ciz();
