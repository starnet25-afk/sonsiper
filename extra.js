// Son Siper - gerçek ses kayıtları, görevler/günlük ödül, silah geliştirme, zorluk
import { apply } from './parts.js';
import { out } from './his.js';
const $ = id => document.getElementById(id);
let S, save, ac, SFX, W, WK, showScr;

// ---------- Sesler (CC0, sfx/LISANS.txt) ----------
const FILES = { shot: 'pistol_shot', shot2: 'pistol_shot_alt', reload: 'gun_reload', click: 'gun_empty_click', boom: 'explosion', flesh: 'hit_flesh', flesh2: 'hit_flesh_2', step1: 'footstep_concrete_1', step2: 'footstep_concrete_2', step3: 'footstep_concrete_3', growl1: 'zombie_growl_1', growl2: 'zombie_growl_2', zhurt: 'zombie_hurt', zdie: 'zombie_death' };
for (const n of ['v_saldir', 'v_vur', 'v_ilerle', 'v_bomba', 'v_bomba2', 'v_sarjor', 'v_kayip', 'v_vuruldum', 'v_bitti', 'v_buldum', 'v_siper', 'v_keskin', 'v_patron', 'v_kanat', 'v_kalkan', 'v_liman', 'x_kopek', 'x_isir', 'x_kopekol', 'x_tukur', 'x_patla', 'x_metal', 'v_sag','v_koru','v_bas','v_dagit','v_kacma','v_dayan','v_bacak','v_yandim','v_gul','v_zavalli','v_yeter','v_gomecem','v_bukadar','v_bitmedi','v_reis','v_yuru','v_arkadas','v_geri','v_teslim','v_aldir','v_s1', 'v_s2', 'v_s3', 'v_s4', 'v_s5', 'v_s6', 'v_s7']) FILES[n] = n + '.mp3';
const buf = {};
function play(n, vol = 1, rate = 1, delay = 0) {
  if (!S.sound) return true; const a = ac(), b = buf[n]; if (!a || !b) return false;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = vol; s.connect(g); g.connect(out(a)); s.start(a.currentTime + delay); return true;
}
export const ses = (n, v, r, d) => play(n, v, r, d);
// kafadan unvanını komutan sesiyle söyler; öncekini keser ki üst üste binmesin
let unvan = null;
export function unvanSes(n) { const a = ac(), b = buf['v_s' + n]; if (!S.sound || !a || !b) return; try { unvan && unvan.stop(); } catch (e) { } const s = a.createBufferSource(), g = a.createGain(); unvan = s; s.buffer = b; g.gain.value = 1; s.connect(g); g.connect(out(a)); s.start(a.currentTime + .12); }
function patch() { // örnek kayıt yüklüyse onu çal, değilse eski sentetik ses
  const old = { ...SFX }, set = (k, fn) => { SFX[k] = (...x) => { if (!fn(...x) && old[k]) old[k](...x); }; };
  set('tabanca', () => play('shot', .9));
  set('tufek', () => play('shot2', .75, 1.18));
  set('pompali', () => { const ok = play('shot', 1, .62); play('boom', .55, 1.7); play('reload', .5, .85, .28); return ok; });
  set('keskin', () => { const ok = play('shot', 1, .5); play('shot2', .5, .8, .02); play('boom', .45, 1.3); return ok; });
  set('altipatlar', () => { const ok = play('shot', 1, .74); play('boom', .35, 1.9); return ok; });
  set('agir', () => { const ok = play('shot', 1, .6); play('boom', .5, 1.6); return ok; });
  set('seri', () => play('shot2', .55, 1.62));
  set('bullpup', () => { const ok = play('shot2', .8, 1.05); play('shot', .2, 1.1); return ok; });
  set('tamburlu', () => { const ok = play('shot', .95, .7); play('boom', .45, 1.9); return ok; });
  set('hafif', () => play('shot2', .6, 1.4));
  set('makineli', () => { const ok = play('shot2', .85, .92); play('shot', .3, .8); return ok; });
  set('roket', () => { const ok = play('boom', .6, 1.8); play('shot', .6, .45); if (ok) old.roket(); return ok; });
  set('sus', () => play('shot2', .2, 1.7));
  set('reload', () => play('reload', .8));
  set('empty', () => play('click', .8));
  set('boom', () => play('boom', 1, .85));
  set('hit', () => play(Math.random() < .5 ? 'flesh' : 'flesh2', .55, 1.1));
  set('groan', (v = 1) => play(Math.random() < .5 ? 'growl1' : 'growl2', .65 * v, .9));
  set('zdie', () => play('zdie', .7));
  set('claw', () => play('flesh', 1, .7));
  set('kopek', (v = 1) => play('x_kopek', .75 * v)); set('isir', () => play('x_isir', 1)); set('kopekOl', () => play('x_kopekol', .8)); set('metal', () => play('x_metal', .8)); set('patla', () => { const ok = play('x_patla', 1, .9); play('boom', .55, 1.3); return ok; });
  set('bot', () => play('shot2', .4, .95));
  SFX.ding = () => { const a = ac(); if (!a || !S.sound) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = 1900; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + .18); };
  SFX.step = v => play('step' + (1 + (Math.random() * 3 | 0)), v);
}
async function loadSfx() { const a = ac(); if (!a) return; await Promise.all(Object.entries(FILES).map(async ([k, f]) => { try { const r = await fetch('sfx/' + (f.includes('.') ? f : f + '.ogg')); buf[k] = await a.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('sfx', f, e); } })); }

