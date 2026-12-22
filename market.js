// Son Siper - hareketli silah marketi: 3B vitrin + parça/kaplama/geliştirme
import * as THREE from './three.module.min.js';
import { Gun3D } from './gun3d.js';
import * as Ex from './extra.js';
import { SLOTS, FIT, SKINS, info, basePrice } from './parts.js';
const $ = id => document.getElementById(id);
let S, W, WK, SFX, save, vib, back;
let k = 'tabanca', tab = 'mag', pre = null, built = '', on = false;

// ---------- Kayıt yardımcıları ----------
const fitOf = q => S.fit[q] || (S.fit[q] = {});
const hasW = q => S.owned.includes(q), has = (q, s, id) => s === 'skin' ? S.skins.includes(id) : (S.parts[q] || []).includes(s + ':' + id);
export function sync() { Gun3D.setCfg(S.fit); }
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function deal() { // günün fırsatı: sahip olunmayan bir ürün, %30 indirim
  if (S.deal && S.deal.d === dayKey()) return S.deal;
  const L = []; for (const q of WK) { if (!hasW(q)) L.push(['w', q]); else for (const s in FIT[q]) for (const id of FIT[q][s]) if (!has(q, s, id)) L.push([s, q, id]); } for (const id in SKINS) if (!has(0, 'skin', id)) L.push(['skin', '', id]);
  let h = 7; for (const c of dayKey()) h = (h * 31 + c.charCodeAt(0)) % 2147483647; h = h * 16807 % 2147483647;
  S.deal = { d: dayKey(), i: L.length ? L[h % L.length] : null }; save(); return S.deal;
}
const isDeal = (s, q, id) => { const i = deal().i; return !!i && i[0] === s && (s === 'skin' || i[1] === q) && (s === 'w' || i[2] === id); };
const cut = (p, d) => d ? Math.round(p * .7 / 10) * 10 : p;
const priceW = q => cut(W[q].price, isDeal('w', q)), priceP = (s, id) => s === 'skin' ? cut(SKINS[id][1], isDeal('skin', '', id)) : cut(basePrice(k, s, id), isDeal(s, k, id));
const tag = (p, full) => p < full ? `<s>${full}</s> 🪙 ${p}` : `🪙 ${p}`;

