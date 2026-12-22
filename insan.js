// Son Siper - Liman Savunması: karşıdan gelen insan düşmanlar, havada vurulabilen bomba/asit, Türkçe bağırışlar
import * as THREE from './three.module.min.js';
import * as Bm from './bot.js';
import * as H from './his.js';
import { M, sniperBody, pistolBody } from './guns.js';
import { lmgBody } from './guns2.js';

let X = null, ASIL = null; // ASIL: hazır parçalar (ilk kullanımda üretilir)
export const anim = Bm.anim;
export const init = x => { X = x; }, ready = Bm.ready;
const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Görünüş ----------
const L = (c, r = .75, m = .1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function parts() {
  if (ASIL) return ASIL; const P = ASIL = {};
  // kalkan: hafif bombeli çelik levha, zırhlı camlı
  { const g = new THREE.Group(), s = new THREE.PlaneGeometry(.66, 1.12, 14, 22), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -x * x * .55); } s.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 256; c.height = 434; const x = c.getContext('2d'); x.fillStyle = '#23272b'; x.fillRect(0, 0, 256, 434); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '190,190,185' : '0,0,0'},${Math.random() * .22})`; x.lineWidth = Math.random() * 2; const a = Math.random() * 256, b = Math.random() * 434; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-26, 26), b + rnd(-26, 26)); x.stroke(); }
    x.strokeStyle = '#0c0e10'; x.lineWidth = 12; x.strokeRect(6, 6, 244, 422); x.fillStyle = '#5a6a70'; x.fillRect(58, 48, 140, 58); x.fillStyle = 'rgba(200,225,235,.35)'; x.beginPath(); x.moveTo(70, 104); x.lineTo(104, 50); x.lineTo(130, 50); x.lineTo(96, 104); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 8; x.strokeRect(58, 48, 140, 58);
    x.fillStyle = '#b8261c'; x.font = '800 54px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.fillText('ÇETE', 128, 262); x.fillRect(40, 282, 176, 10); for (const [a, b] of [[22, 22], [234, 22], [22, 412], [234, 412], [22, 217], [234, 217]]) { x.fillStyle = '#6a7076'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); }
    for (let i = 0; i < 9; i++) { const a = rnd(20, 236), b = rnd(120, 420), q = x.createRadialGradient(a, b, 1, a, b, 11); q.addColorStop(0, '#0a0a0a'); q.addColorStop(.4, '#a8aaa8'); q.addColorStop(1, 'rgba(120,120,120,0)'); x.fillStyle = q; x.fillRect(a - 12, b - 12, 24, 24); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; g.add(new THREE.Mesh(s, new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .45, side: 2 }))); P.shield = g; }
  { const g = new THREE.Group(), b = new THREE.Shape(); b.moveTo(0, 0); b.lineTo(.026, 0); b.lineTo(.03, .15); b.lineTo(.004, .215); b.lineTo(0, .19); b.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(b, { depth: .004, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }), L(0xc9d0d4, .22, .95)); g.add(m); const h = new THREE.Mesh(new THREE.CylinderGeometry(.014, .016, .12, 10), L(0x1b1b1b, .8)); h.position.set(.013, -.06, .002); g.add(h); const q = new THREE.Mesh(new THREE.BoxGeometry(.06, .012, .022), L(0x3a3d40, .4, .8)); q.position.set(.013, 0, .002); g.add(q); P.knife = g; }
  P.gren = (() => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(.038, 10, 8), L(0x4a5a30, .55, .3)); a.scale.y = 1.25; g.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .03, 8), L(0x9a9a92, .4, .8)); b.position.y = .055; g.add(b); return g; })();
  for (const [n, f] of [['keskin', sniperBody], ['tabanca', pistolBody], ['makineli', lmgBody]]) { const b = f(); P[n] = b.g; P[n].userData.muzzle = b.muzzle; }
  return P; }
const LOOK = { ipiyade: 0xc9cfae, ikosan: 0xb98a78, ikalkan: 0x8a929c, ibomba: 0xd8b070, ikeskin: 0x86985e, ipatron: 0x6a4a4a };

// g yapısı bot.js ile aynıdır (userData.z)
export function build(kind) {
  const g = Bm.build('bot'), z = g.userData.z, P = parts(), boss = kind === 'ipatron', add = (o, x, y, zz, b = z.body) => { o.position.set(x, y, zz); b.add(o); return o; };
  z.m.traverse(o => { if (o.isSkinnedMesh && o.name === 'vanguard_Mesh') o.material.color.setHex(LOOK[kind]); if (o.isSkinnedMesh && o.name === 'vanguard_visor') { o.material.color.setHex(boss ? 0x400000 : 0x141414); if (boss) z.visor = o.material; } });
  if (boss) { z.sc = 1.3; z.body.scale.setScalar(1.3); z.body.position.y = -1.05 * 1.3; z.sh.scale.setScalar(1.35); z.sh.position.y = -1.04 * 1.3; z.w = 1.15; }
  const swap = n => { z.gun.visible = false; const h = new THREE.Group(), q = P[n].clone(true); q.rotation.y = 0; h.add(q); h.position.copy(z.gun.position); h.rotation.y = Math.PI; h.userData.muzzle = P[n].userData.muzzle; z.body.add(h); z.body.remove(z.gun); z.gun = h; };
  const tm = L(0x15171a, .8);
  if (kind === 'ikosan') { z.pose = 'bicak'; z.body.remove(z.gun); const k = P.knife.clone(true); k.scale.setScalar(130); k.position.set(0, 9, 3); k.rotation.set(1.35, 0, 0); z.B.RightHand.add(k); const b = new THREE.Mesh(new THREE.TorusGeometry(10.6, 1.7, 8, 24), L(0xb3221a, .85, 0)); b.rotation.x = Math.PI / 2; b.position.set(0, 14.5, 1.5); z.B.Head.add(b); }
  if (kind === 'ikalkan') { swap('tabanca'); z.pose = 'kalkan'; const s = P.shield.clone(true); z.shield = add(s, .02, .98, .5); }
  if (kind === 'ibomba') { const or = L(0xd8641a, .7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(P.gren.clone(true), s * .1, 1.16 + i * .1, .2).rotation.x = .3; const bag = add(new THREE.Mesh(new THREE.BoxGeometry(.36, .42, .2, 2, 2, 2), L(0x5c4c2c, .9)), 0, 1.3, -.25); bag.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.37, .06, .21), or))); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .34, 10), or); r.position.set(s * .1, .3, 0); bag.add(r); } }
  if (kind === 'ikeskin') { swap('keskin'); const lm = [L(0x4c5a2e, 1, 0), L(0x6a6a3a, 1, 0), L(0x37431f, 1, 0)]; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, h = Math.random(), c = new THREE.Mesh(new THREE.ConeGeometry(1.5, rnd(9, 17), 3), lm[i % 3]), r = 11.5 - h * 7; c.position.set(Math.cos(a) * r, 6 + h * 16, Math.sin(a) * r + 1); if (Math.sin(a) > .35 && h < .75) continue; c.rotation.set(Math.PI + Math.sin(a) * .5, 0, -Math.cos(a) * .5); z.B.Head.add(c); }
    const m = new THREE.MeshBasicMaterial({ color: 0xff1a10, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), m); l.geometry.rotateX(Math.PI / 2); l.geometry.translate(0, 0, .5); l.visible = false; l.frustumCulled = false; z.laser = l; }
  if (boss) { swap('makineli'); z.gun.scale.setScalar(1.25); const am = L(0x2a1614, .55, .5), rd = L(0x8a1a12, .5, .4); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(15, 18, 10, 0, 6.3, 0, 1.45), am); p.scale.set(1, .8, 1.1); p.position.set(0, 4, 0); p.rotation.z = -s * .3; z.B[s < 0 ? 'LeftArm' : 'RightArm'].add(p); const st = new THREE.Mesh(new THREE.TorusGeometry(14.4, 1.1, 6, 24), rd); st.rotation.x = Math.PI / 2; p.add(st); }
    const pack = add(new THREE.Mesh(new THREE.BoxGeometry(.42, .5, .24), am), 0, 1.32, -.28); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .52, 12), rd); c.position.set(s * .13, .06, -.13); pack.add(c); } const plate = add(new THREE.Mesh(new THREE.BoxGeometry(.4, .34, .06, 1, 1, 1), am), 0, 1.32, .2); plate.rotation.x = -.1; const e = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .07), rd); plate.add(e); }
  g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.frustumCulled = false; }); return g; }
export function muzzle(g) { const G = g.userData.z.gun, m = G.userData.muzzle; if (!m) return Bm.muzzle(g); G.updateWorldMatrix(true, true); const q = m.isVector3 ? m.clone() : V(...m); return G.children[0].localToWorld(q); }
export function shieldOff(g) { const z = g.userData.z; if (z.shield) { z.shield.visible = false; z.pose = null; } }
export function gone(d) { const z = d.g.userData.z; if (z.laser) { z.laser.visible = false; X.scene.remove(z.laser); } }

// ---------- Bağırışlar ----------
const VO = { saldir: 'HADİ, SALDIRIN!', vur: 'VURUN! VURUN!', ilerle: 'İLERLEYİN! DURMAYIN!', bomba: 'BOMBA ATIYORUM!', bomba2: 'AL SANA BOMBA!', sarjor: 'Şarjör değiştiriyorum!', kayip: 'Adamı kaybettik!', vuruldum: 'Vuruldum!', bitti: 'İşin bitti!', buldum: 'Seni buldum!', siper: 'SİPER ALIN!', keskin: 'Keskin nişancı hazır!', patron: 'Buradan sağ çıkamazsın!', kanat: 'KANATTAN SARIN!', kalkan: 'KALKANLI ÖNE!', liman: 'Limanı alacağız! Hücum!' };
let vT = -9, now = 0; const vK = {};
export function say(k, d, force, net) {
  if (!net) { if (X.CO.cl) return; if (now - vT < (force ? .6 : 2.8) || now - (vK[k] ?? -99) < (force ? 3 : 11)) return; }
  if (!d) { const l = X.drones.filter(o => o.hu && !o.dead); d = l[Math.random() * l.length | 0]; if (!d) return; }
  vT = now; vK[k] = now; d.bub = { t: VO[k], life: 2.4 }; H.at(d.g.position, () => X.Ex.ses('v_' + k, Math.max(.6, Math.min(1, 12 / Math.max(6, d.dist))), 1)); if (X.CO.on && !X.CO.cl) X.CO.send({ t: 'vo', k, id: d.id || 0 }); }
export function wave(n) { vT = now - 9; setTimeout(() => { if (X.G.on && X.G.mode === 'insan') say(n % 5 === 0 ? 'patron' : n % 7 === 1 && X.map().region === 1 ? 'liman' : ['saldir', 'ilerle', 'vur', 'kanat'][n % 4], null, true); }, 4200); }
export function lost() { if (Math.random() < .4) say('kayip'); }
export function hurtSay(d) { if (Math.random() < .16) say('vuruldum', d); }

// ---------- Uçan bomba ve asit (havada vurulabilir) ----------
const PJ = []; let pid = 0; const DUR = { bomba: 1.75, asit: 1.25 };
const acidM = new THREE.MeshStandardMaterial({ color: 0x8dff2a, emissive: 0x4fae10, emissiveIntensity: 1.1, roughness: .25 });
export function throwP(k, from, d, dmg, o) { // o: ağdan gelen {i,m}
  const g = new THREE.Group(); if (k === 'bomba') { const b = parts().gren.clone(true); b.scale.setScalar(2.1); g.add(b); } else for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(i ? .05 : .1, 10, 8), acidM); if (i) b.position.set(rnd(-.12, .12), rnd(-.1, .1), rnd(-.12, .12)); g.add(b); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glowTex(), color: k === 'bomba' ? 0xff3a1a : 0x7dff2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .6 })); gl.scale.setScalar(k === 'bomba' ? .5 : .6); g.add(gl);
  const m = o ? X.CO.loc(o.m) : X.CO.on ? X.CO.pick(d) : 0, t = m ? X.CO.matePos(m) : X.camera.position.clone(); if (k === 'bomba') { const u = V(from.x - t.x, 0, from.z - t.z).normalize(); t.addScaledVector(u, m ? .9 : 3); t.y -= 1.15; t.x += rnd(-.5, .5); } else t.add(V(0, -.15, m ? 0 : -.35));
  const q = { i: o ? o.i : ++pid, k, g, gl, a: from.clone(), b: t, t: 0, dur: DUR[k] * Math.max(.75, Math.min(1.25, from.length() / 11)), m, dmg, arc: k === 'bomba' ? 2.3 : .9 }; g.position.copy(from); X.scene.add(g); PJ.push(q);
  if (X.CO.on && !o) X.CO.send({ t: 'pj', i: q.i, k, f: [from.x, from.y, from.z].map(v => Math.round(v * 100) / 100), m });
  if (k === 'asit') X.Ex.ses('x_tukur', 1); return q; }
const drop = q => { X.scene.remove(q.g); q.g.traverse(o => { if (o.isSprite) o.material.dispose(); }); const i = PJ.indexOf(q); if (i >= 0) PJ.splice(i, 1); };
export function clearP() { while (PJ.length) drop(PJ[0]); }
export function updP(dt) { now += dt;
  for (const q of PJ.slice()) { q.t += dt; const k = Math.min(1, q.t / q.dur); q.g.position.lerpVectors(q.a, q.b, k); q.g.position.y += q.arc * 4 * k * (1 - k); q.g.rotation.x += dt * 8; q.g.rotation.z += dt * 5; q.gl.material.opacity = .45 + .4 * Math.sin(q.t * (12 + k * 30));
    if (q.k === 'asit' && (q.s = (q.s || 0) - dt) <= 0) { q.s = .07; X.spark(q.g.position, 0x8dff2a, 3, .5, .35, .1); }
    if (k >= 1) { const p = q.g.position.clone(); drop(q); if (q.k === 'bomba') bum(p); else { X.spark(p, 0x8dff2a, 26, 2.4, .5, .16); X.Ex.ses('x_patla', .5, 1.3); if (!q.m) splat(); }
      if (!X.CO.cl) { if (q.m) X.CO.send({ t: 'h', id: 0, k: 'p', m: q.m, n: Math.round(q.dmg * X.Ex.diff().dmg) }); else { H.kim(q.a); X.hurt(q.dmg); } if (!X.G.on) return; } } } }
const bum = p => { X.spark(p, 0xffa020, 44, 5, .6, .4); X.spark(p, 0xffe080, 18, 7, .35, .3); X.flash(p, 0xffc060, 3.6, .3); X.smoke(p, 4, 1.05); H.patla(p, .8); H.at(p, X.SFX.boom); X.shake(6); };
function pop(q) { const p = q.g.position.clone(); drop(q); if (q.k === 'bomba') bum(p); else { X.spark(p, 0x8dff2a, 30, 3, .5, .18); X.Ex.ses('x_patla', .5, 1.4); } return p; }
// nişan çizgisinde uçan bomba var mı? vurulursa havada patlar
export function shootP(fwd, tol) { for (const q of PJ) { const p = q.g.position, L = p.length(); if (fwd.angleTo(p.clone().normalize()) < Math.atan(.2 / L) + tol) { if (X.CO.on) X.CO.send({ t: 'px', i: q.i }); const at = pop(q); X.G.score += 15; X.popText(at, 'HAVADA! +15', '#ffd54a'); if (q.k === 'bomba' && !X.CO.cl) for (const d of X.drones.slice()) if (!d.dead && d.hu && d.g.position.distanceTo(at) < 2.6) X.damage(d, 14, false, null, false, true); return at; } } return null; }
export const net = { pj(m) { throwP(m.k === 'bomba' ? 'bomba' : 'asit', V(+m.f[0] || 0, +m.f[1] || 0, +m.f[2] || 0), null, 0, { i: m.i, m: m.m | 0 }); }, px(m) { const q = PJ.find(o => o.i === m.i); if (q) pop(q); }, vo(m) { if (!VO[m.k]) return; const d = X.drones.find(o => o.id === m.id && !o.dead); say(m.k, d, true, true); } };
let aT = null; function splat() { const e = document.getElementById('acid'); e.style.transition = 'none'; e.style.opacity = 1; e.style.backgroundPosition = `${rnd(0, 100) | 0}% ${rnd(0, 100) | 0}%`; clearTimeout(aT); aT = setTimeout(() => { e.style.transition = 'opacity 1.5s'; e.style.opacity = 0; }, 350); }

// ---------- Davranış ----------
const pos = d => [-Math.sin(d.yaw) * d.dist, -Math.cos(d.yaw) * d.dist];
function clear(x0, z0, x1, z1, y = -.75) { const m = X.map(); if (!m) return true; const v = V(x1 - x0, 0, z1 - z0), l = v.length(); if (l < .05) return true; return !m.hit(v.multiplyScalar(1 / l), l, false, V(x0, y, z0)); }
function sees(x, z) { const m = X.map(); if (!m) return true; const v = V(x, -.25, z), l = v.length(); const h = m.hit(v.multiplyScalar(1 / l), l); return !h || h.t > l - .3; }
function spot(d, r0, r1) { // görüşü açık, yolu boş ve arkadaşından uzak bir ateş noktası
  const [x0, z0] = pos(d), m = X.map(); for (let i = 0; i < 40; i++) { const a = rnd(-.85, .85), r = rnd(r0, r1), x = -Math.sin(a) * r, z = -Math.cos(a) * r; if (Math.abs(x) > 6.6 || (m && m.inside(V(x, -.7, z))) || !sees(x, z) || !clear(x0, z0, x, z)) continue; if (i < 26 && X.drones.some(o => o !== d && o.hu && !o.dead && o.to && Math.hypot(o.to[0] - x, o.to[1] - z) < 1.6)) continue; return [x, z]; } return null; }
export function start(d) { const T = d.T, k = d.type; Object.assign(d, { hu: true, st: 'yol', t: 0, n: 0, r: k === 'ipatron' ? 12 : k === 'ibomba' ? 14 : 16, sh: T.sh ? T.sh * (1 + X.G.wave * .05) : 0, open: false, atkT: .35, hitAt: 0, thr: rnd(1, 2.5) }); if (k === 'ikalkan') say('kalkan', d); if (k === 'ikeskin') say('keskin', d); if (k === 'ipatron') setTimeout(() => say('patron', d, true), 2500); }
function next(d) { const lo = d.type === 'ipatron' ? 8 : d.type === 'ibomba' ? 10 : 6.5; d.st = 'yol'; d.t = 0; d.charge = 0; const p = spot(d, Math.max(lo, d.r - 4), d.r) || spot(d, lo, 19); d.r = Math.max(lo + 1.5, d.r - rnd(1, 2.6)); if (p) { d.path = [p]; d.to = p; } else { d.st = 'nisan'; } }
// düşman mermisi: isabet kararı oda sahibinde
function shot(d, dmg, acc, col = 0xffd27a) { const CO = X.CO, from = muzzle(d.g), hit = Math.random() < acc * Math.max(.7, Math.min(1.25, 9 / d.dist)) * (1 + Math.min(.4, X.G.wave * .02)), mate = CO.on && CO.hitMate(d, hit ? dmg : 0, 'b'), to = (mate ? CO.matePos(mate) : X.camera.position.clone()).add(V(rnd(-1, 1) * (hit ? .12 : .9), hit ? -.25 : rnd(-.4, .8), rnd(-1, 1) * (hit ? .12 : .9)));
  X.beam(from, to, col, .09); X.flash(from, 0xffb347, .6, .08); Bm.kick(d.g); H.at(from, X.SFX.bot); if (!mate && hit) X.hurt(dmg); }
export function upd(d, dt) {
  const T = d.T, z = d.g.userData.z, k = d.type, G = X.G; d.t += dt; let mv = 'Idle', aim = false; const [x, zz] = pos(d);
  const go = (sp, run) => { mv = run ? 'Run' : 'Walk'; const p = d.path && d.path[0]; if (!p) return true; const dx = p[0] - x, dz = p[1] - zz, l = Math.hypot(dx, dz), s = sp * (z.hit > 0 ? .4 : 1) * (d.dist > 24 ? 1.4 : 1) * dt; if (l < Math.max(.18, s)) { d.path.shift(); return !d.path.length; } const nx = x + dx / l * s, nz = zz + dz / l * s; d.dist = Math.hypot(nx, nz); d.yaw = Math.atan2(-nx, -nz); return false; };
  if (k === 'ikosan') { const reach = 1.75; if (d.path && d.path.length) go(T.speed, true); else if (d.dist > reach) { d.dist = Math.max(reach, d.dist - T.speed * (z.hit > 0 ? .3 : 1) * dt); mv = 'Run'; } else { d.near = true; d.atkT -= dt; if (d.atkT <= 0) { d.atkT = 1.1; d.hitAt = .22; z.slash = .5; if (X.CO.on) X.CO.send({ t: 'za', id: d.id }); if (Math.random() < .5) say('bitti', d); } if (d.hitAt > 0 && (d.hitAt -= dt) <= 0) { if (!(X.CO.on && X.CO.hitMate(d, T.dmg, 'z'))) { X.SFX.claw(); X.clawMark(); X.shake(8); X.hurt(T.dmg); } if (!G.on) return; } } }
  else if (k === 'ikeskin') { if (d.st === 'yol') { if (go(T.speed, true)) { d.st = 'dinlen'; d.t = 0; } } else { aim = true; if (d.st === 'dinlen' && d.t > 1.6) { d.st = 'nisan'; d.t = 0; } else if (d.st === 'nisan') { d.charge = d.t * .55 + .001; if (d.t > 2.5) { d.charge = 0; d.st = 'dinlen'; d.t = -rnd(.3, 1.5); shot(d, T.dmg, .8, 0xffffff); X.SFX.keskin(); if (!G.on) return; } } } }
  else if (d.st === 'yol') { const run = k !== 'ipatron' && k !== 'ikalkan'; if (go(T.speed, run)) { d.st = 'nisan'; d.t = 0; d.n = 0; d.to = pos(d); if (k !== 'ikalkan' && !(X.map() ? sees(...d.to) : true)) next(d); } }
  else { aim = true;
    if (k === 'ibomba') { if (d.st === 'nisan') { d.charge = 0; if (d.t > .9) { d.st = 'at'; d.t = 0; z.thr = .7; say(Math.random() < .5 ? 'bomba' : 'bomba2', d, true); if (X.CO.on) X.CO.send({ t: 'za', id: d.id }); } } else if (d.st === 'at') { if (d.t > .42) { d.st = 'dinlen'; d.t = 0; throwP('bomba', d.g.position.clone().add(V(0, .75, 0)), d, T.dmg); } } else if (d.t > 2.6 + d.thr) { d.n++; d.n % 2 ? next(d) : (d.st = 'nisan', d.t = 0); } }
    else if (k === 'ikalkan') { if (d.st === 'nisan') { if (d.t > .9) { d.st = 'ates'; d.t = 0; d.n = 0; d.open = true; } } else if (d.st === 'ates') { if (d.t > .55 + d.n * .5) { d.n++; shot(d, T.dmg, T.acc); if (!G.on) return; } if (d.n >= 3 && d.t > 2.1) { d.open = false; next(d); if (d.st === 'nisan') d.t = -1; } } }
    else { const boss = k === 'ipatron', chg = boss ? 1.25 : 1.05 - Math.min(.35, G.wave * .03), N = boss ? 14 : 3, gap = boss ? .1 : .17;
      if (d.st === 'nisan') { d.charge = Math.max(.001, d.t); if (d.t > chg) { d.charge = 0; d.st = 'ates'; d.t = gap; d.n = 0; if (Math.random() < .15) say(G.hp < 40 ? 'bitti' : 'buldum', d); } }
      else if (d.st === 'ates') { if (d.t >= gap) { d.t = 0; d.n++; shot(d, T.dmg, T.acc); if (!G.on) return; } if (d.n >= N) { d.st = 'dinlen'; d.t = 0; if (boss && (d.bn = (d.bn || 0) + 1) % 2 === 0) for (const s of [-.5, .5]) throwP('bomba', d.g.position.clone().add(V(s, 1, 0)), d, 14); else if (Math.random() < .12) say('sarjor', d); } }
      else if (d.t > (boss ? 1.5 : .8)) next(d);
      if (boss && !d.half && d.hp < d.maxHp / 2) { d.half = true; say('siper', d, true); G.queue.push('ikosan', 'ikosan', 'ipiyade'); } } }
  pose(d, dt, mv, aim); }
// görüntü: hem oda sahibi hem misafir
export function pose(d, dt, mv, aim) {
  const z = d.g.userData.z; d.mv = mv; d.aim = aim; if (d.flashT > 0) { d.flashT -= dt; z.mat.emissive.setHex(d.flashT > 0 ? 0x8a2018 : 0); if (z.visor) z.visor.emissive.setHex(0xff1808); } if (d.bub && (d.bub.life -= dt) <= 0) d.bub = null;
  if (mv !== 'Idle') { d.stepT = (d.stepT || 0) - dt; if (d.stepT <= 0) { d.stepT = mv === 'Run' ? .3 : .5; X.SFX.step && H.at(d.g.position, () => X.SFX.step(Math.min(.8, 2.4 / d.dist))); } }
  if (z.shield) { const o = d.open ? 1 : 0; z.so = (z.so || 0) + (o - (z.so || 0)) * Math.min(1, dt * 8); z.shield.position.set(.02 + z.so * .34, .98 - z.so * .12, .5 - z.so * .1); z.shield.rotation.y = z.so * .75; if (d.sh <= 0 && z.shield.visible) shieldOff(d.g); }
  Bm.anim(d.g, dt, mv, aim); X.placeZ(d); if (mv === 'Idle' || !d.path || !d.path.length) d.g.lookAt(0, d.g.position.y, 0);
  if (z.laser) { const l = z.laser, on = aim && d.charge > 0; if (on) { if (!l.parent) X.scene.add(l); const a = muzzle(d.g), b = X.camera.position.clone().add(V(.05, -.1, -.3)); l.position.copy(a); l.lookAt(b); const w = d.charge > 1 ? .007 : .003; l.scale.set(w, w, a.distanceTo(b)); l.material.opacity = d.charge > 1 ? .55 + .4 * Math.sin(d.t * 40) : .5; } l.visible = on; } }
// misafir: konum ve durum ağdan gelir
export const code = d => ({ Idle: 0, Walk: 1, Run: 2 }[d.mv] || 0) + (d.aim ? 4 : 0) + (d.open ? 8 : 0) + (d.sh > 0 ? 16 : 0);
export function fromCode(d, c) { d.mv = ['Idle', 'Walk', 'Run'][c & 3] || 'Idle'; d.aim = !!(c & 4); d.open = !!(c & 8); if (!(c & 16)) d.sh = 0; else if (!(d.sh > 0) && !d.shB) d.sh = 1; }
export function mirror(d, dt) { d.t = (d.t || 0) + dt; if (d.near) d.mv = 'Idle'; pose(d, dt, d.mv || 'Idle', !!d.aim); }
export function strike(d) { const z = d.g.userData.z; if (d.type === 'ibomba') z.thr = .7; else z.slash = .5; }

// bomba uyarısı ve konuşma balonu (2B katman)
export function draw(ox, dpr, screen) {
  for (const q of PJ) { const s = screen(q.g.position); if (!s.on) continue; const r = (15 + 12 * (1 - q.t / q.dur)) * dpr; ox.strokeStyle = q.k === 'bomba' ? 'rgba(255,60,40,.95)' : 'rgba(150,255,60,.95)'; ox.lineWidth = 3 * dpr; ox.beginPath(); ox.arc(s.x * dpr, s.y * dpr, r, 0, 7); ox.stroke(); ox.font = `800 ${12 * dpr}px "Baloo 2"`; ox.textAlign = 'center'; ox.fillStyle = '#fff'; ox.fillText(q.k === 'bomba' ? '💣 VUR!' : '☣ VUR!', s.x * dpr, s.y * dpr - r - 5 * dpr); }
  for (const d of X.drones) { if (!d.bub || d.dead) continue; const s = screen(V(d.g.position.x, d.g.position.y + 1.1 * d.g.userData.z.sc, d.g.position.z)); if (!s.on) continue; ox.font = `800 ${13 * dpr}px "Baloo 2"`; ox.textAlign = 'center'; const w = ox.measureText(d.bub.t).width + 14 * dpr, X0 = s.x * dpr, Y = s.y * dpr - 16 * dpr; ox.globalAlpha = Math.min(1, d.bub.life * 2); ox.fillStyle = 'rgba(12,14,18,.78)'; ox.beginPath(); ox.roundRect ? ox.roundRect(X0 - w / 2, Y - 15 * dpr, w, 20 * dpr, 6 * dpr) : ox.rect(X0 - w / 2, Y - 15 * dpr, w, 20 * dpr); ox.fill(); ox.fillStyle = '#ffe08a'; ox.fillText(d.bub.t, X0, Y); ox.globalAlpha = 1; } }