// ---------- Zorluk ----------
export const DIFF = [{ ad: 'Kolay', dmg: .6, hp: .8, coin: .8 }, { ad: 'Normal', dmg: 1, hp: 1, coin: 1 }, { ad: 'Zor', dmg: 1.5, hp: 1.3, coin: 1.5 }];
export const diff = () => (S && DIFF[S.diff]) || DIFF[1];

// ---------- Silah geliştirme (yalnız tek kişilik modlarda) ----------
export const MAXL = 5;
export const UPS = { dmg: ['Hasar', 120], mag: ['Şarjör', 100], rel: ['Hız', 100] };
export const lvl = (k, u) => (S.up[k] && S.up[k][u]) || 0;
export function stats(k, fit) { const w = W[k], r = k === 'roket', m = lvl(k, 'mag'); return apply({ ...w, dmg: w.dmg * (1 + .12 * lvl(k, 'dmg')), mag: w.mag * (1 + .2 * m), reload: w.reload * (1 - .1 * lvl(k, 'rel')), ...(r ? { blast: w.blast * (1 + .06 * m) } : {}) }, k, fit === undefined ? (S.fit || {})[k] : fit); }
export function buyUp(key) { const [k, u] = key.split(':'), l = lvl(k, u), price = UPS[u][1] * (l + 1); if (l >= MAXL || S.coins < price) return false; S.coins -= price; (S.up[k] = S.up[k] || {})[u] = l + 1; save(); return true; }

