// Dron Avcısı - asker botlar (gövde/animasyon: Mixamo "Vanguard"; silah: guns.js)
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { clone as skClone } from './addons/SkeletonUtils.js';
import { rifleBody } from './guns.js';

let src = null, gunSrc = null, shM = null; const clips = {};
export const ready = new Promise((ok, no) => new GLTFLoader().load('./models/zombi.glb', g => {
  src = g.scene; for (const a of g.animations) clips[a.name] = a;
  const b = rifleBody(); gunSrc = b.g; gunSrc.userData.muzzle = b.muzzle; ok();
}, undefined, no));

const Yx = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
function aim(root, bone, x, y, z, k) { // kemiği model uzayındaki yöne çevir (k: karışım)
  bone.updateWorldMatrix(true, false); bone.getWorldQuaternion(q1); v1.copy(Yx).applyQuaternion(q1); root.getWorldQuaternion(q3); v2.set(x, y, z).applyQuaternion(q3).normalize();
  q2.setFromUnitVectors(v1, v2).multiply(q1); bone.parent.getWorldQuaternion(q3); q2.premultiply(q3.invert()); bone.quaternion.slerp(q2, k); }
function shadowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const TINT = [0xffffff, 0xd8e8b8, 0xd4dcf0, 0xfff0d8];
export const NAMES = ['Bozkurt', 'Kartal', 'Şahin', 'Yıldırım', 'Panter', 'Demir', 'Poyraz', 'Atmaca', 'Kaya', 'Fırtına'];

// g: merkezi göğüs hizasında; +Z baktığı yön (zombi.js ile aynı yapı: userData.z)
export function build(kind) {
  const g = new THREE.Group(), sc = kind === 'botu' ? 1.04 : .96 + Math.random() * .06, body = new THREE.Group(), m = skClone(src);
  g.add(body); body.add(m); m.rotation.y = Math.PI; body.scale.setScalar(sc); body.position.y = -1.05 * sc;
  const tint = kind === 'botu' ? 0xb08080 : TINT[Math.random() * TINT.length | 0], mats = [], B = {};
  m.traverse(o => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; const mt = o.material.clone(); if (o.name === 'vanguard_Mesh') { mt.color.setHex(tint); mt.roughness = .75; mt.emissiveMap = mt.map; mt.emissive.setHex(0x333333); } mats.push(mt); o.material = mt; } });
  const gun = gunSrc.clone(true); gun.rotation.y = Math.PI; gun.position.set(-.13, 1.34, .22); body.add(gun);
  const mix = new THREE.AnimationMixer(m), acts = {}; for (const n of ['Idle', 'Walk', 'Run']) { acts[n] = mix.clipAction(clips[n]); acts[n].play(); acts[n].setEffectiveWeight(n === 'Idle' ? 1 : 0); } mix.update(Math.random() * 2);
  if (!shM) shM = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shM); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.04 * sc; g.add(sh);
  const mat = { emissive: { setHex: h => mats.forEach(x => x.emissive.setHex(h || 0x333333)) }, dispose: () => mats.forEach(x => x.dispose()) };
  g.userData.z = { mix, acts, B, m, mat, sc, body, sh, gun, hit: 0, kickT: 0, base: null }; return g; }

const ARMS = ['Spine1', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftHand', 'RightHand'];
// move: 'Idle'|'Walk'|'Run'; aiming: silahı omuza kaldırmış mı
export function anim(g, dt, move, aiming) {
  const s = g.userData.z; s.hit = Math.max(0, s.hit - dt); s.kickT = Math.max(0, s.kickT - dt);
  for (const n in s.acts) { const a = s.acts[n], w = a.getEffectiveWeight(); a.setEffectiveWeight(w + ((n === move ? 1 : 0) - w) * Math.min(1, dt * 9)); }
  if (s.base) for (const n of ARMS) s.B[n].quaternion.copy(s.base[n]);
  s.mix.update(dt);
  if (!s.base) { s.base = {}; for (const n of ARMS) s.base[n] = new THREE.Quaternion(); } for (const n of ARMS) s.base[n].copy(s.B[n].quaternion);
  const B = s.B, m = s.m; if (s.hit > 0) B.Spine1.rotateX(-.5 * s.hit / .22);
  // model uzayı: ileri -Z, sağ +X
  if (s.pose === 'bicak') { s.slash = Math.max(0, (s.slash || 0) - dt); const a = s.slash > 0 ? 1 - s.slash / .5 : -1; if (a >= 0) { const k = a < .4 ? a / .4 : 1 - (a - .4) / .6; aim(m, B.RightArm, .4, a < .4 ? .7 * k : .7 - 1.6 * (1 - k), -.5 - (1 - k) * .5, 1); aim(m, B.RightForeArm, .05, a < .4 ? 1 : .9 - 2 * (1 - k), a < .4 ? -.2 : -1, 1); } else { aim(m, B.RightArm, .5, -.45, -.35, .75); aim(m, B.RightForeArm, .1, .75, -.7, .75); } return; }
  const lift = aiming ? 0 : -.18;
  aim(m, B.RightArm, .35, -.85, .12 - (aiming ? .15 : 0), 1); aim(m, B.RightForeArm, -.3, .22 + lift, -.9, 1); aim(m, B.RightHand, -.3, .05 + lift, -1, 1);
  if (s.pose === 'kalkan') { const o = s.so || 0; aim(m, B.RightArm, .5, -.3, -.8, 1); aim(m, B.RightForeArm, .02, .25, -1, 1); aim(m, B.RightHand, 0, .05, -1, 1); aim(m, B.LeftArm, -.25 - o * .3, -.55, -.7, 1); aim(m, B.LeftForeArm, .3 - o * .6, .1, -.9, 1); aim(m, B.LeftHand, .2, .3, -.9, 1); const G = s.gun; G.position.set(-.27, 1.44, .52 - (s.kickT > 0 ? .05 : 0)); G.rotation.x = 0; return; }
  if (s.thr > 0) { s.thr -= dt; const k = 1 - s.thr / .7; aim(m, B.LeftArm, -.3, k < .55 ? .9 : .5 - (k - .55) * 2, k < .55 ? .5 - k : -.9, 1); aim(m, B.LeftForeArm, 0, k < .55 ? 1 : .2, k < .55 ? .3 : -1, 1); return; }
  aim(m, B.LeftArm, .1, -.62 + (aiming ? .2 : 0), -.75, 1); aim(m, B.LeftForeArm, .72, .2 + lift * .5, -.66, 1); aim(m, B.LeftHand, .8, .1, -.6, 1);
  const G = s.gun; G.position.y += ((aiming ? 1.42 : 1.24) - G.position.y) * Math.min(1, dt * 10); G.position.z = .22 - (s.kickT > 0 ? .05 : 0); G.rotation.x += ((aiming ? 0 : .28) - G.rotation.x) * Math.min(1, dt * 10);
}
export function muzzle(g) { const G = g.userData.z.gun; G.updateWorldMatrix(true, false); return G.localToWorld(new THREE.Vector3(...gunSrc.userData.muzzle)); }
export function kick(g) { g.userData.z.kickT = .07; }
