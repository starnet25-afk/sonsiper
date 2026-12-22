// Dron Avcısı - birinci şahıs 3D silah ve eller
import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './addons/RoundedBoxGeometry.js';
import { RoomEnvironment } from './addons/RoomEnvironment.js';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { rifleBody, shotgunBody, sniperBody, pistolBody } from './guns.js';
import { smgBody, revolverBody, lmgBody, rocketBody, attach, paint } from './guns2.js';
import { agirBody, seriBody, bullpupBody, tamburluBody } from './guns3.js';

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, .01, 10);
let envReady = false;
const sunL = new THREE.DirectionalLight(0xffffff, 1.4); sunL.position.set(.6, 1, .5); scene.add(sunL);
const fillL = new THREE.DirectionalLight(0x9fb8ff, .5); fillL.position.set(-1, .2, .3); scene.add(fillL);
const flashL = new THREE.PointLight(0xffb347, 0, 1.2, 2); scene.add(flashL);

// ---------- Malzemeler ----------
const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0x34383c, metalness: .9, roughness: .32 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x17191b, metalness: .75, roughness: .45 }),
  poly: new THREE.MeshStandardMaterial({ color: 0x222427, metalness: .05, roughness: .72 }),
  tan: new THREE.MeshStandardMaterial({ color: 0x8b7656, metalness: .05, roughness: .66 }),
  olive: new THREE.MeshStandardMaterial({ color: 0x4d523c, metalness: .05, roughness: .7 }),
  bright: new THREE.MeshStandardMaterial({ color: 0x8d9399, metalness: 1, roughness: .22 }),
  glove: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, metalness: 0, roughness: .85 }),
  knuckle: new THREE.MeshStandardMaterial({ color: 0x2f3134, metalness: .1, roughness: .6 }),
  sleeve: new THREE.MeshStandardMaterial({ color: 0x2f342b, metalness: 0, roughness: .95 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x5fb6ff, metalness: .2, roughness: .05, transparent: true, opacity: .35, emissive: 0x0a2a44, emissiveIntensity: .6 }),
  lens: new THREE.MeshStandardMaterial({ color: 0x2b5fa8, metalness: .6, roughness: .05, emissive: 0x0d2550, emissiveIntensity: .8 }),
  dot: new THREE.MeshBasicMaterial({ color: 0xff2a1a }),
};
function rb(w, h, d, mat, x = 0, y = 0, z = 0, r) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r == null ? Math.min(w, h, d) * .18 : r), mat); m.position.set(x, y, z); return m; }
function bx(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(r1, r2, len, mat, x = 0, y = 0, z = 0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; }
function cap(r, len, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
function add(g, ...ms) { for (const m of ms) g.add(m); return ms[0]; }

// ---------- Eller (gerçek el modeli, eldivenli; parmaklar burada bükülür) ----------
function limb(r, a, b, mat, r2 = r * 1.45) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); const g = new THREE.CylinderGeometry(r2, r, L, 28, 40); // a = bilek, b = dirsek
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / L + .5, an = Math.atan2(p.getZ(i), p.getX(i)); const w = 1 + .045 * Math.sin(y * 46 + Math.sin(an * 2) * 1.6) * (1 - y * .5) + .03 * Math.sin(y * 21 + an * 3) + (y < .04 ? .06 : 0); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
function clothTex() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#4b4a3b'; x.fillRect(0, 0, n, n);
  const cs = ['#33372a', '#6a6550', '#26281f', '#565c42']; for (let i = 0; i < 46; i++) { x.fillStyle = cs[i % 4]; const px = Math.random() * n, py = Math.random() * n; for (const ox of [0, -n]) for (const oy of [0, -n]) { x.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283, r = 9 + ((i * 7 + j * 13) % 17); x.lineTo(px + ox + n * .5 * (ox ? 1 : 0) + Math.cos(a) * r * 1.7, py + oy + n * .5 * (oy ? 1 : 0) + Math.sin(a) * r); } x.fill(); } }
  x.globalAlpha = .07; for (let i = 0; i < n; i += 2) { x.fillStyle = i % 4 ? '#000' : '#fff'; x.fillRect(i, 0, 1, n); x.fillRect(0, i, n, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 5); t.colorSpace = THREE.SRGBColorSpace; return t; }