// ---------- 3B vitrin ----------
let sc, cam, turn, plate, ring, spark, coinsM, dust, flashS, beamT, gun = null, gunB = null;
let yaw = .5, vyaw = 0, pit = .1, dragT = 0, t = 0, inT = 1, focus = null, focT = 0, kick = 0, glow = 0, fl = 0; const look = new THREE.Vector3(), lookT = new THREE.Vector3(); let dist = 1.4, distT = 1.4;
const SPN = 110, sp = [], cn = [];
function wallTex() { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#23282c'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .045})`; x.fillRect(Math.random() * 512, Math.random() * 256, 2, 2); } for (let i = 0; i < 4; i++) { x.fillStyle = '#12161a'; x.fillRect(i * 128, 0, 4, 256); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(i * 128 + 4, 0, 2, 256); } x.fillStyle = '#0c0f12'; for (let a = 0; a < 32; a++) for (let b = 0; b < 9; b++) { x.beginPath(); x.arc(a * 16 + 11, b * 16 + 56, 2.1, 0, 7); x.fill(); } const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.wrapS = THREE.RepeatWrapping; q.repeat.set(3, 1); return q; }
function soft(col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function build3() {
  sc = new THREE.Scene(); sc.background = new THREE.Color(0x0b0e11); sc.fog = new THREE.Fog(0x0b0e11, 2.6, 6.5); cam = new THREE.PerspectiveCamera(32, 2, .05, 20);
  sc.add(new THREE.HemisphereLight(0xdfe9f4, 0x4a3c2c, 1.5)); const a = new THREE.DirectionalLight(0xfff0d8, 4.2); a.position.set(1.5, 2.5, 2); sc.add(a); const b = new THREE.DirectionalLight(0x6fb4ff, 3); b.position.set(-2.5, 1.2, -1.5); sc.add(b);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), new THREE.MeshStandardMaterial({ map: wallTex(), color: 0x59626a, roughness: .85, metalness: .25 })); wall.position.set(0, .7, -1.7); sc.add(wall);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.035, 2.6, .03), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff9d2e : 0x4db8ff, fog: false })); m.position.set(s * 1.55, .7, -1.62); sc.add(m); const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(s < 0 ? 'rgba(255,150,40,.55)' : 'rgba(70,170,255,.5)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.scale.set(1.7, 3.8, 1); g.position.set(s * 1.55, .7, -1.58); sc.add(g); }
  const fl_ = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshStandardMaterial({ color: 0x0e1114, roughness: .38, metalness: .55 })); fl_.rotation.x = -Math.PI / 2; fl_.position.y = -.42; sc.add(fl_);
  plate = new THREE.Group(); plate.position.y = -.42; sc.add(plate); const cy = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .07, 56), new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: .4, metalness: .8 })); cy.position.y = .035; plate.add(cy);
  ring = new THREE.Mesh(new THREE.TorusGeometry(.505, .007, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffc400 })); ring.rotation.x = Math.PI / 2; ring.position.y = .072; plate.add(ring);
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.004, .002, .05), new THREE.MeshBasicMaterial({ color: 0x8a939a })); const q = i / 24 * 6.283; m.position.set(Math.sin(q) * .45, .072, Math.cos(q) * .45); m.rotation.y = q; plate.add(m); }
  beamT = new THREE.Mesh(new THREE.CylinderGeometry(.18, .52, 1.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, fog: false })); beamT.position.y = .42; sc.add(beamT);
  const dg = new THREE.BufferGeometry(), dp = []; for (let i = 0; i < 90; i++) dp.push((Math.random() - .5) * 3, Math.random() * 1.8 - .4, (Math.random() - .5) * 2.4 - .2); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: soft('rgba(255,235,200,1)'), size: .018, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(dust);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPN * 3).fill(99), 3)); spark = new THREE.Points(sg, new THREE.PointsMaterial({ map: soft('rgba(255,190,80,1)'), size: .035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); spark.frustumCulled = false; sc.add(spark);
  coinsM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, .007, 18), new THREE.MeshStandardMaterial({ color: 0xffc22e, roughness: .22, metalness: 1 }), 34); coinsM.frustumCulled = false; coinsM.count = 0; sc.add(coinsM);
  flashS = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft('rgba(255,220,140,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); sc.add(flashS);
  turn = new THREE.Group(); sc.add(turn);
}
function burst(p, n = 40, v = .9) { for (let i = 0; i < n; i++) { if (sp.length >= SPN) sp.shift(); const a = Math.random() * 6.283, b = Math.random() * 2 - .6, r = v * (.3 + Math.random() * .7); sp.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * r, vy: b * r * .8 + .2, vz: Math.sin(a) * r, l: .4 + Math.random() * .4 }); } }
function rain() { for (let i = 0; i < 34; i++) cn[i] = { x: (Math.random() - .5) * .3, y: -.1, z: (Math.random() - .5) * .3 + .1, vx: (Math.random() - .5) * 1.5, vy: 1.7 + Math.random() * 1.5, vz: (Math.random() - .5) * 1.2, a: Math.random() * 6, s: 6 + Math.random() * 10, l: 1.5 }; }
const partPos = s => { if (!gun) return new THREE.Vector3(); const b = gunB, bx = b.box; const mz = b.muz0 || [0, .04, -.3]; const p = { mag: b.mag ? new THREE.Vector3().setFromObject && new THREE.Box3().setFromObject(b.mag).getCenter(new THREE.Vector3()) : null, muz: null, opt: null }[s]; gun.updateMatrixWorld(true); if (s === 'muz') return gun.localToWorld(new THREE.Vector3(mz[0], mz[1], mz[2] - .04)); if (s === 'opt') return gun.localToWorld(new THREE.Vector3(0, bx.max.y - .02, Math.min(.0, mz[2] * .15))); if (s === 'grip') return gun.localToWorld(new THREE.Vector3(0, -.02, mz[2] * .5)); return p || gun.localToWorld(new THREE.Vector3(0, 0, -.05)); };
function setGun(fly) {
  const cfg = { ...fitOf(k), ...(pre || {}) }, key = k + JSON.stringify(cfg); if (key === built) return; built = key;
  if (gun) { turn.remove(gun); gun.traverse(o => o.geometry && o.geometry.dispose()); }
  gunB = Gun3D.model(k, cfg); gun = gunB.g; const base = new THREE.Box3(), v = new THREE.Box3(); gun.position.set(0, 0, 0); gun.updateMatrixWorld(true);
  gun.traverse(o => { if (o.isMesh && o.name !== 'isin') { v.setFromObject(o); base.union(v); } }); gunB.box = base.clone(); const c = base.getCenter(new THREE.Vector3()), z = base.getSize(new THREE.Vector3());
  gun.position.set(0, -c.y, -c.z); const L = Math.max(z.z, z.y * 1.5, .3); turn.userData.L = L; turn.scale.setScalar(1.02 / Math.max(.5, L)); turn.add(gun); if (fly) { inT = 0; yaw = -.9; }
}
function step3(dt) {
  t += dt; inT = Math.min(1, inT + dt * 1.7); const e = 1 - Math.pow(1 - inT, 3); dragT -= dt; kick = Math.max(0, kick - dt * 6); glow = Math.max(0, glow - dt * 1.6); fl = Math.max(0, fl - dt * 11);
  if (dragT > 0) { yaw += vyaw * dt; vyaw *= Math.exp(-dt * 3); } else if (focus && focT > 0) { focT -= dt; const y = { muz: .95, mag: .35, opt: .75, grip: .5, skin: .3 }[focus] || .4; yaw += (y - yaw) * Math.min(1, dt * 4); pit += ((focus === 'opt' ? .3 : .08) - pit) * Math.min(1, dt * 4); } else { const y = .35 + Math.sin(t * .45) * .6; yaw += (y - yaw) * Math.min(1, dt * 1.2); pit += (.12 - pit) * Math.min(1, dt * 2); }
  turn.rotation.y = Math.PI / 2 + yaw + (1 - e) * 2.6; turn.position.set((1 - e) * -.5 + Math.cos(turn.rotation.y + Math.PI / 2) * kick * -.03, .06 + Math.sin(t * 1.3) * .012 + (1 - e) * .25, 0); turn.rotation.x = -kick * .06; if (gunB.drum) gunB.drum.rotation.z += dt * kick * 3;
  const zoomIn = focus && focT > 0 && focus !== 'skin'; distT = zoomIn ? 1.45 : 2.05; dist += (distT - dist) * Math.min(1, dt * 3.5); if (zoomIn) { partPos(focus).multiplyScalar(.55); lookT.copy(partPos(focus)).multiplyScalar(.55); } else lookT.set(0, -.02, 0); look.lerp(lookT, Math.min(1, dt * 3.5));
  cam.position.set(look.x * .6, look.y + pit * 1.3 * dist * .5 + .04, dist); cam.lookAt(look);
  plate.rotation.y += dt * .25; ring.material.color.setHSL(.12, 1, .45 + .1 * Math.sin(t * 2.4) + glow * .35); beamT.material.opacity = .028 + glow * .16 + .008 * Math.sin(t * 3); dust.rotation.y += dt * .03; dust.position.y = Math.sin(t * .3) * .06;
  const pa = spark.geometry.attributes.position; for (let i = 0; i < SPN; i++) { const q = sp[i]; if (!q) { pa.setXYZ(i, 99, 99, 99); continue; } q.l -= dt; q.vy -= 2.2 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; pa.setXYZ(i, q.x, q.y, q.z); } pa.needsUpdate = true; for (let i = sp.length - 1; i >= 0; i--) if (sp[i].l <= 0) sp.splice(i, 1);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1); let n = 0; for (const q of cn) { if (!q || q.l <= 0) continue; q.l -= dt; q.vy -= 4.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < -.4) { q.y = -.4; q.vy *= -.35; q.vx *= .6; q.vz *= .6; q.s *= .5; } q.a += q.s * dt; E.set(q.a, q.a * .6, 0); coinsM.setMatrixAt(n++, M4.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E), O)); } coinsM.count = n; coinsM.instanceMatrix.needsUpdate = true;
  flashS.material.opacity = fl; if (fl > 0 && gunB.muzzle) { gun.updateMatrixWorld(true); const m = gunB.muzzle.x !== undefined ? gunB.muzzle.clone() : new THREE.Vector3(...gunB.muzzle); flashS.position.copy(gun.localToWorld(m)); flashS.scale.setScalar(.35 + fl * .25); }
}
export function render(r, dt) {
  if (!sc) return; if (!sc.environment) { Gun3D.initEnv(r); sc.environment = Gun3D.env; sc.environmentIntensity = 1.5; } step3(Math.min(.05, dt)); const w = innerWidth, h = innerHeight, m = $('mkMid').getBoundingClientRect();
  const cx = m.left + m.width / 2, cy = m.top + m.height * .43, f = Math.max(1, (w / m.width) / 2.05 * (h / w) * 2.1); cam.aspect = w / h; cam.fov = Math.min(60, 2 * Math.atan(Math.tan(16 * Math.PI / 180) * f) * 180 / Math.PI); cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); r.render(sc, cam);
}

