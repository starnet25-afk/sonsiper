// Dron Avcısı - asker botlar (gövde/animasyon: Mixamo "Vanguard"; silah: guns.js)
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { clone as skClone } from './addons/SkeletonUtils.js';
import { rifleBody } from './guns.js';

// Modeller: Microsoft Rocketbox (MIT), iskeletleri insan-model/build.mjs ile Mixamo düzenine çevrildi
let gunSrc = null, shM = null; const clips = {}, SRC = {}, YUK = {}, GL = new GLTFLoader(), al = u => new Promise((ok, no) => GL.load('./models/' + u, ok, undefined, no));
export const yukle = l => Promise.all(l.map(k => YUK[k] || (YUK[k] = al('i_' + k + '.glb').then(g => { SRC[k] = g.scene; }).catch(e => { YUK[k] = null; throw e; }))));
export const varMi = l => l.every(k => SRC[k]);
// düşmanın elindeki silah: aynı malzemeleri birleştirir, uzaktan görünmeyen minik üçgenleri atar
export function sade(root, h = .008) { root.updateWorldMatrix(false, true); const inv = root.matrixWorld.clone().invert(), M = new Map(), out = new THREE.Group(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); root.traverse(o => { if (!o.isMesh || !o.visible) return; const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (Array.isArray(o.material) || o.isInstancedMesh || o.isSkinnedMesh) { const c = o.clone(false); m.decompose(c.position, c.quaternion, c.scale); out.add(c); return; }
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = o.material.vertexColors && g.attributes.color, k = o.material.uuid + (C ? 'c' : ''), L = M.get(k) || M.set(k, { mt: o.material, p: [], n: [], u: [], c: [] }).get(k), n = g.index ? g.index.count : P.count; nm.getNormalMatrix(m); for (let i = 0; i < n; i += 3) { const q = [0, 1, 2].map(j => g.index ? g.index.getX(i + j) : i + j), W = q.map(j => v.fromBufferAttribute(P, j).applyMatrix4(m).toArray().map(x => Math.round(x / h))), e = (a, b) => W[a][0] === W[b][0] && W[a][1] === W[b][1] && W[a][2] === W[b][2]; if (e(0, 1) || e(1, 2) || e(0, 2)) continue; for (let j = 0; j < 3; j++) { L.p.push(W[j][0] * h, W[j][1] * h, W[j][2] * h); v.fromBufferAttribute(N, q[j]).applyMatrix3(nm).normalize(); L.n.push(v.x, v.y, v.z); U ? L.u.push(U.getX(q[j]), U.getY(q[j])) : L.u.push(0, 0); if (C) L.c.push(C.getX(q[j]), C.getY(q[j]), C.getZ(q[j])); } } });
  for (const L of M.values()) { if (!L.p.length) continue; const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', L.p, 3); f('normal', L.n, 3); f('uv', L.u, 2); if (L.c.length) f('color', L.c, 3); out.add(new THREE.Mesh(g, L.mt)); } return out; }
export const ready = Promise.all([al('hareket.glb').then(g => { for (const a of g.animations) clips[a.name] = a; }), yukle(['m2'])]).then(() => { const b = rifleBody(); gunSrc = sade(b.g); gunSrc.userData.muzzle = b.muzzle; });
export const klip = n => clips[n];
const BOY = .95;
// modelin kopyası: kendi boyası (vurulunca parlar), kemik adları sadeleşir
export function govde(key) {
  if (!SRC[key]) { yukle([key]).catch(() => { }); key = 'm2'; } // model henüz inmediyse oyun bozulmasın
  const m = skClone(SRC[key]), B = {}, mats = [], w = new THREE.Group(); w.add(m); w.scale.setScalar(BOY);
  m.traverse(o => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; const sac = o.material.name === 'sac', mt = o.material.clone(); if (!sac) { mt.emissiveMap = mt.map; mt.emissive.setHex(0x2a2a2a); mats.push(mt); } o.material = mt; o.userData.sac = sac; } if (o.morphTargetInfluences) (w.userData.yuz = w.userData.yuz || []).push(o); });
  const mat = { emissive: { setHex: h => mats.forEach(x => x.emissive.setHex(h || 0x2a2a2a)) }, color: { setHex: h => mats.forEach(x => x.color.setHex(h)) }, dispose: () => m.traverse(o => o.isSkinnedMesh && (o.material.dispose(), o.skeleton.dispose())) };
  return { w, m, B, mat }; }