M.sleeve.map = clothTex(); M.sleeve.color.setHex(0xffffff); M.sleeve.side = THREE.DoubleSide;
function leather() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 118 + Math.random() * 60; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }
M.glove.bumpMap = leather(); M.glove.bumpScale = .6; M.glove.color.setHex(0x2a2825); M.glove.roughness = .7;
const loader = new GLTFLoader(), load = u => new Promise((ok, no) => loader.load(u, ok, undefined, no));
const FING = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const hands = {}; // {L,R}: kemikli kaynak
function poseHand(root, side, curl, spread = [0, 0, 0, 0, 0]) { // kemikler düz listede: her parmak için zincir döndürme
  const B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o; }); const sg = side === 'R' ? -1 : 1;
  const wr = B['wrist'].position.clone();
  FING.forEach((f, fi) => {
    const names = f === 'thumb' ? ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
    const bs = names.map(n => B[f + '-' + n]), P = bs.map(b => b.position.clone()), Q = bs.map(b => b.quaternion.clone()), rot = new THREE.Quaternion();
    const pos = P.map(p => p.clone()); const cs = curl[fi];
    const start = f === 'thumb' ? 0 : 1;
    for (let j = start; j < bs.length - 1; j++) {
      const dir = P[j + 1].clone().sub(P[j]).normalize(); let ax = f === 'thumb' ? new THREE.Vector3(sg * -.35, -.2, .9).normalize() : new THREE.Vector3(0, 0, 1);
      if (f !== 'thumb') ax.addScaledVector(dir, -ax.dot(dir)).normalize();
      const q = new THREE.Quaternion().setFromAxisAngle(ax, sg * cs[j - start]); if (j === start && spread[fi]) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), spread[fi]));
      const old = rot.clone(); rot.copy(old).multiply(q);
      for (let m = j + 1; m < bs.length; m++) pos[m].copy(pos[j]).add(P[m].clone().sub(P[j]).applyQuaternion(rot));
      bs[j].quaternion.copy(rot).multiply(Q[j]); if (j === bs.length - 2) bs[j + 1].quaternion.copy(rot).multiply(Q[j + 1]);
    }
    bs.forEach((b, m) => b.position.copy(pos[m]));
  });
}
function mkHand(side, curl, spread) { const h = new THREE.Group(); // modeller yüklenince dolar
  hands.ready.then(() => { const r = hands[side].clone(); r.traverse(o => { if (o.isSkinnedMesh) { o.material = M.glove; o.frustumCulled = false; } }); const inner = new THREE.Group(); inner.add(r); h.add(inner); reskin(hands[side], r); poseHand(r, side, curl, spread); r.updateMatrixWorld(true); });
  return h; }
function reskin(src, dst) { const map = {}; dst.traverse(o => map[o.name] = o); const sm = []; src.traverse(o => { if (o.isSkinnedMesh) sm.push(o); }); let i = 0; dst.traverse(o => { if (o.isSkinnedMesh) { const s = sm[i++]; o.bind(new THREE.Skeleton(s.skeleton.bones.map(b => map[b.name]), s.skeleton.boneInverses), s.bindMatrix); } }); }
hands.ready = Promise.all([load('./models/hand_left.glb'), load('./models/hand_right.glb')]).then(([l, r]) => { hands.L = l.scene; hands.R = r.scene; });
const HP = window.__HP = {
  R: { p: [-.012, -.012, .032], r: [Math.PI / 2 - .12, .0, 0], curl: [[.1, .25, .3], [.35, .5, .25], [.95, 1.25, .7], [1.0, 1.3, .7], [1.05, 1.3, .7]] },
  L: { p: [0, 0, 0], r: [0, .35, Math.PI / 2], curl: [[.0, .1, .1], [.55, .8, .5], [.6, .85, .5], [.65, .9, .5], [.7, .9, .5]] },
};
function hand(g, side, o = {}) { const d = HP[side], h = new THREE.Group(); h.name = 'el'; const m = mkHand(side, o.curl || d.curl, o.spread); m.rotation.set(...(o.r || d.r)); m.position.set(...(o.p || d.p)); h.add(m);
  const t = o.thin || 1; if (o.arm) h.add(limb(.034 * t, o.arm[0], o.arm[1], M.sleeve)), h.add(limb(.0335 * t, o.arm[0], [o.arm[0][0] * .85 + o.arm[1][0] * .15 * 0 + o.arm[0][0] * .15, o.arm[0][1], o.arm[0][2]].map((v, i) => o.arm[0][i] + (o.arm[1][i] - o.arm[0][i]) * -.045), M.glove, .036 * t));
  g.add(h); return h; }