// ---------- Arayüz ----------
const TABS = { ...SLOTS, up: 'Geliştir', skin: 'Kaplama' };
const BARS = [['Hasar', w => w.blast ? 1 : Math.sqrt(w.dmg * (w.spread ? 1.6 : 1) / 18)], ['Atış hızı', w => Math.min(1, (1 / w.rate) / 13.5)], ['Şarjör', w => Math.sqrt(w.mag / 165)], ['Doldurma', w => 1 - w.reload / 4.6], ['İsabet', w => w.tol / 1.75], ['Denge', w => 1 - w.rec / 2.1]];
const st = f => Ex.stats(k, f);
function bars() {
  const a = st(fitOf(k)), b = st({ ...fitOf(k), ...(pre || {}) });
  $('mkBars').innerHTML = BARS.map(([ad, f]) => { const c = v => Math.max(.04, Math.min(1, v)) * 100, x = c(f(a)), y = c(f(b)), d = y - x; return `<div><span>${ad}</span><i><u style="width:${Math.min(x, y)}%"></u>${Math.abs(d) > .4 ? `<u class="${d > 0 ? 'g' : 'r'}" style="width:${Math.abs(d)}%"></u>` : ''}</i></div>`; }).join('');
  $('mkNum').textContent = `${b.blast ? 'Patlama ' + b.blast.toFixed(1) + ' m' : 'Hasar ' + b.dmg} · ${b.mag} ${k === 'roket' ? 'roket' : 'mermi'} · ⟳ ${b.reload} sn`;
}
let shown = 0, cntI = 0;
function coins() { clearInterval(cntI); const to = S.coins; cntI = setInterval(() => { const d = to - shown; shown = Math.abs(d) < 3 ? to : shown + Math.round(d * .25) || to; document.querySelectorAll('.tc').forEach(e => e.textContent = shown); if (shown === to) clearInterval(cntI); }, 30); }
function list() {
  $('mkList').innerHTML = WK.map(q => `<button class="mkw ${q === k ? 'on' : ''} ${hasW(q) ? '' : 'lock'}" data-w="${q}"><img src="models/ic_${q}.png" alt=""><b>${W[q].ad}</b><small>${hasW(q) ? (S.weapon === q ? '★ Kuşanıldı' : 'Sende') : tag(priceW(q), W[q].price)}</small>${isDeal('w', q) && !hasW(q) ? '<em>%30</em>' : ''}</button>`).join('');
  $('mkList').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { if (b.dataset.w === k) return; k = b.dataset.w; pre = null; if (!TABS[tab] || (SLOTS[tab] && !FIT[k][tab])) tab = 'mag'; SFX.reload(); focT = 0; dragT = 0; draw(true); });
}
function side() {
  $('mkTabs').innerHTML = Object.entries(TABS).map(([s, ad]) => { const no = SLOTS[s] && !FIT[k][s]; return `<button data-t="${s}" class="${s === tab ? 'on' : ''}" ${no ? 'disabled' : ''}>${k === 'roket' && s === 'muz' ? 'Başlık' : ad}${SLOTS[s] && fitOf(k)[s] ? '<i></i>' : ''}</button>`; }).join('');
  $('mkTabs').querySelectorAll('button').forEach(b => b.onclick = () => { tab = b.dataset.t; pre = null; SFX.empty(); foc(tab); draw(); });
  const own = hasW(k); let h = '';
  if (tab === 'up') h = Object.entries(Ex.UPS).map(([u, [ad, p]], i) => { const l = Ex.lvl(k, u), mx = l >= Ex.MAXL; const nm = k === 'roket' && u === 'mag' ? 'Patlama alanı' : ad, d = u === 'dmg' ? '+%12 hasar' : u === 'rel' ? '−%10 doldurma süresi' : k === 'roket' ? '+%6 alan' : '+%20 mermi'; return `<div class="mki" style="--i:${i}"><div><b>${nm}</b><small>Her seviye ${d}</small><span class="mkl">${'<i class="f"></i>'.repeat(l)}${'<i></i>'.repeat(Ex.MAXL - l)}</span></div><button data-up="${k}:${u}" ${mx || !own ? 'disabled' : ''}>${mx ? 'TAM' : '🪙 ' + p * (l + 1)}</button></div>`; }).join('');
  else { const sk = tab === 'skin', ids = sk ? Object.keys(SKINS) : FIT[k][tab], cur = fitOf(k)[tab];
    h = ids.map((id, i) => { const o = sk ? { ad: SKINS[id][0], t: 'Bütün silahlarda kullanılır' } : info(k, tab, id), hv = has(k, tab, id), eq = cur === id, pv = pre && pre[tab] === id, full = sk ? SKINS[id][1] : basePrice(k, tab, id), dl = isDeal(tab, k, id) && !hv; return `<div class="mki ${eq ? 'eq' : ''} ${pv ? 'pv' : ''}" data-p="${id}" style="--i:${i}">${sk ? `<span class="mks" style="background:linear-gradient(135deg,${SKINS[id][2]})"></span>` : ''}<div><b>${o.ad}${dl ? ' <em>%30</em>' : ''}</b><small>${o.t}</small></div><button data-b="${id}" class="${hv ? (eq ? 'off' : 'fit') : ''}" ${own ? '' : 'disabled'}>${hv ? (eq ? 'ÇIKAR' : 'TAK') : tag(priceP(tab, id), full)}</button></div>`; }).join(''); }
  $('mkItems').innerHTML = (own ? '' : '<p class="mkn">Parça takmak için önce silahı al. Dokunarak deneyebilirsin.</p>') + h;
  $('mkItems').querySelectorAll('[data-p]').forEach(e => e.onclick = () => { const id = e.dataset.p; pre = pre && pre[tab] === id ? null : { [tab]: id }; SFX.empty(); foc(tab); draw(false, true); });
  $('mkItems').querySelectorAll('[data-b]').forEach(b => b.onclick = e => { e.stopPropagation(); part(b.dataset.b, b); });
  $('mkItems').querySelectorAll('[data-up]').forEach(b => b.onclick = () => { if (Ex.buyUp(b.dataset.up)) { fx('mag'); draw(); } else no(b); });
}
const foc = s => { if (SLOTS[s] || s === 'skin') { focus = s; focT = 2.6; dragT = 0; } else focT = 0; };
function no(b) { SFX.empty(); vib(60); const o = b.innerHTML; b.classList.add('no'); b.textContent = 'Altın yetmiyor'; setTimeout(() => { b.classList.remove('no'); b.innerHTML = o; }, 900); }
function fx(s, big) { glow = 1; foc(s); burst(big ? new THREE.Vector3(0, 0, .1) : partPos(s), big ? 90 : 45, big ? 1.5 : .8); if (big) rain(); SFX.kasa(); setTimeout(() => SFX.reload(), 180); vib(big ? 120 : 50); }
function part(id, b) {
  const f = fitOf(k); if (!hasW(k)) return;
  if (has(k, tab, id)) { if (f[tab] === id) { delete f[tab]; SFX.empty(); foc(tab); } else { f[tab] = id; SFX.reload(); foc(tab); glow = .6; } }
  else { const p = priceP(tab, id); if (S.coins < p) return no(b); S.coins -= p; if (tab === 'skin') S.skins.push(id); else (S.parts[k] = S.parts[k] || []).push(tab + ':' + id); f[tab] = id; setTimeout(() => fx(tab === 'skin' ? 'skin' : tab, tab === 'skin'), 30); }
  pre = null; save(); sync(); draw(false, true);
}
function main() {
  const b = $('mkBuy'), own = hasW(k), eq = S.weapon === k; b.className = 'btn ' + (own ? eq ? 'eqd' : 'gold' : 'red'); b.innerHTML = own ? eq ? '★ KUŞANILDI' : 'KUŞAN' : 'SATIN AL ' + tag(priceW(k), W[k].price);
  b.onclick = () => { if (own) { if (eq) return; S.weapon = k; save(); SFX.reload(); glow = .7; kick = .5; draw(); return; } const p = priceW(k); if (S.coins < p) return no(b); S.coins -= p; S.owned.push(k); S.weapon = k; save(); fx(null, true); inT = .25; draw(); };
  $('mkName').textContent = W[k].ad; $('mkDesc').textContent = W[k].desc;
  const i = deal().i, d = $('mkDeal'); let nm = null; if (i && !(i[0] === 'w' ? hasW(i[1]) : has(i[1], i[0], i[2]))) nm = i[0] === 'w' ? W[i[1]].ad : i[0] === 'skin' ? SKINS[i[2]][0] + ' kaplama' : W[i[1]].ad + ' ' + info(i[1], i[0], i[2]).ad.toLocaleLowerCase('tr'); d.style.display = nm ? '' : 'none'; if (nm) { d.innerHTML = `🔥 Günün fırsatı: <b>${nm}</b> −%30`; d.onclick = () => { if (i[0] !== 'skin') k = i[1]; pre = null; if (i[0] !== 'w') { tab = i[0]; pre = { [tab]: i[2] }; } SFX.reload(); foc(tab); draw(true); }; }
}
function draw(fly, keep) { const y = $('mkItems').scrollTop, x = $('mkList').scrollTop; $('mkItems').classList.toggle('still', !!keep); list(); side(); main(); bars(); coins(); $('mkList').scrollTop = x; if (keep) $('mkItems').scrollTop = y; setGun(fly); }
export function open() { if (!sc) build3(); on = true; k = S.weapon; tab = 'mag'; pre = null; built = ''; shown = S.coins; focT = 0; sp.length = 0; cn.length = 0; window.__shop = true; draw(true); const e = $('mkList').querySelector('.on'); if (e) e.scrollIntoView({ block: 'nearest' }); }
export function close() { if (!on) return; on = false; window.__shop = false; pre = null; sync(); }
export function init(o) {
  ({ S, W, WK, SFX, save, vib } = o); S.fit = S.fit || {}; S.parts = S.parts || {}; S.skins = S.skins || []; sync();
  const m = $('mkMid'); let px = null, mv = 0; m.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; px = e.clientX; mv = 0; try { m.setPointerCapture(e.pointerId); } catch (_) {} }); m.addEventListener('pointermove', e => { if (px == null) return; const d = e.clientX - px; px = e.clientX; mv += Math.abs(d); yaw += d * .011; vyaw = d * .35; dragT = 3; focT = 0; });
  const up = () => { if (px != null && mv < 6 && kick < .3) { kick = 1; fl = 1; const s = st({ ...fitOf(k), ...(pre || {}) }); s.sil ? SFX.sus() : SFX[k](); vib(30); } px = null; }; m.addEventListener('pointerup', up); m.addEventListener('pointercancel', () => px = null);
}
window.__mk = { get s() { return { k, tab, pre, on }; }, pose(y, p) { yaw = y; pit = p; dragT = 99; vyaw = 0; focT = 0; }, tick(n) { for (let i = 0; i < n; i++) step3(1 / 30); } };
