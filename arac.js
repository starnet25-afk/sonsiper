// Son Siper - çete reisinin zırhlı aracı. Ön = +Z, taban y=0, metre
import * as THREE from './three.module.min.js';
import { Kit, M } from './guns.js';
import { lmgBody } from './guns2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
let mats = null, ana = null;
function boya(base, kir) { // askeri boya: leke, çizik, pas, toz
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 512, 512); const sar = (f) => { for (const a of [0, -512, 512]) for (const b of [0, -512, 512]) { x.save(); x.translate(a, b); f(); x.restore(); } };
  for (let i = 0; i < 90; i++) { const a = rnd(0, 512), b = rnd(0, 512), r = rnd(20, 90), d = Math.random() < .5; sar(() => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, d ? 'rgba(0,0,0,.16)' : kir); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); }
  for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(${Math.random() < .55 ? '165,160,150' : '10,10,10'},${rnd(.05, .3)})`; x.lineWidth = rnd(.4, 1.6); const a = rnd(0, 512), b = rnd(0, 512); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-30, 30), b + rnd(-14, 14)); x.stroke(); }
  for (let i = 0; i < 70; i++) { const a = rnd(0, 512), b = rnd(0, 512); x.fillStyle = `rgba(${95 + rnd(0, 40) | 0},${48 + rnd(0, 16) | 0},22,${rnd(.3, .8)})`; x.beginPath(); x.ellipse(a, b, rnd(1, 6), rnd(1, 4), rnd(0, 3), 0, 7); x.fill(); if (Math.random() < .4) x.fillRect(a - .8, b, 1.6, rnd(6, 26)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.06, .06); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function yazi() { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'); x.font = '800 150px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#b01c14'; x.fillText('ÇETE', 256, 146); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 320; i++) { x.fillStyle = `rgba(0,0,0,${rnd(.2, 1)})`; x.beginPath(); x.ellipse(rnd(0, 512), rnd(0, 192), rnd(1, 7), rnd(1, 3), rnd(0, 3), 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { x.fillStyle = '#b01c14'; x.fillRect(rnd(60, 450), 120, 4, rnd(20, 62)); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// sekiz köşeli kasa: alt dikdörtgen (w0; z a0..b0) ile üst dikdörtgen (w1; z a1..b1)
function kasa(w0, a0, b0, y0, w1, a1, b1, y1) { const P = [[-w0, y0, a0], [w0, y0, a0], [w0, y0, b0], [-w0, y0, b0], [-w1, y1, a1], [w1, y1, a1], [w1, y1, b1], [-w1, y1, b1]], F = [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4], [0, 1, 2, 3]], p = []; for (const f of F) for (const i of [0, 1, 2, 0, 2, 3]) p.push(...P[f[i]]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return g; }
function hazir(Bm) {
  if (ana) return; const zm = (c, k, o = {}) => new THREE.MeshStandardMaterial({ map: boya(c, k), roughness: .72, metalness: .28, vertexColors: true, ...o }), kum = 'rgba(150,128,92,.16)';
  mats = { z: zm('#4a4d44', kum), k: zm('#2b2d2c', kum), t: new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: .96, vertexColors: true }), cam: new THREE.MeshStandardMaterial({ color: 0x0b1216, roughness: .08, metalness: .7, vertexColors: true, emissive: 0x05090b }), far: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }), kor: new THREE.MeshBasicMaterial({ color: 0xff5a14 }), yan: new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: .98 }), yz: new THREE.MeshStandardMaterial({ map: yazi(), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }) };
  const k = new Kit(), Z = mats.z, K = mats.k;
  k.put(kasa(.72, -2.45, 2.2, .42, 1.12, -2.6, 2.45, .98), K, .5); k.put(kasa(1.12, -2.6, 2.45, .98, 1.12, -2.6, 2.4, 1.24), Z, .5); // gövde altı, V taban
  k.put(kasa(1.06, 1.0, 2.42, 1.24, .92, .95, 2.28, 1.56), Z, .6); // kaput
  k.put(kasa(1.1, -2.58, 1.1, 1.24, .92, -2.4, .42, 2.24), Z, .6); // kabin
  k.box(1.9, .05, 2.86, K, 0, 2.26, -.98, .015);
  // ön cam: iki eğik zırhlı panel ve çerçeve (eğim: 0,68 m'de 1 m)
  const eg = Math.atan2(.68, 1); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.72, .5, .05); g.rotateX(-eg); g.translate(s * .42, 1.86, .73); k.put(g, K, .5); const c = new THREE.BoxGeometry(.6, .36, .05); c.rotateX(-eg); c.translate(s * .42, 1.866, .745); k.put(c, mats.cam); for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(.022, .5, .02); b.rotateX(-eg); b.translate(s * .42 - .21 + i * .14, 1.88, .775); k.put(b, K, .3); } }
  // yanlar: mazgal camlar, kapı çizgileri, menteşe, basamak, yan çanta
  const yt = Math.atan2(.18, 1); for (const s of [-1, 1]) { const yan = (w, h, d, y, z, m, o = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(s * yt); g.translate(s * (1.1 - (y - 1.24) * .18 + o), y, z); k.put(g, m, .4); }; yan(.05, .26, .5, 1.92, -1.2, K, .005); yan(.05, .17, .4, 1.92, -1.2, mats.cam, .014); yan(.05, .26, .5, 1.92, -2, K, .005); yan(.05, .17, .4, 1.92, -2, mats.cam, .014); yan(.06, .06, .3, 1.52, -1.6, K, .02);
    k.box(.3, .05, 1.5, K, s * 1.2, .62, -.1, .012); for (const z of [1.55, -1.7]) { k.box(.36, .06, 1.3, K, s * 1.12, 1.2, z, .02); k.box(.34, .34, .05, K, s * 1.13, 1.04, z - .64, .01, -.25); }
    k.box(.2, .34, .46, mats.t, s * 1.16, 1.5, -2.2, .05); k.cyl(.055, 1.1, M.black, s * 1.02, 1.62, .2, 'z', 12); // egzoz
    k.cyl(.13, .1, K, s * .86, 1.08, 2.46, 'z', 20); k.cyl(.105, .03, mats.far, s * .86, 1.08, 2.52, 'z', 20); k.cyl(.05, .3, M.steel, s * .55, .72, 2.6, 'z', 10); }
  // ızgara, tampon, mahmuz
  k.box(1.2, .5, .06, M.hole, 0, 1.12, 2.43, .01); k.box(1.0, .3, .03, mats.kor, 0, 1.1, 2.44, 0); for (let i = 0; i < 7; i++) k.box(.055, .5, .08, K, -.54 + i * .18, 1.12, 2.48, .012);
  k.box(2.3, .26, .22, K, 0, .68, 2.62, .05); for (const s of [-1, 1]) { k.box(.07, .72, .09, M.steel, s * .66, .98, 2.72, .015); for (let i = 0; i < 2; i++) { const g = new THREE.ConeGeometry(.055, .3, 8); g.rotateX(Math.PI / 2); g.translate(s * (.25 + i * .6), .68, 2.86); k.put(g, M.steel); } } k.cyl(.045, 1.5, M.steel, 0, 1.3, 2.74, 'x', 12); k.cyl(.045, 1.5, M.steel, 0, .98, 2.74, 'x', 12);
  k.box(.28, .42, .2, mats.t, -.5, 2.02, -2.62, .04); k.cyl(.44, .26, mats.t, .3, 1.75, -2.68, 'z', 24); k.cyl(.02, 1.5, M.black, -.8, 3, -2.2, 'y', 6);
  k.cyl(.56, .16, K, 0, 2.34, -.75, 'y', 28); // kule halkası
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) k.cyl(.014, .02, M.steel, s * 1.125, 1.11, -2.45 + i * .19, 'x', 6);
  const body = k.done();
  // kule: zırh plakaları ve ağır makineli
  const q = new Kit(); for (const s of [-1, 1]) { const g = kasa(.03, -.45, .5, 0, .03, -.35, .42, .52); g.rotateY(s * -.12); g.translate(s * .5, .06, 0); q.put(g, Z, .5); const f = new THREE.BoxGeometry(.4, .56, .05); f.rotateX(-.16); f.rotateY(s * .35); f.translate(s * .31, .34, .53); q.put(f, Z, .5); } q.box(.09, .3, .09, M.steel, 0, .24, .42, .01); const kule = q.done(); const L = lmgBody(), mg = Bm.sade(L.g); mg.rotation.y = Math.PI; mg.scale.setScalar(1.7); mg.position.set(0, .4, .36); kule.add(mg); kule.userData.uc = [0, .46, 1.75];
  // tekerlek
  const w = new Kit(); w.turn([[-.17, .3], [-.17, .46], [-.13, .51], [.13, .51], [.17, .46], [.17, .3]], mats.t, 0, 0, 30); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.075, .05, .16); g.rotateY(s * .35); g.translate(0, .515, s * .075); g.rotateZ(i / 24 * 6.2832 + (s > 0 ? .13 : 0)); w.put(g, mats.t, .3); } w.cyl(.31, .26, mats.k, 0, 0, 0, 'z', 24); w.cyl(.12, .36, M.steel, 0, 0, 0, 'z', 14); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; w.cyl(.024, .3, M.steel, Math.cos(a) * .21, Math.sin(a) * .21, 0, 'z', 6); } const wg = w.done(); wg.children.forEach(m => m.geometry.rotateY(Math.PI / 2));
  // sağ kapı (reis buradan iner)
  const d = new Kit(); { const g = kasa(.03, -.95, .02, -.0, .03, -.95, -.2, .92); d.put(g, Z, .6); d.box(.05, .24, .5, mats.k, .02, .62, -.5, .01); d.box(.05, .15, .4, mats.cam, .035, .62, -.5, 0); d.box(.05, .05, .2, M.steel, .05, .3, -.78, .01); } const kapi = d.done();
  ana = { body, kule, wg, kapi }; }
const TK = [[-1.0, 1.55], [1.0, 1.55], [-1.0, -1.7], [1.0, -1.7]];
export function build(Bm) {
  hazir(Bm); const g = new THREE.Group(), body = new THREE.Group(), ic = new THREE.Group(); g.add(body); body.position.y = -1.05; body.add(ic); ic.add(ana.body.clone());
  const kule = ana.kule.clone(); kule.position.set(0, 2.42, -.75); ic.add(kule); const kapi = new THREE.Group(); kapi.add(ana.kapi.clone()); kapi.position.set(1.13, 1.26, .6); kapi.rotation.z = Math.atan2(.18, 1); kapi.rotation.order = 'YXZ'; ic.add(kapi);
  const tek = TK.map(([x, z], i) => { const p = new THREE.Group(), w = ana.wg.clone(); p.add(w); p.position.set(x, .515, z); body.add(p); p.userData.w = w; return p; });
  for (const s of [-1, 1]) { const y = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .47), mats.yz); y.position.set(s * 1.055, 1.6, -1.2 - (s > 0 ? .5 : 0)); y.rotation.set(0, s * Math.PI / 2, 0); y.rotation.order = 'ZYX'; y.rotation.z = s * Math.atan2(.18, 1); ic.add(y); }
  const n = Bm.build('bot', 'm1'), nz = n.userData.z; nz.gun.visible = false; nz.sh.visible = false; n.position.set(0, 1.05 + 1.52 - .06, -.95); ic.add(n); // nişancı kulede: beline kadar içeride
  const Head = new THREE.Object3D(); Head.position.set(0, 1.35, .2); body.add(Head); const isik = []; for (const s of [-1, 1]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlak(), color: 0xffe9b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 })); sp.scale.setScalar(.9); sp.position.set(s * .86, 1.08, 2.62); ic.add(sp); isik.push(sp); }
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.6), new THREE.MeshBasicMaterial({ map: parlak(), color: 0, transparent: true, opacity: .75, depthWrite: false })); sm.rotation.x = -Math.PI / 2; sm.position.y = .02; body.add(sm);
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  g.userData.z = { arac: 1, sc: 1, B: { Head }, hd: [0, 0, 0], body, ic, kule, kapi, tek, n, isik, w: 3, hit: 0, t: 0, ka: 0, mat: { emissive: { setHex() { } } }, sh: sm }; return g; }
let _p = null; function parlak() { if (_p) return _p; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return _p = new THREE.CanvasTexture(c); }

// ---------- İsabet: araç uzayında ışın; parça: 0 zırh, 3/4 ön teker, 5 motor, 6 nişancı ----------
const o = V(0, 0, 0), dd = V(0, 0, 0), mi = new THREE.Matrix4(), q0 = V(0, 0, 0);
const kure = (c, r) => { q0.copy(c).sub(o); const b = q0.dot(dd), h = q0.lengthSq() - b * b; return b > 0 && h < r * r ? b - Math.sqrt(r * r - h) : null; };
const kutu = (a, b) => { let t0 = 0, t1 = 1e9; for (const k of ['x', 'y', 'z']) { if (Math.abs(dd[k]) < 1e-7) { if (o[k] < a[k] || o[k] > b[k]) return null; continue; } let p = (a[k] - o[k]) / dd[k], q = (b[k] - o[k]) / dd[k]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return null; } return t0; };
export function isin(g, fwd, tol = 0) { const z = g.userData.z; z.body.updateWorldMatrix(true, false); mi.copy(z.body.matrixWorld).invert(); o.set(0, 0, 0).applyMatrix4(mi); dd.copy(fwd).transformDirection(mi); const L = o.length(), e = tol * L; let r = null; const kat = (t, p) => { if (t != null && (!r || t < r.t)) r = { t, p }; };
  kat(kutu(V(-1.15, .42, -2.6), V(1.15, 1.56, 2.6)), 0); kat(kutu(V(-1.05, 1.5, -2.55), V(1.05, 2.3, .8)), 0); kat(kutu(V(-.58, 2.3, -1.2), V(.58, 2.86, -.2)), 0);
  const on = (t, p) => { if (t != null && (!r || t < r.t + .75)) r = { t, p }; }; if (!z.sol) on(kure(V(-1.05, .5, 1.6), .5 + e), 3); if (!z.sag) on(kure(V(1.05, .5, 1.6), .5 + e), 4); on(kutu(V(-.6 - e, .86 - e, 2.3), V(.6 + e, 1.38 + e, 2.6)), 5); if (!z.noNis) { const h = kure(V(0, 3.12, -.92), .24 + e), b = kure(V(0, 2.72, -.95), .33 + e); if (h != null) r = { t: h, p: 6 }; else if (b != null && (!r || b < r.t + .3)) r = { t: b, p: 6 }; } return r; }
export function uzak(g, p) { const z = g.userData.z; z.body.updateWorldMatrix(true, false); const l = z.body.worldToLocal(p.clone()); return Math.hypot(Math.max(0, Math.abs(l.x) - 1.15), Math.max(0, .4 - l.y, l.y - 2.4), Math.max(0, Math.abs(l.z) - 2.6)); }
export const yer = (g, x, y, z) => { const b = g.userData.z.body; b.updateWorldMatrix(true, false); return b.localToWorld(V(x, y, z)); };
// ---------- Yanmış enkaz ----------
export function yak(g) { const z = g.userData.z; z.ic.traverse(m => { if (m.isMesh && !m.isSkinnedMesh) m.material = m.material === mats.cam || m.material === mats.yz ? m.material : mats.yan; if (m.isSprite) m.visible = false; }); for (const p of z.tek) p.traverse(m => { if (m.isMesh) m.material = mats.yan; }); z.n.visible = false; z.ic.rotation.set(.03, 0, .05); z.ic.position.y = -.16; z.kule.position.x += .7; z.kule.position.y -= .12; z.kule.rotation.set(.5, .8, .6); }
export const atesYeri = [[0, 1.6, 1.7], [-.4, 2.3, -.7], [.5, 1.7, -1.8]];