// ---------- Silahlar (ileri = -Z, kabza üstü orijin) ----------
function V(a) { return new THREE.Vector3(...a); }
const AR = [[.016, -.03, .1], [.2, -.42, .46]], AL = [[-.088, -.035, -.285], [-.27, -.42, .12]];
function pistol() { const b = pistolBody(), g = b.g; hand(g, 'R', { p: [-.001, -.037, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.014, -.04, .082], [.24, -.33, .42]] });
  return { ...b, muzzle: V(b.muzzle), place: [.04, -.07, -.28], yaw: .12, adsD: .22, hip: [0.124, -0.091, -0.38, 0.3] }; }
const sh = (a, y, z) => a.map(v => [v[0], v[1] + y, v[2] + z]);
let CF = {}; // {silah: {mag,muz,opt,grip,skin}}
const cfOf = k => CF[k] || {};
function rifle() { const b = rifleBody({ noSight: !!cfOf('tufek').opt }), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [-.02, .0, -.33], arm: sh(AL, 0, .0) });
  return { ...b, muzzle: V(b.muzzle), lh, place: [.06, -.13, -.4], yaw: .06, adsD: .13, hip: [0.109, -0.143, -0.3, 0.1] }; }
function shotgun() { const b = shotgunBody(), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [-.02, -.012, -.29], arm: sh(AL, -.012, .04) });
  return { ...b, muzzle: V(b.muzzle), lh, pump: true, place: [.06, -.13, -.4], yaw: .06, adsD: .2, hip: [0.118, -0.161, -0.3, 0.1] }; }
function sniper() { const b = sniperBody(), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [-.02, -.03, -.27], arm: sh(AL, -.03, .06) });
  return { ...b, muzzle: V(b.muzzle), lh, place: [.06, -.13, -.4], yaw: .03, adsD: .12, hip: [0.115, -0.17, -0.33, 0.085] }; }
function smg() { const b = smgBody(), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [-.02, -.012, -.23], arm: sh(AL, -.012, .1) });
  return { ...b, lh, place: [.06, -.13, -.4], yaw: .06, adsD: .15, hip: [.1, -.125, -.29, .1] }; }
function revolver() { const b = revolverBody(), g = b.g; hand(g, 'R', { p: [-.001, -.037, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.014, -.04, .082], [.24, -.33, .42]] });
  return { ...b, place: [.04, -.07, -.28], yaw: .12, adsD: .24, hip: [0.152, -0.103, -0.42, 0.22] }; }
function lmg() { const b = lmgBody(), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [-.02, -.02, -.34], arm: sh(AL, -.02, 0) });
  return { ...b, lh, place: [.06, -.13, -.4], yaw: .06, adsD: .15, hip: [0.118, -0.156, -0.31, 0.09] }; }
function rocket() { const b = rocketBody(), g = b.g; hand(g, 'R', { arm: AR }); const lh = hand(g, 'L', { p: [.004, -.004, -.158], r: [Math.PI / 2 - .12, 0, 0], curl: [[.1, .25, .3], [.9, 1.1, .6], [.95, 1.25, .7], [1.0, 1.3, .7], [1.05, 1.3, .7]], arm: [[-.03, -.05, -.1], [-.27, -.4, .2]] });
  return { ...b, lh, place: [.06, -.13, -.4], yaw: .06, adsD: .2, hip: [0.126, -0.142, -0.33, 0.08] }; }