// ---------- Görevler (günlük + haftalık) ve günlük ödül ----------
// id: olay adı, n: hedef, r: ödül, max: toplanmaz, tek oyundaki en iyi değer sayılır
const q = (id, t, n, r, max) => ({ id, t, n, r, max });
const GUNLUK = [
  q('dron', '30 dron vur', 30, 120), q('zombi', '25 zombi öldür', 25, 130), q('bot', '15 asker indir', 15, 150), q('kafa', '10 kafadan vuruşla öldür', 10, 160),
  q('dalga', 'Bir oyunda 5. dalgaya ulaş', 5, 150, true), q('boss', '1 patron devir', 1, 150), q('bomba', 'El bombasıyla 6 düşman vur', 6, 130),
  q('oyun', '3 oyun oyna', 3, 90), q('oldur', 'Toplam 50 düşman indir', 50, 140), q('w_tabanca', 'Tabancayla 12 düşman indir', 12, 140),
  q('puan', 'Bir oyunda 1500 puan yap', 1500, 150, true), q('altin', '2 altın dron vur', 2, 130), q('can', '2 can dronu vur', 2, 90), q('coin', 'Oyunlardan 150 altın kazan', 150, 100),
];
const HAFTALIK = [
  q('oldur', 'Toplam 400 düşman indir', 400, 600), q('dron', '150 dron vur', 150, 500), q('zombi', '150 zombi öldür', 150, 500), q('bot', '100 asker indir', 100, 550),
  q('kafa', '75 kafadan vuruşla öldür', 75, 600), q('boss', '6 patron devir', 6, 600), q('dalga', 'Bir oyunda 10. dalgaya ulaş', 10, 700, true), q('oyun', '20 oyun oyna', 20, 400),
  q('puan', 'Bir oyunda 5000 puan yap', 5000, 650, true), q('bomba', 'El bombasıyla 30 düşman vur', 30, 450), q('altin', '10 altın dron vur', 10, 450), q('coin', 'Oyunlardan 1000 altın kazan', 1000, 500),
  q('ortak', 'Arkadaşınla ortak savaşta 3 kez 3. dalgayı gör', 3, 600),
];
const PERIOD = { g: { key: 'daily', pool: GUNLUK, n: 5, bonus: 200 }, h: { key: 'weekly', pool: HAFTALIK, n: 6, bonus: 1200 } };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayKey(d); }; // haftanın pazartesisi
function daily() {
  const k = dayKey(); let D = S.daily;
  if (!D || D.d !== k) { const y = new Date(); y.setDate(y.getDate() - 1); const keep = D && D.claimed && D.d === dayKey(y); D = S.daily = { d: k, streak: keep ? D.streak : (D && !D.claimed && D.d === dayKey(y) ? D.streak : 0), claimed: false, prog: {}, done: {} }; save(); }
  return D;
}
function weekly() { const k = weekKey(); if (!S.weekly || S.weekly.d !== k) { S.weekly = { d: k, prog: {}, done: {} }; save(); } return S.weekly; }
const state = p => p === 'g' ? daily() : weekly();
function list(p) { // tarihe göre herkeste aynı seçim
  const { pool, n } = PERIOD[p]; let s = 0; for (const c of p + state(p).d) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
  const L = [...pool], out = []; for (let i = 0; i < n && L.length; i++) { s = (s * 16807 + 11) % 2147483647; out.push(L.splice(s % L.length, 1)[0]); } return out;
}
export const reward = () => Math.min(250, 100 + 25 * daily().streak);
export function claim() { const D = daily(); if (D.claimed) return; S.coins += reward(); D.claimed = true; D.streak++; save(); SFX.pick(); render(); }
export let toast = () => {};
export function ev(id, v = 1) {
  if (!(v > 0)) return; let changed = false;
  for (const p of ['g', 'h']) {
    const D = state(p), L = list(p);
    for (const m of L) {
      if (m.id !== id || D.done[id]) continue; changed = true; D.prog[id] = m.max ? Math.max(D.prog[id] || 0, v) : (D.prog[id] || 0) + v;
      if (D.prog[id] < m.n) continue; D.done[id] = true; S.coins += m.r; SFX.pick(); toast((p === 'g' ? '🎯 GÖREV TAMAM +' : '🏅 HAFTALIK GÖREV +') + m.r + ' 🪙');
      if (!D.all && L.every(x => D.done[x.id])) { D.all = true; S.coins += PERIOD[p].bonus; toast((p === 'g' ? '🎉 BUGÜNKÜ GÖREVLER BİTTİ +' : '🏆 HAFTA TAMAMLANDI +') + PERIOD[p].bonus + ' 🪙'); }
    }
  }
  if (changed) save();
}
export const pending = () => !!S && !daily().claimed;
let tab = 'g';
function left(p) { const n = new Date(), e = new Date(n); e.setHours(24, 0, 0, 0); if (p === 'g') { const m = Math.ceil((e - n) / 60000); return `${m / 60 | 0} sa ${m % 60} dk`; } const d = (8 - n.getDay()) % 7 || 7; return d > 1 ? `${d} gün` : 'bu gece biter'; }
export function render() {
  const D = daily(), P = state(tab), L = list(tab), n = L.filter(m => P.done[m.id]).length; document.querySelectorAll('.tc').forEach(e => e.textContent = S.coins);
  const gift = tab !== 'g' ? '' : `<div class="quest"><div><b>🎁 Günlük ödül</b><br>${D.claimed ? 'Bugün alındı. Yarın yine gel.' : 'Üst üste gelirsen artar.'}</div>${D.claimed ? '<span>✓</span>' : `<button class="btn sm gold" id="qClaim">+${reward()} 🪙 AL</button>`}</div>`;
  $('qtabs').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.q === tab); b.onclick = () => { if (tab === b.dataset.q) return; tab = b.dataset.q; render(); $('qlist').scrollTop = 0; }; });
  $('qinfo').textContent = `${n}/${L.length} tamam · hepsini bitir +${PERIOD[tab].bonus} 🪙 · yenilenme: ${left(tab)}`;
  $('qlist').innerHTML = gift + L.map(m => { const p = Math.min(m.n, P.prog[m.id] || 0), ok = P.done[m.id]; return `<div class="quest ${ok ? 'done' : ''}"><div><b>${m.t}</b><div class="qbar"><i style="width:${ok ? 100 : 100 * p / m.n}%"></i></div>${ok ? m.n : p}/${m.n}</div><span>${ok ? '✓' : '🪙 ' + m.r}</span></div>`; }).join('');
  const b = $('qClaim'); if (b) b.onclick = claim;
}

export function init(o) {
  ({ S, save, ac, SFX, W, WK, showScr } = o); if (!S.up) S.up = {}; if (S.diff == null) S.diff = 1; toast = o.toast; patch();
  const go = () => { removeEventListener('pointerdown', go, true); loadSfx(); }; addEventListener('pointerdown', go, true);
}
