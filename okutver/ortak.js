// Uygulama ile QR okutulunca açılan sayfanın ortak parçası. QR içindeki düzeni değiştirme: basılmış/gönderilmiş QR'lar bozulur, yeni alan sona eklenir.
const SITE = 'https://starnet25-afk.github.io/vakit-rehberi/okutver/';
// TCMB FAST katılımcı listesi (2026-12-30'da bakıldı)
const BANKA = { 10: 'Ziraat Bankası', 12: 'Halkbank', 15: 'VakıfBank', 32: 'TEB', 46: 'Akbank', 59: 'Şekerbank', 60: 'Türk Ticaret Bankası', 62: 'Garanti BBVA', 64: 'İş Bankası', 67: 'Yapı Kredi', 99: 'ING', 103: 'Fibabanka', 109: 'ICBC Turkey', 111: 'QNB', 123: 'HSBC', 124: 'Alternatif Bank', 125: 'Burgan Bank', 134: 'DenizBank', 135: 'Anadolubank', 143: 'Aktif Bank', 146: 'Odeabank', 152: 'Destek Yatırım Bankası', 153: 'Misyon Bank', 154: 'Tera Yatırım Bankası', 157: 'Enpara', 158: 'Colendi Bank', 159: 'FUPS Bank', 160: 'Ziraat Dinamik', 161: 'Aytemiz Yatırım Bankası', 203: 'Albaraka Türk', 205: 'Kuveyt Türk', 206: 'Türkiye Finans', 209: 'Ziraat Katılım', 210: 'Vakıf Katılım', 211: 'Emlak Katılım', 212: 'Hayat Finans', 213: 'TOM Bank', 214: 'Dünya Katılım', 807: 'PTT', 825: 'Moka United', 827: 'Türk Elektronik Para', 828: 'Belbim', 829: 'Papara', 838: 'Sipay', 850: 'BPN Ödeme', 864: 'iyzico', 869: 'Turkcell Ödeme (Paycell)', 890: 'Lydians', 894: 'Ahlatcı Ödeme', 911: 'AS Ödeme', 928: 'QPay', 930: 'Moneymate' };
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), $ = i => document.getElementById(i);
const ibanDuz = t => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const ibanBol = i => i.replace(/(.{4})(?=.)/g, '$1 ');
const banka = i => BANKA[+i.slice(4, 9)] || '';
/** '' = doğru, değilse kişiye gösterilecek açıklama */
function ibanHata(i) {
  if (!/^TR\d*$/.test(i)) return 'IBAN TR ile başlar, devamı rakamdır.';
  if (i.length !== 26) return `IBAN 26 karakter olmalı, şu an ${i.length}.`;
  let k = 0; for (const c of i.slice(4) + '2927' + i.slice(2, 4)) k = (k * 10 + +c) % 97; // T=29, R=27
  return k === 1 ? '' : 'Bu IBAN tutmuyor, bir rakam yanlış olabilir.';
}
/** "1.250,50" → 1250.5; boş → 0; anlaşılmazsa null */
function tutarOku(t) {
  t = String(t || '').replace(/[\s₺]|TL/gi, ''); if (!t) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, ''); t = t.replace(',', '.');
  return /^\d{1,9}(\.\d{1,2})?$/.test(t) && +t > 0 ? +t : null;
}
const tutarYaz = n => n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
/** Türkiye numarasını uluslararası rakam dizisine çevirir: 0532... → 90532...; anlaşılmazsa '' */
function telDuz(t) { let d = String(t || '').replace(/\D/g, ''); if (/^\s*\+/.test(t)) return /^\d{8,15}$/.test(d) ? d : ''; d = d.replace(/^00/, ''); if (/^0\d{10}$/.test(d)) d = '9' + d; else if (/^\d{10}$/.test(d)) d = '90' + d; return /^[1-9]\d{10,14}$/.test(d) ? d : ''; }
/** Yalnız http/https adresi döner, değilse '' */
function urlDuz(t) { t = String(t || '').trim(); if (!t || /\s/.test(t)) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(t) || /^[^/:]+\.[^/:]+:\d/.test(t)) t = 'https://' + t; try { const u = new URL(t); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } }
const instaDuz = t => { const m = String(t || '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]; return /^[\w.]{1,30}$/.test(m) ? m : ''; };
const harita = t => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t);
/** Bilgiler adresin # bölümünde taşınır; tarayıcı bu bölümü sunucuya göndermez. İlk karakter türdür: 1 IBAN, 2 kartvizit, 3 yazı. */
const ALAN = { 1: ['iban', 'ad', 'tutar', 'not', 'tel'], 2: ['ad', 'unvan', 'tel', 'wa', 'eposta', 'insta', 'site', 'adres', 'iban'], 3: ['yazi'] };
function paketle(t, k) {
  const m = t === 3 ? k.yazi : ALAN[t].map(a => a === 'iban' ? (k.iban || '').slice(2) : String(k[a] || '').replace(/\s+/g, ' ').trim()).join('\n').replace(/\n+$/, '');
  return t + btoa(String.fromCharCode(...new TextEncoder().encode(m))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function coz(h) {
  try {
    const t = +h[0]; if (!ALAN[t]) return null; const m = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(h.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt()));
    if (t === 3) return m ? { t, yazi: m } : null; const k = { t }, s = m.split('\n'); ALAN[t].forEach((a, i) => k[a] = s[i] || '');
    if (k.iban) { k.iban = 'TR' + k.iban; if (ibanHata(k.iban)) return null; } if (!k.ad || t === 1 && !k.iban) return null; if (t === 1) k.tutar = tutarOku(k.tutar) || 0; return k;
  } catch { return null; }
}
const duzYazi = k => [k.iban, k.ad, banka(k.iban), k.tutar ? 'Tutar: ' + tutarYaz(k.tutar) + ' TL' : '', k.not ? 'Açıklama: ' + k.not : '', k.tel ? 'Telefon: ' + k.tel : ''].filter(Boolean).join('\n');
/** Rehber kartı (vCard 3.0) */
function vcard(k) {
  const e = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), p = k.ad.split(' '), soy = p.length > 1 ? p.pop() : '', tel = telDuz(k.tel), wa = telDuz(k.wa);
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(soy)};${e(p.join(' '))};;;`, 'FN:' + e(k.ad), k.unvan && 'ORG:' + e(k.unvan), tel && 'TEL;TYPE=CELL:+' + tel, wa && wa !== tel && 'TEL;TYPE=CELL:+' + wa, k.eposta && 'EMAIL:' + e(k.eposta), k.adres && `ADR:;;${e(k.adres)};;;;`, k.site && 'URL:' + e(urlDuz(k.site)), k.insta && 'URL:https://instagram.com/' + instaDuz(k.insta), k.iban && 'NOTE:IBAN ' + k.iban, 'END:VCARD'].filter(Boolean).join('\r\n');
}
let bilZ; function bildir(m) { const b = $('bildiri'); b.textContent = m; b.className = 'a'; clearTimeout(bilZ); bilZ = setTimeout(() => b.className = '', 2200); }