function agir() { const b = agirBody(), g = b.g; hand(g, 'R', { p: [-.001, -.037, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.014, -.04, .082], [.24, -.33, .42]] });
  return { ...b, place: [.04, -.07, -.28], yaw: .12, adsD: .24, hip: [0.146, -0.104, -0.4, 0.3] }; }
function seri() { const b = seriBody(), g = b.g; hand(g, 'R', { p: [-.001, -.037, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.014, -.04, .082], [.24, -.33, .42]] }); const lh = hand(g, 'L', { p: [-.02, -.022, -.2], arm: sh(AL, -.022, .13) });
  return { ...b, lh, place: [.05, -.1, -.34], yaw: .1, adsD: .2, hip: [0.1, -0.12, -0.33, 0.22] }; }
function bullpup() { const b = bullpupBody(), g = b.g; hand(g, 'R', { p: [-.001, -.049, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.016, -.052, .082], [.3, -.33, .34]] }); const lh = hand(g, 'L', { p: [-.02, -.012, -.225], arm: sh(AL, -.012, .105) });
  return { ...b, lh, place: [.06, -.13, -.4], yaw: .06, adsD: .17, hip: [0.106, -0.137, -0.33, 0.14] }; }
function tamburlu() { const b = tamburluBody(), g = b.g; hand(g, 'R', { p: [-.001, -.049, .016], r: [1.696, .011, .333], curl: [[.48, 0, 0], [.71, .53, 1.65], [1.32, .87, 1.33], [1.29, .94, 1.16], [1.15, .79, 1.17]], spread: [-.42, 0, 0, -.01, .03], thin: .82, arm: [[.016, -.052, .082], [.26, -.36, .42]] }); const lh = hand(g, 'L', { p: [-.02, -.022, -.35], arm: sh(AL, -.022, -.02) });
  return { ...b, lh, place: [.06, -.13, -.4], yaw: .06, adsD: .17, hip: [0.116, -0.142, -0.32, 0.12] }; }
const BUILD0 = { agir, seri, bullpup, tamburlu, tabanca: pistol, tufek: rifle, pompali: shotgun, keskin: sniper, hafif: smg, altipatlar: revolver, makineli: lmg, roket: rocket };
const BODY = { agir: agirBody, seri: seriBody, bullpup: bullpupBody, tamburlu: tamburluBody, tabanca: pistolBody, tufek: c => rifleBody({ noSight: !!c.opt }), pompali: shotgunBody, keskin: sniperBody, hafif: smgBody, altipatlar: revolverBody, makineli: lmgBody, roket: rocketBody };
const fin = (b, k, c) => { attach(b, k, c); paint(b.g, c.skin); return b; };
const BUILD = Object.fromEntries(Object.entries(BUILD0).map(([k, f]) => [k, () => fin(f(), k, cfOf(k))]));
function setCfg(c) { CF = c || {}; for (const k in cache) if (cache[k].key !== JSON.stringify(cfOf(k))) { if (cur === cache[k]) { rig.remove(cur.g); cur = null; curK = null; } delete cache[k]; } }
// market vitrini: elsiz model
function model(k, c = {}) { const b = fin(BODY[k](c), k, c); b.g.traverse(o => { if (o.name === 'isin') { o.scale.y = .12; o.position.z += o.geometry.parameters.height * .44; } }); return b; }

// ---------- Namlu alevi ----------
function flashTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(.25, 'rgba(255,210,120,.9)'); gr.addColorStop(.6, 'rgba(255,120,30,.35)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
  x.fillStyle = gr; x.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 22 : 62; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  x.closePath(); x.fill(); return new THREE.CanvasTexture(c);
}
const fTex = flashTex();
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: fTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
flash.visible = false; scene.add(flash);
const flash2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: fTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
flash2.visible = false; scene.add(flash2);

