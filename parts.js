// Son Siper - silah parçaları kataloğu ve etkileri (tek kişilik modlar)
export const SLOTS = { mag: 'Şarjör', muz: 'Namlu', opt: 'Nişan', grip: 'Alt parça' };
// f: [zarar çarpanı dmg, şarjör mag, doldurma reload, tutma tol, sekme rec, ...]
export const P = {
  mag: {
    uzun: { ad: 'Uzatılmış şarjör', p: 250, f: { mag: 1.5, reload: 1.1 }, t: 'Şarjör +%50, doldurma biraz yavaş' },
    hizli: { ad: 'Hızlı şarjör', p: 250, f: { reload: .7 }, t: 'Doldurma %30 daha hızlı' },
    hizliuzun: { ad: 'Hızlı uzun şarjör', p: 550, f: { mag: 1.3, reload: .8 }, t: 'Şarjör +%30, doldurma %20 hızlı' },
  },
  muz: {
    susturucu: { ad: 'Susturucu', p: 300, f: { rec: .85, quiet: .75 }, t: 'Sessiz atış, dronlar %25 geç karşılık verir' },
    kompansator: { ad: 'Kompansatör', p: 300, f: { rec: .65 }, t: 'Geri tepme %35 az' },
    uzun: { ad: 'Uzun namlu', p: 400, f: { dmg: 1.15, rec: 1.1 }, t: 'Hasar +%15, biraz daha çok teper' },
    genis: { ad: 'Geniş başlık', p: 600, f: { blast: 1.35 }, t: 'Patlama alanı +%35' },
  },
  opt: {
    nokta: { ad: 'Kırmızı nokta', p: 200, f: { tol: 1.1 }, t: 'Nişan almak %10 kolay' },
    holo: { ad: 'Holografik', p: 320, f: { tol: 1.18 }, t: 'Nişan almak %18 kolay' },
    scope: { ad: '6× dürbün', p: 450, f: { zoom: 2.6, tol: 1.05 }, t: 'AIM 3× ve 6× yakınlaştırır' },
  },
  grip: {
    kabza: { ad: 'Dikey kabza', p: 250, f: { rec: .7 }, t: 'Geri tepme %30 az, seri atış toplu' },
    lazer: { ad: 'Lazer', p: 300, f: { tol: 1.12, rec: .95 }, t: 'Kırmızı ışın, isabet +%12' },
  },
};
export const FIT = { // hangi silaha ne takılır
  tabanca: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo'], grip: ['lazer'] },
  altipatlar: { mag: ['hizli'], muz: ['uzun', 'kompansator'], opt: ['nokta', 'holo'], grip: ['lazer'] },
  agir: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['kompansator', 'uzun'], opt: ['nokta', 'holo'], grip: ['lazer'] },
  seri: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo'], grip: ['lazer'] },
  bullpup: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo', 'scope'], grip: ['kabza', 'lazer'] },
  tamburlu: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['kompansator', 'uzun'], opt: ['nokta', 'holo'], grip: ['kabza', 'lazer'] },
  hafif: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo', 'scope'], grip: ['kabza', 'lazer'] },
  tufek: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo', 'scope'], grip: ['kabza', 'lazer'] },
  pompali: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo'], grip: ['lazer'] },
  keskin: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], grip: ['kabza', 'lazer'] },
  makineli: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['susturucu', 'kompansator', 'uzun'], opt: ['nokta', 'holo', 'scope'], grip: ['kabza', 'lazer'] },
  roket: { mag: ['uzun', 'hizli', 'hizliuzun'], muz: ['genis'] },
};
export const SKINS = { col: ['Çöl', 200, '#b59a6c,#6e5535'], orman: ['Orman', 200, '#5c6d3c,#2c3520'], kar: ['Kar', 250, '#f8fafb,#8b969e'], sehir: ['Şehir', 300, '#8b949c,#2e3338'], kizil: ['Kızıl', 450, '#e03030,#6a0808'], lav: ['Lav', 800, '#ff7a20,#1a0d0a'], altin: ['Altın', 1500, '#ffe07a,#b07a10'] };
const TIER = { agir: 1, seri: .8, bullpup: 1.2, tamburlu: 1.4, tabanca: .6, altipatlar: .8, hafif: .8, tufek: 1, pompali: 1, keskin: 1.2, makineli: 1.4, roket: 1.4 };
const r2 = x => Math.round(x * 100) / 100;
export const info = (k, s, id) => k === 'roket' && s === 'mag' ? { ...P.mag[id], ad: { uzun: 'Yedek roket askısı', hizli: 'Hızlı yükleyici', hizliuzun: 'Hızlı çiftli askı' }[id], t: { uzun: 'Arka arkaya 2 roket, dolum biraz yavaş', hizli: P.mag.hizli.t, hizliuzun: '2 roket ve %20 hızlı dolum' }[id] }
  : k === 'altipatlar' && s === 'mag' ? { ...P.mag[id], ad: 'Hızlı yükleyici' }
  : k === 'pompali' && s === 'mag' ? { ...P.mag[id], ad: { uzun: 'Uzun fişek borusu', hizli: 'Yan fişeklik', hizliuzun: 'Boru + fişeklik' }[id] }
  : k === 'tamburlu' && s === 'mag' ? { ...P.mag[id], ad: { uzun: 'Büyük tambur', hizli: 'Hızlı tambur', hizliuzun: 'Hızlı büyük tambur' }[id] }
  : k === 'makineli' && s === 'mag' ? { ...P.mag[id], ad: { uzun: 'Büyük mermi kutusu', hizli: 'Hızlı kutu', hizliuzun: 'Hızlı büyük kutu' }[id] } : P[s][id];
export const basePrice = (k, s, id) => Math.round(P[s][id].p * TIER[k] / 10) * 10;
export function apply(w, k, fit) {
  const o = { ...w, quiet: 1 };
  if (fit) for (const s in SLOTS) { const d = fit[s] && P[s][fit[s]]; if (!d || !(FIT[k][s] || []).includes(fit[s])) continue; for (const q in d.f) o[q] = q === 'zoom' ? d.f[q] : (o[q] == null ? 1 : o[q]) * d.f[q]; }
  o.mag = k === 'roket' ? (fit && (fit.mag === 'uzun' || fit.mag === 'hizliuzun') ? 2 : 1) : Math.round(o.mag); o.dmg = r2(o.dmg); o.reload = r2(o.reload); o.sil = !!(fit && fit.muz === 'susturucu'); return o;
}