const Yx = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
function aim(root, bone, x, y, z, k) { // kemiği model uzayındaki yöne çevir (k: karışım)
  bone.updateWorldMatrix(true, false); bone.getWorldQuaternion(q1); v1.copy(Yx).applyQuaternion(q1); root.getWorldQuaternion(q3); v2.set(x, y, z).applyQuaternion(q3).normalize();
  q2.setFromUnitVectors(v1, v2).multiply(q1); bone.parent.getWorldQuaternion(q3); q2.premultiply(q3.invert()); bone.quaternion.slerp(q2, k); }
function shadowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const TINT = [0xffffff, 0xd8e8b8, 0xd4dcf0, 0xfff0d8];
export const NAMES = ['Bozkurt', 'Kartal', 'Şahin', 'Yıldırım', 'Panter', 'Demir', 'Poyraz', 'Atmaca', 'Kaya', 'Fırtına'];

// g: merkezi göğüs hizasında; +Z baktığı yön (zombi.js ile aynı yapı: userData.z)
export function build(kind, key = kind === 'botu' ? 'm1' : 'm2') {
  if (!SRC[key]) key = 'm2'; const g = new THREE.Group(), sc = kind === 'botu' ? 1.04 : .96 + Math.random() * .06, body = new THREE.Group(), { w, m, B, mat } = govde(key);
  g.add(body); body.add(w); w.rotation.y = Math.PI; body.scale.setScalar(sc); body.position.y = -1.05 * sc;
  mat.color.setHex(kind === 'botu' ? 0xd8a8a0 : TINT[Math.random() * TINT.length | 0]);
  const gun = gunSrc.clone(true); gun.rotation.y = Math.PI; gun.position.set(-.13, 1.34, .22); body.add(gun);
  const mix = new THREE.AnimationMixer(m), acts = {}; for (const n of ['Idle', 'Walk', 'Run']) { acts[n] = mix.clipAction(clips[n]); acts[n].play(); acts[n].setEffectiveWeight(n === 'Idle' ? 1 : 0); } mix.update(Math.random() * 2);
  if (!shM) shM = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shM); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.04 * sc; g.add(sh);
  g.userData.z = { insan: 1, mix, acts, B, m, mat, sc, body, sh, gun, yuz: w.userData.yuz, hit: 0, kickT: 0, sen: 0, cok: 0, cokT: 0, ph: Math.random() * 6, base: null }; return g; }