// ---------- Durum ----------
let YAW = .45, ROLL = 0;
const rig = new THREE.Group(); scene.add(rig);
let aimT = 0, aimOn = false;
let cur = null, curK = null, kick = 0, flashT = 0, relT = 0, relDur = 1, t0 = performance.now(), swapT = 0, visible = true, pumpT = 0, aspect = .5;
const cache = {};
function setGun(k) {
  if (k === curK) return; curK = k;
  if (cur) rig.remove(cur.g);
  cur = cache[k] || (cache[k] = Object.assign(BUILD[k](), { key: JSON.stringify(cfOf(k)) })); rig.add(cur.g); swapT = 1;
}
const RK = { agir: 1.9, seri: .45, bullpup: .65, tamburlu: 1.2, tabanca: 1, tufek: .65, pompali: 1.7, keskin: 1.9, hafif: .5, altipatlar: 1.7, makineli: .75, roket: 2.4 }; let RM = 1, spin = 0, loaded = 1;
let jy = 0, tossT = 0;
function fire() { kick = 1; flashT = cfOf(curK).muz === 'susturucu' ? .025 : .07; spin += Math.PI / 3; loaded = 0; sv += 7.5; heat = Math.min(1.3, heat + .1 * (RK[curK] || 1)); { const sus = cfOf(curK).muz === 'susturucu', r = RK[curK] || 1; duman(r > 1.1 ? 3 : 1, .03, r > 1.1 ? .22 : .11, sus ? .1 : r > 1.1 ? .3 : .18); } if (curK === 'pompali' || curK === 'keskin') bekle = .26; else if (curK !== 'altipatlar' && curK !== 'roket') bekle = .012; jy = (Math.random() - .5) * .07 * (RK[curK] || 1) * RM; if (curK === 'pompali' || curK === 'keskin') pumpT = .55; }
// el bombası atma: silah aşağı iner, eldivenli el bombayı ileri fırlatır
const toss = new THREE.Group(); toss.visible = false; scene.add(toss);
{ const hand = mkHand('R', [[.5, .4, .4], [.8, .9, .5], [.85, .95, .5], [.9, 1, .5], [.95, 1, .5]]); hand.rotation.set(Math.PI, Math.PI * .5, 0); hand.position.set(-.012, .02, .02); toss.add(hand);
  const gb = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3d4a2c, roughness: .55, metalness: .25 })); gb.scale.y = 1.25; gb.position.set(-.01, .05, -.02); toss.add(gb);
  const lv = new THREE.Mesh(new THREE.BoxGeometry(.012, .05, .016), M.dark || M.glove); lv.position.set(.02, .08, -.02); toss.add(lv);
  toss.add(limb(.034, [.0, -.04, .03], [.3, -.7, .45], M.sleeve)); }