const ARMS = ['Spine', 'Head', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'Spine1', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftHand', 'RightHand'];
// move: 'Idle'|'Walk'|'Run'; aiming: silahı omuza kaldırmış mı
export function anim(g, dt, move, aiming) {
  const s = g.userData.z; s.hit = Math.max(0, s.hit - dt); s.kickT = Math.max(0, s.kickT - dt);
  for (const n in s.acts) { const a = s.acts[n], w = a.getEffectiveWeight(); a.setEffectiveWeight(w + ((n === move ? 1 : 0) - w) * Math.min(1, dt * 9)); }
  if (s.base) for (const n of ARMS) s.B[n].quaternion.copy(s.base[n]);
  s.mix.update(dt);
  if (!s.base) { s.base = {}; for (const n of ARMS) s.base[n] = new THREE.Quaternion(); } for (const n of ARMS) s.base[n].copy(s.B[n].quaternion);
  const B = s.B, m = s.m; s.ph += dt; const nf = Math.sin(s.ph * 1.7); B.Spine.rotateX(.015 * nf); B.Head.rotateY(.05 * Math.sin(s.ph * .7)); // nefes
  // vurulma: gövde darbe yönüne döner, baş savrulur; ağır darbede sendeler
  if (s.hit > 0) { const k = Math.min(1, s.hit / .22); B.Spine1.rotateX(-.42 * k); B.Spine1.rotateY((s.hy || 0) * .55 * k); if (s.hb) B.Head.rotateX(-.55 * k); }
  if (s.sen > 0) { s.sen = Math.max(0, s.sen - dt); const k = Math.sin(Math.PI * Math.min(1, s.sen / .55)); B.Spine.rotateX(-.35 * k); B.Spine.rotateZ((s.hy || 0) * .25 * k); B.LeftUpLeg.rotateX(-.5 * k); B.LeftLeg.rotateX(.5 * k); }
  // çömelme (siper) ve gülme
  s.cok += ((s.cokT || 0) - s.cok) * Math.min(1, dt * 7); const c = s.cok; if (c > .01) comel(B, c);
  s.body.position.y = -1.05 * s.sc - .36 * c * s.sc - (s.sen > 0 ? .04 : 0); s.body.rotation.z = s.topal && move !== 'Idle' ? .06 * Math.sin(s.ph * 7) : 0;
  if (s.yuz) { const g = s.gul || 0, o = g ? .35 + .5 * Math.max(0, Math.sin(s.ph * 17)) : s.kon > 0 ? .25 + .3 * Math.max(0, Math.sin(s.ph * 15)) : 0; s.kon = Math.max(0, (s.kon || 0) - dt); for (const y of s.yuz) { const f = y.morphTargetInfluences; f[0] += (g - f[0]) * Math.min(1, dt * 8); f[1] += (o - f[1]) * Math.min(1, dt * 18); f[2] += ((g ? 0 : .85) - f[2]) * Math.min(1, dt * 5); } }
  if (s.gul) { const q = Math.sin(s.ph * 17) * .5 + .5; B.Spine.rotateX(-.2 - .06 * q); B.Spine1.rotateX(-.05 * q); B.Head.rotateX(-.28 - .08 * q); aim(m, B.RightArm, .75, -.5, -.1, 1); aim(m, B.RightForeArm, .5, .1, -.8, 1); aim(m, B.LeftArm, -.8, -.35, -.2, 1); aim(m, B.LeftForeArm, -.35, .75, -.5, 1); const G = s.gun; G.position.set(-.42, 1.12, .3); G.rotation.set(.5, G.rotation.y, 0); s.gulG = 1; return; }
  if (s.gulG) { s.gulG = 0; s.gun.position.set(-.13, 1.34, .22); s.gun.rotation.x = 0; }
  // model uzayı: ileri -Z, sağ +X
  if (s.pose === 'bicak') { s.slash = Math.max(0, (s.slash || 0) - dt); const a = s.slash > 0 ? 1 - s.slash / .5 : -1; if (a >= 0) { const k = a < .4 ? a / .4 : 1 - (a - .4) / .6; aim(m, B.RightArm, .4, a < .4 ? .7 * k : .7 - 1.6 * (1 - k), -.5 - (1 - k) * .5, 1); aim(m, B.RightForeArm, .05, a < .4 ? 1 : .9 - 2 * (1 - k), a < .4 ? -.2 : -1, 1); } else { aim(m, B.RightArm, .5, -.45, -.35, .75); aim(m, B.RightForeArm, .1, .75, -.7, .75); } return; }
  const lift = aiming ? 0 : -.18;
  aim(m, B.RightArm, .35, -.85, .12 - (aiming ? .15 : 0), 1); aim(m, B.RightForeArm, -.3, .22 + lift, -.9, 1); aim(m, B.RightHand, -.3, .05 + lift, -1, 1);
  if (s.pose === 'kalkan') { const o = s.so || 0; s.gun.visible = o > .05 || !!s.reis; aim(m, B.RightArm, .5, -.3, -.8, 1); aim(m, B.RightForeArm, .02, .25, -1, 1); aim(m, B.RightHand, 0, .05, -1, 1); aim(m, B.LeftArm, -.25 - o * .3, -.55, -.7, 1); aim(m, B.LeftForeArm, .3 - o * .6, .1, -.9, 1); aim(m, B.LeftHand, .2, .3, -.9, 1); const G = s.gun; G.position.set(-.27, 1.44, .52 - (s.kickT > 0 ? .05 : 0)); G.rotation.x = 0; return; }
  if (s.thr > 0) { s.thr -= dt; const k = 1 - s.thr / .7; aim(m, B.LeftArm, -.3, k < .55 ? .9 : .5 - (k - .55) * 2, k < .55 ? .5 - k : -.9, 1); aim(m, B.LeftForeArm, 0, k < .55 ? 1 : .2, k < .55 ? .3 : -1, 1); return; }
  aim(m, B.LeftArm, .1, -.62 + (aiming ? .2 : 0), -.75, 1); aim(m, B.LeftForeArm, .72, .2 + lift * .5, -.66, 1); aim(m, B.LeftHand, .8, .1, -.6, 1);
  const G = s.gun; G.position.y += ((aiming ? 1.42 : 1.24) - G.position.y) * Math.min(1, dt * 10); G.position.z = .22 - (s.kickT > 0 ? .05 : 0); G.rotation.x += ((aiming ? 0 : .28) - G.rotation.x) * Math.min(1, dt * 10);
}
const GR = 1.5;
const comel = (B, c) => { B.LeftUpLeg.rotateX(-1.42 * c); B.LeftLeg.rotateX(1.5 * c); B.LeftFoot.rotateX(-.08 * c); B.RightUpLeg.rotateX(.05 * c); B.RightLeg.rotateX(1.5 * c); B.RightFoot.rotateX(.5 * c); B.Spine.rotateX(.12 * c); };
// ölüm: t 0..1. s.ol: geri | on | yan | savrul (patlama; s.sv = uçuş yönü)
export function fall(g, t) { const s = g.userData.z, B = s.B, k = Math.min(1, t * 1.6), e = k * k * (2 - k); if (!s.f0) { s.f0 = {}; for (const n of ARMS) s.f0[n] = B[n].quaternion.clone(); const q4 = (...a) => new THREE.Quaternion(...a).normalize(); s.f1 = { LeftUpLeg: q4(1, .07, -.06, .03), RightUpLeg: q4(1, -.1, .08, .05), LeftLeg: q4(.09, .1, 0, 1), RightLeg: q4(.14, .06, 0, 1) }; s.p0 = g.position.clone(); s.ol = s.ol || ['geri', 'geri', 'on', 'yan'][Math.random() * 4 | 0]; s.r1 = Math.random() - .5; s.g0 = s.gun ? s.gun.rotation.x : 0; if (s.yuz) s.yuz.forEach(y => { y.morphTargetInfluences[0] = 0; y.morphTargetInfluences[1] = .45; y.morphTargetInfluences[2] = .4; }); }
  for (const n of ARMS) B[n].quaternion.copy(s.f0[n]); for (const n in s.f1) B[n].quaternion.slerp(s.f1[n], e); if (s.gun) s.gun.rotation.x = s.g0 + GR * e * (s.ol === 'on' ? -1 : s.ol === 'yan' ? 0 : 1); const o = s.ol, diz = Math.sin(Math.PI * Math.min(1, k * 1.05)), b = s.body, Y = -1.05 * s.sc;
  if (o === 'on') { b.rotation.x = e * Math.PI / 2 * .96; b.position.y = Y + e * .17 - diz * .22; B.LeftLeg.rotateX(1.2 * diz); B.RightLeg.rotateX(.9 * diz + .25 * e); B.Head.rotateY(.9 * e * Math.sign(s.r1)); }
  else if (o === 'yan') { b.rotation.z = Math.sign(s.r1) * e * Math.PI / 2 * .95; b.rotation.x = -.25 * e; b.position.y = Y + e * .11 - diz * .15; B.LeftUpLeg.rotateX(-.4 * e); B.LeftLeg.rotateX(.8 * e); B.RightLeg.rotateX(.35 * e); }
  else { b.rotation.x = -e * Math.PI / 2 * .97; b.rotation.z = s.r1 * .25 * e; b.position.y = Y + e * .19 - diz * .1; B.LeftUpLeg.rotateX(-.55 * diz - .12 * e); B.LeftLeg.rotateX(.9 * diz + .2 * e); B.RightLeg.rotateX(.3 * diz); B.Spine.rotateX(-.3 * e); B.Head.rotateX(-.2 * e); }
  const R = Math.min(1, k * 1.4); if (o === 'yan') { aim(s.m, B.LeftArm, -.25, -.25 + s.r1 * .5, -.9, R * .85); aim(s.m, B.RightArm, .2, .1 - s.r1 * .5, -.95, R * .85); aim(s.m, B.LeftForeArm, .2, .3, -.9, R * .7); aim(s.m, B.RightForeArm, -.3, .4, -.8, R * .7); } else { aim(s.m, B.LeftArm, -.9, .25 + s.r1, .1, R * .8); aim(s.m, B.RightArm, .85, -.1 - s.r1, .15, R * .8); aim(s.m, B.LeftForeArm, -.7, .6, -.1, R * .6); aim(s.m, B.RightForeArm, .9, .3, -.2, R * .6); }
  if (o === 'savrul' && s.sv) { const u = Math.min(1, t * 1.5); g.position.set(s.p0.x + s.sv.x * u, s.p0.y + Math.sin(Math.PI * u) * .7, s.p0.z + s.sv.z * u); b.rotation.y = s.r1 * 3 * u; }
  s.sh.scale.set(1, 1 + e * .6, 1); if (t > .75) g.position.y = s.p0.y - (t - .75) * 1.6; }
export function muzzle(g) { const G = g.userData.z.gun; G.updateWorldMatrix(true, false); return G.localToWorld(new THREE.Vector3(...gunSrc.userData.muzzle)); }
export function kick(g) { g.userData.z.kickT = .07; }