function throwG() { tossT = .55; }
function reload(d) { relT = d; relDur = d; }
function setVisible(v) { visible = v; }
function setAim(v) { aimOn = !!v; }
function initEnv(renderer) {
  if (envReady) return; envReady = true;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .72;
}
function resize(w, h) { aspect = w / h; cam.aspect = aspect; cam.fov = aspect < 1 ? 58 : 50; cam.updateProjectionMatrix(); }
function render(renderer) {
  if (!visible || !cur) return;
  initEnv(renderer);
  const t = performance.now(), dt = Math.min(.05, (t - t0) / 1000); t0 = t;
  kick = Math.max(0, kick - dt * 7); swapT = Math.max(0, swapT - dt * 3.5); if (tossT > 0) tossT = Math.max(0, tossT - dt);
  if (relT > 0) relT = Math.max(0, relT - dt); if (pumpT > 0) pumpT = Math.max(0, pumpT - dt);
  if (flashT > 0) flashT -= dt;
  const time = t / 1000;
  aimT += ((aimOn ? 1 : 0) - aimT) * Math.min(1, dt * 12);
  ekler(dt);
  { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { sv += (-sp * 260 - sv * 17) * h; sp += sv * h; } } // geri tepme yayı: öne düşüp oturur
  { const u = Math.min(1, dt * 11), c = 1 - aimT * .75; lagX += (Math.max(-.022, Math.min(.007, vlX * .0065)) * c - lagX) * u; lagY += (Math.max(-.012, Math.min(.004, -vlY * .005)) * c - lagY) * u; }
  const portrait = aspect < 1;
  let px, py, pz, yaw;
  if (portrait) { const p = cur.place; px = p[0]; py = p[1]; pz = p[2]; yaw = cur.yaw != null ? cur.yaw : YAW; }
  else {
    const sg = cur.sight, h = cur.hip, ax = -sg[0], ay = -sg[1], az = -cur.adsD - sg[2];
    const H = window.__hip || h, u = 1 - aimT, a = aimT; px = ax * a + H[0] * u; py = ay * a + H[1] * u; pz = az * a + H[2] * u; yaw = (H[3] || 0) * u;
  }
  px += window.__px || 0; py += window.__py || 0; pz += window.__pz || 0;
  // şarjör değiştirme: eğ, boş şarjör düşer, yenisi gelir, tokat, sürgü
  const ru = relT > 0 ? 1 - relT / relDur : 0, rp = relT > 0 ? ss(0, .16, ru) * (1 - ss(.84, 1, ru)) : 0, mo = relT > 0 ? ss(.14, .3, ru) * (1 - ss(.46, .66, ru)) : 0, tk = relT > 0 ? vur(.68, .025, ru) : 0, su = relT > 0 && cur.mag ? ss(.76, .82, ru) * (1 - ss(.86, .885, ru)) : 0, sj = relT > 0 && cur.mag ? vur(.89, .02, ru) : 0;
  if (relT > 0 && curK === 'altipatlar' && ru > .3 && dolum !== 1) { dolum = 1; for (let i = 0; i < 6; i++) kovan(true); } if (relT <= 0) dolum = -1;
  const rk = (RK[curK] || 1) * RM, k = kick * kick * (1 - aimT * .6) * rk, sw = 1 - aimT * .8, tp = tossT > 0 ? Math.sin(Math.PI * (1 - tossT / .55)) : 0;
  toss.visible = tossT > 0; if (tossT > 0) { const u = 1 - tossT / .55; toss.position.set(.2 - u * .14, -.26 + Math.sin(Math.PI * u) * .2, -.36 - u * .3); toss.rotation.set(-u * .8, 0, 0); }
  rig.position.set(px + Math.sin(time * 1.3) * .0025 * sw, py + Math.sin(time * 2.6) * .002 * sw - rp * .055 + tk * .012 - sj * .005 - swapT * .2 - k * .004 + lagY, pz + k * .045 + Math.max(-.012, sp * .05 * rk) + sj * .006); rig.position.x -= lagX; rig.position.y -= tp * .25; rig.position.x -= tp * .06;
  rig.rotation.set(k * .2 + Math.min(.03, sp * .12 * rk) + rp * .26 + tk * .05 + sj * .04 - vlY * .006 * sw + swapT * .5 + -tp * .5 + (window.__gx || 0), yaw + jy * kick + (window.__gy || 0) + rp * .25 - vlX * .004 * sw, rp * -.5 - tk * .06 + vlX * .018 * sw + jy * kick * .8 + Math.sin(time * 1.3) * .01 * sw + (window.__gz || 0));
  const pp = pumpT > 0 ? Math.sin(Math.PI * (1 - pumpT / .55)) : 0;
  if (cur.pump) { cur.pumpG.position.z = pp * .075; cur.lh.position.z = pp * .075; }
  if (cur.bolt) cur.bolt.position.z = pp * .07;
  if (cur.drum) { const d = cur.drum.rotation; d.z += (spin - d.z) * Math.min(1, dt * 18); cur.drum.position.x = -rp * .035; }
  if (cur.rocket) { if (relT > 0 && relT < relDur * .5) loaded = 1; cur.rocket.visible = !!loaded; cur.rocket.position.z = relT > 0 && loaded ? -relT / relDur * .5 : 0; }
  if (cur.slide) cur.slide.position.z = Math.max(su, Math.min(1, kick * 1.6)) * .034;
  if (cur.mag) { cur.mag.position.set(0, -mo * .3, mo * .05); cur.mag.rotation.x = mo * .35; if (cur.lh) { const e = rp * (1 - ss(.7, .82, ru)); cur.lh.position.set(-e * .03, -e * .1 - mo * .2, e * .2); } }
  const on = flashT > 0;
  flash.visible = flash2.visible = on; flashL.intensity = on ? 2.5 : 0;
  if (on) {
    rig.updateMatrixWorld(true);
    const mp = cur.muzzle.clone(); cur.g.localToWorld(mp);
    const s = ({ pompali: .2, keskin: .22, tabanca: .09, altipatlar: .15, agir: .17, seri: .09, tamburlu: .2, hafif: .1, makineli: .18, roket: .4 }[curK] || .14) * (cfOf(curK).muz === 'susturucu' ? .35 : 1);
    flash.position.copy(mp); flash.scale.setScalar(s * (.8 + Math.random() * .4)); flash.material.rotation = Math.random() * 6;
    flash2.position.copy(mp); flash2.quaternion.copy(rig.quaternion); flash2.rotateY(Math.PI / 2); flash2.translateX(0); flash2.scale.set(s * 1.8, s * .7, 1);
    flashL.position.copy(mp);
  }
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, cam); renderer.autoClear = true;
}
function probe(k, place, yaw, pitch = 0) {
  setGun(k); rig.position.set(...place); rig.rotation.set(pitch, yaw, 0); rig.updateMatrixWorld(true);
  const P = v => { const w = v.clone(); cur.g.localToWorld(w); w.project(cam); return [+w.x.toFixed(2), +w.y.toFixed(2)]; };
  return { muzzle: P(cur.muzzle), grip: P(new THREE.Vector3(0, -.05, .02)), rear: P(new THREE.Vector3(0, .03, .2)) };
}
// ---------- Ağırlık hissi: bakışın gerisinde kalma, yaylanma, boş kovan, namlu dumanı ----------
let lagX = 0, lagY = 0, vlX = 0, vlY = 0, sp = 0, sv = 0, heat = 0, smT = 0, dolum = -1; const qo = new THREE.Quaternion(), qd = new THREE.Quaternion(); let qi = false;
// kameranın dönüş hızı (rad/sn): silah biraz geriden gelir
function look(q, dt) { if (dt <= 0) return; if (qi) { qd.copy(qo).invert().multiply(q); const c = v => Math.max(-5, Math.min(5, v)); vlX += (c(qd.y * 2 / dt) - vlX) * Math.min(1, dt * 14); vlY += (c(qd.x * 2 / dt) - vlY) * Math.min(1, dt * 14); } qo.copy(q); qi = true; }
const kMat = new THREE.MeshStandardMaterial({ color: 0xc9973c, metalness: .9, roughness: .3 }), fMat = new THREE.MeshStandardMaterial({ color: 0xa3241c, roughness: .6 }), kG = new THREE.CylinderGeometry(1, 1, 1, 10), KV = [];
for (let i = 0; i < 14; i++) { const g = new THREE.Group(), a = new THREE.Mesh(kG, kMat), b = new THREE.Mesh(kG, fMat); g.add(a, b); g.visible = false; scene.add(g); KV.push({ g, a, b, v: new THREE.Vector3(), r: new THREE.Vector3(), t: 0 }); }
const KS = { tabanca: [.0052, .02], seri: [.0045, .018], hafif: [.0048, .019], tufek: [.0052, .042], bullpup: [.0052, .042], makineli: [.006, .05], agir: [.0062, .031], keskin: [.0068, .062], pompali: [.0098, .056, 1], tamburlu: [.0098, .056, 1], altipatlar: [.0055, .034] }; let ki = 0, bekle = 0, kovanCb = null;
function kovan(dus) { const s = KS[curK]; if (!s || !cur || !visible) return; const o = KV[ki]; ki = (ki + 1) % KV.length; const m = cur.muzzle; rig.updateMatrixWorld(true); o.g.position.set(.014, m.y + .004, Math.min(-.02, m.z * .16)); if (dus) o.g.position.set((Math.random() - .5) * .03, m.y - .02, m.z * .2); cur.g.localToWorld(o.g.position);
  o.a.scale.set(s[0], s[2] ? s[1] * .3 : s[1], s[0]); o.b.visible = !!s[2]; if (s[2]) { o.b.scale.set(s[0] * .97, s[1] * .7, s[0] * .97); o.b.position.y = s[1] * .5; }
  o.v.set(dus ? (Math.random() - .5) * .3 : .75 + Math.random() * .5, dus ? -.2 : .75 + Math.random() * .45, dus ? .1 : .15 + Math.random() * .3); o.r.set(Math.random() * 30 - 15, Math.random() * 20 - 10, Math.random() * 30 - 15); o.g.rotation.set(1.57, 0, Math.random() * .4); o.t = .9; o.g.visible = true; if (kovanCb) kovanCb(!!s[2]); }
const dTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 12; i++) { const a = 32 + (Math.random() - .5) * 24, b = 32 + (Math.random() - .5) * 24, r = 8 + Math.random() * 12, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return new THREE.CanvasTexture(c); })();
const DM = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dTex, color: 0xb9b6b0, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); DM.push({ s, t: 0, d: 1, v: new THREE.Vector3() }); } let di = 0; const mw = new THREE.Vector3();
function duman(n, z0, z1, op) { if (!cur || !visible) return; rig.updateMatrixWorld(true); mw.copy(cur.muzzle); cur.g.localToWorld(mw); for (let i = 0; i < n; i++) { const o = DM[di]; di = (di + 1) % DM.length; o.s.position.copy(mw); o.t = 0; o.d = .45 + Math.random() * .4; o.z0 = z0; o.z1 = z1 * (.7 + Math.random() * .6); o.op = op; o.v.set((Math.random() - .3) * .12, .1 + Math.random() * .12, -.35 * Math.random()); o.s.material.rotation = Math.random() * 6; o.s.visible = true; } }
function ekler(dt) { if (bekle > 0 && (bekle -= dt) <= 0) kovan();
  for (const o of KV) if (o.t > 0) { o.t -= dt; if (o.t <= 0) { o.g.visible = false; continue; } o.v.y -= 5.2 * dt; o.g.position.addScaledVector(o.v, dt); o.g.rotation.x += o.r.x * dt; o.g.rotation.y += o.r.y * dt; o.g.rotation.z += o.r.z * dt; }
  heat = Math.max(0, heat - dt * .45); if (heat > .45 && kick <= 0 && (smT -= dt) <= 0) { smT = .09; duman(1, .012, .06, .2 * heat); }
  for (const o of DM) if (o.s.visible) { o.t += dt; const k = o.t / o.d; if (k >= 1) { o.s.visible = false; continue; } o.s.position.addScaledVector(o.v, dt); o.s.scale.setScalar(o.z0 + (o.z1 - o.z0) * Math.sqrt(k)); o.s.material.opacity = o.op * (1 - k); } }
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, vur = (m, w, x) => Math.exp(-(((x - m) / w) ** 2));
function setMod(m) { RM = m; }
function setLoaded(v) { loaded = v ? 1 : 0; }
function settle() { swapT = 0; kick = 0; relT = 0; sp = sv = heat = 0; vlX = vlY = lagX = lagY = 0; }
const ready = Promise.all([hands.ready]).catch(e => console.warn('model', e));
export const Gun3D = { look, set onKovan(f) { kovanCb = f; }, setCfg, model, setMod, setLoaded, initEnv, get env() { return scene.environment; }, ready, settle, throwG, probe, setAim, get aim() { return aimT; }, setGun, fire, reload, render, resize, setVisible, get cur() { return cur; }, rig };
