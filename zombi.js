// Dron Avcısı - zombi modeli (gövde/animasyon: Mixamo "Vanguard", three.js örnek modeli; yüz ve boya: burada üretilir)
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { clone as skClone } from './addons/SkeletonUtils.js';

export const H = 1.83; // model boyu (m)
let src = null, clips = {}, face = null, mats = [], dog = null, dogClips = {}, belly = null;
const rnd = (a, b) => a + Math.random() * (b - a);

function rot(img, tint, seed) { // zırh dokusunu çürük, kirli ve kanlı yap
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n);
  const im = x.getImageData(0, 0, n, n), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) / 255, k = l * l * .95 + l * .32, red = d[i] - d[i + 1] > 90; d[i] = red ? 70 : 255 * k * tint[0]; d[i + 1] = red ? 12 : 255 * k * tint[1]; d[i + 2] = red ? 10 : 255 * k * tint[2]; }
  x.putImageData(im, 0, 0); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${18 + R() * 22 | 0},${15 + R() * 14 | 0},${8 + R() * 8 | 0},${.1 + R() * .22})`; x.beginPath(); x.ellipse(R() * n, R() * n, 3 + R() * 26, 2 + R() * 12, R() * 6, 0, 7); x.fill(); }
  for (let i = 0; i < 46; i++) { const px = R() * n, py = R() * n, r = 4 + R() * 17; const col = `rgba(${70 + R() * 45 | 0},${2 + R() * 6 | 0},4,${.55 + R() * .35})`; x.fillStyle = col; x.beginPath(); for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283, q = r * (.55 + R() * .8); x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.fill();
    for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(px + (R() - .5) * r * 4, py + (R() - .5) * r * 4, .8 + R() * 2.4, 0, 7); x.fill(); } if (R() < .5) x.fillRect(px - 1.5, py, 2 + R() * 2, r * (1 + R() * 2)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; }

function mkFace() { // kafatasına yakın zombi yüzü; yerel eksen: +Z yüzün baktığı yön, birim ~metre
  const g = new THREE.SphereGeometry(1, 64, 56), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  const G = (x, y, cx, cy, sx, sy) => Math.exp(-((x - cx) ** 2 / (sx * sx) + (y - cy) ** 2 / (sy * sy)));
  const ns = (a, b, c) => Math.sin(a * 23 + Math.sin(b * 31) * 2) * Math.sin(b * 27 + c * 19) * Math.sin(c * 21 + a * 13);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const fx = v.x, fy = v.y, front = v.z > 0 ? 1 : 0, ax = Math.abs(fx);
    let z = v.z, sock = G(ax, fy, .36, .2, .2, .17) * front, nose = G(fx, fy, 0, -.1, .1, .16) * front, bridge = G(fx, fy, 0, .1, .1, .2) * front, brow = G(ax, fy, .34, .43, .3, .09) * front, cheek = G(ax, fy, .55, -.12, .2, .14) * front, hollow = G(ax, fy, .56, -.45, .18, .2) * front, mouth = G(fx, fy, 0, -.53, .33, .15) * front;
    z += -sock * .5 + bridge * .12 - nose * .26 + brow * .13 + cheek * .13 - hollow * .28 - mouth * .34; const w = 1 - Math.max(0, -fy - .2) * .3; const nn = ns(fx, fy, v.z);
    p.setXYZ(i, fx * .078 * w + nn * .0007, fy * .108, z * .082 + nn * .0012);
    const dark = Math.min(1, sock * 1.15 + nose * 1.0 + mouth * 1.25), blood = Math.min(1, G(fx, fy, .05, -.72, .5, .26) * 1.1 * (.6 + .5 * nn) + (nn > .55 ? .5 : 0)) * front, t = .85 + nn * .25 - hollow * .35;
    let r = .15 * t, gg = .165 * t, b = .095 * t; r += (.22 - r) * blood; gg += (.012 - gg) * blood; b += (.01 - b) * blood; const k = 1 - dark * .96; col[i * 3] = r * k; col[i * 3 + 1] = gg * k; col[i * 3 + 2] = b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const f = new THREE.Group(); f.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })));
  const tm = new THREE.MeshStandardMaterial({ color: 0x9a8c5e, roughness: .4 }); // dişler
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { if ((i * 5 + r * 3) % 7 === 3) continue; const a = (i - 4) * .13, t = new THREE.Mesh(new THREE.ConeGeometry(.0042, r ? .015 : .018, 6), tm); t.position.set(Math.sin(a) * .058, r ? -.069 : -.046, .062 + Math.cos(a) * .006 - Math.abs(i - 4) * .0016); t.rotation.set(r ? 0 : Math.PI, 0, (i % 3 - 1) * .12); f.add(t); }
  const em = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), gm = new THREE.SpriteMaterial({ map: glow(), color: 0xff7a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .75 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0085, 12, 8), em); e.position.set(s * .027, .021, .054); f.add(e); const q = new THREE.Sprite(gm); q.scale.setScalar(.06); q.position.set(s * .027, .021, .068); f.add(q); }
  return f; }
function glow() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function shadowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
let shM = null;

const human = new Promise((ok, no) => new GLTFLoader().load('./models/zombi.glb', g => {
  src = g.scene; for (const a of g.animations) clips[a.name] = a;
  let img = null; src.traverse(o => { if (o.name === 'vanguard_visor') o.visible = false; if (o.isSkinnedMesh && o.name === 'vanguard_Mesh') img = o.material.map.image; });
  const T = [[.62, .68, .5], [.78, .62, .48], [.6, .58, .52], [.74, .47, .4]]; mats = T.map((t, i) => new THREE.MeshStandardMaterial({ map: rot(img, t, 77 + i * 991), roughness: .85, metalness: .05 }));
  face = mkFace(); belly = mkBelly(); ok();
}, undefined, no));

// ---------- Zombi köpek (iskelet: Khronos "Fox", model PixelMannen CC0, animasyon tomkranis CC BY 4.0) ----------
// az üçgenli gövde iki kez bölünüp yuvarlatılır; tüyler dökülmüş, etli ve kanlı deri köşe renkleriyle boyanır
function roundSkin(geo, times) {
  let P = [], J = [], W = [], N = []; const gp = geo.attributes.position, gj = geo.attributes.skinIndex, gw = geo.attributes.skinWeight, n0 = gp.count, key = i => [gp.getX(i), gp.getY(i), gp.getZ(i)].map(v => Math.round(v * 50)).join();
  const nm = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n0; i += 3) { a.fromBufferAttribute(gp, i); b.fromBufferAttribute(gp, i + 1); c.fromBufferAttribute(gp, i + 2); const f = b.clone().sub(a).cross(c.clone().sub(a)); for (let k = 0; k < 3; k++) { const q = key(i + k); (nm[q] = nm[q] || new THREE.Vector3()).add(f); } }
  for (let i = 0; i < n0; i++) { P.push(new THREE.Vector3().fromBufferAttribute(gp, i)); N.push(nm[key(i)].clone().normalize()); const m = {}; for (let k = 0; k < 4; k++) { const w = gw.getComponent(i, k); if (w) m[gj.getComponent(i, k)] = w; } W.push(m); }
  for (let t = 0; t < times; t++) { const P2 = [], N2 = [], W2 = [], put = (p, n, w) => { P2.push(p); N2.push(n); W2.push(w); };
    const mid = (i, j) => { const m = P[i].clone().add(P[j]).multiplyScalar(.5), pr = (p, n) => m.clone().addScaledVector(n, -m.clone().sub(p).dot(n)), q = pr(P[i], N[i]).add(pr(P[j], N[j])).multiplyScalar(.5), w = {}; for (const s of [W[i], W[j]]) for (const k in s) w[k] = (w[k] || 0) + s[k] / 2; return [m.lerp(q, .75), N[i].clone().add(N[j]).normalize(), w]; };
    for (let i = 0; i < P.length; i += 3) { const v = [0, 1, 2].map(k => [P[i + k], N[i + k], W[i + k]]), x = mid(i, i + 1), y = mid(i + 1, i + 2), z = mid(i + 2, i); for (const q of [v[0], x, z, x, v[1], y, z, y, v[2], x, y, z]) put(...q); } P = P2; N = N2; W = W2; }
  const g = new THREE.BufferGeometry(), n = P.length, p = new Float32Array(n * 3), nn = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const ns = (x, y, z, s) => Math.sin(x * s + 2 * Math.sin(y * s * 1.3)) * Math.sin(y * s * .9 + 2 * Math.sin(z * s * .7)) * Math.sin(z * s * 1.1 + x * s * .6);
  for (let i = 0; i < n; i++) { const v = P[i].clone(), q = ns(v.x, v.y, v.z, .16), h = ns(v.x + 9, v.y, v.z, .55); v.addScaledVector(N[i], h * .35 - Math.max(0, q - .35) * 2.2); v.toArray(p, i * 3); N[i].toArray(nn, i * 3);
    const flesh = Math.min(1, Math.max(0, (q - .22) * 5)), mouth = Math.exp(-((v.z - 64) ** 2 / 90 + (v.y - 52) ** 2 / 60)), rib = flesh * Math.max(0, Math.sin(v.z * .9)) * (v.z < 25 && v.z > -25 ? 1 : 0), sh = .62 + .3 * h + .3 * Math.min(1, v.y / 60);
    uv.set([v.z * .022, v.y * .022 + Math.abs(v.x) * .02], i * 2); let r = .085 * sh, gg = .066 * sh, b2 = .05 * sh; r += (.2 - r) * flesh; gg += (.018 - gg) * flesh; b2 += (.014 - b2) * flesh; r += .3 * rib; gg += .23 * rib; b2 += .15 * rib; r += (.16 - r) * mouth; gg += (.008 - gg) * mouth; b2 += (.006 - b2) * mouth; col.set([r, gg, b2], i * 3);
    const e = Object.entries(W[i]).sort((x, y) => y[1] - x[1]).slice(0, 4), T = e.reduce((s, x) => s + x[1], 0) || 1; e.forEach(([k, w], j) => { sj[i * 4 + j] = +k; sw[i * 4 + j] = w / T; }); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(sj, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }
const dogReady = new Promise((ok, no) => new GLTFLoader().load('./models/kopek.glb', g => {
  dog = g.scene; for (const a of g.animations) dogClips[a.name] = a; dog.traverse(o => { if (o.isSkinnedMesh) { o.geometry = roundSkin(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, 2); o.material = null; } }); ok(); }, undefined, no));
export const ready = Promise.all([human, dogReady]);
let fur = null;
function furTex() { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const l = 40 + Math.random() * 200 | 0, px = Math.random() * 512, py = Math.random() * 512, L = 6 + Math.random() * 16; x.strokeStyle = `rgba(${l},${l * .95 | 0},${l * .88 | 0},.5)`; x.lineWidth = .7 + Math.random() * 1.3; for (const ox of [0, -512]) { x.beginPath(); x.moveTo(px + ox, py); x.lineTo(px + ox - L, py - L * (.1 + Math.random() * .4)); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function buildDog() {
  const g = new THREE.Group(), sc = .5, body = new THREE.Group(), m = skClone(dog), k = .0125 * rnd(.95, 1.08), B = {}, mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: fur || (fur = furTex()), bumpMap: fur, bumpScale: 2.2, roughness: .8 });
  g.add(body); body.add(m); m.scale.set(k * 1.25, k * .98, k * .92); body.position.y = -1.05 * sc;
  m.traverse(o => { if (o.isBone) B[o.name.replace(/^b_|_\d+$/g, '')] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.material = mat; o.castShadow = false; } }); B.Head.scale.setScalar(1.22); B.Tail01.scale.setScalar(.55);
  const em = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), gm = new THREE.SpriteMaterial({ map: glow(), color: 0xff4a12, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .85 });
  const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), em); e.position.set(s * 6.6, 0, 0); const q = new THREE.Sprite(gm); q.scale.setScalar(8); q.position.set(s * 7.4, .3, 1.6); eyes.add(e, q); }
  const tm = new THREE.MeshStandardMaterial({ color: 0xb8a878, roughness: .4 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.62, i ? 2.2 : 3.6, 5), tm); t.rotation.x = Math.PI; t.position.set(s * (2.6 + i * .5), -11.2, 9 - i * 3); eyes.add(t); }
  let bi = null; m.traverse(o => { if (o.isSkinnedMesh) bi = o.skeleton.boneInverses[o.skeleton.bones.indexOf(B.Head)]; }); const hold = new THREE.Group(); bi.decompose(hold.position, hold.quaternion, hold.scale); eyes.position.copy(DE); hold.add(eyes); B.Head.add(hold); const hd = new THREE.Vector3(0, 56, 44).applyMatrix4(bi);
  const mix = new THREE.AnimationMixer(m), act = mix.clipAction(dogClips.Run); act.timeScale = rnd(1.15, 1.3); act.time = Math.random(); act.play();
  if (!shM) shM = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.7), shM); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.04 * sc; g.add(sh);
  g.userData.z = { mix, act, B, m, mat, sc, body, sh, dog: 1, hd: hd.toArray(), w: 1.7, ph: Math.random() * 6, atk: 0, hit: 0 }; return g; }
const DE = new THREE.Vector3(0, 62.6, 53.6); // göz hizası (model birimi)
function mkBelly() { // patlayan zombinin şişmiş karnı
  const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), pus = []; for (let i = 0; i < 26; i++) pus.push([new THREE.Vector3(rnd(-1, 1), rnd(-.8, .9), rnd(.1, 1)).normalize(), rnd(.09, .2)]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let u = 0; for (const [c, r] of pus) { const d = v.distanceTo(c); if (d < r) u = Math.max(u, 1 - (d / r) ** 2); } const vein = Math.pow(Math.abs(Math.sin(v.x * 9 + 3 * Math.sin(v.y * 6)) * Math.cos(v.y * 8 + 2 * Math.sin(v.z * 7))), 9), k = 1 + u * .09 + .03 * Math.sin(v.x * 5 + v.y * 4);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k); col.set([.2 + u * .5 - vein * .1, .2 + u * .3 - vein * .13, .1 - u * .06 - vein * .05], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }

const Yx = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
function aim(root, bone, dir) { // kemiği (yerel +Y) model uzayındaki yöne çevir
  bone.updateWorldMatrix(true, false); bone.getWorldQuaternion(q1); v1.copy(Yx).applyQuaternion(q1); root.getWorldQuaternion(q3); v2.copy(dir).applyQuaternion(q3).normalize();
  q2.setFromUnitVectors(v1, v2).multiply(q1); bone.parent.getWorldQuaternion(q3); bone.quaternion.copy(q3.invert().multiply(q2)); }

// g: merkezi göğüs hizasında; g.lookAt(oyuncu) ile yüzü oyuncuya döner (+Z ileri)
export function build(kind) {
  if (kind === 'zkopek') return buildDog();
  const fat = kind === 'zsisko', spit = kind === 'ztukur', g = new THREE.Group(), sc = kind === 'zdev' ? 1.38 : spit ? 1.08 : rnd(.95, 1.05), body = new THREE.Group(), m = skClone(src); g.add(body); body.add(m); m.rotation.y = Math.PI; body.scale.setScalar(sc); body.position.y = -1.05 * sc;
  const mat = mats[kind === 'zdev' ? 3 : kind === 'zkosan' ? 1 : (Math.random() < .5 ? 0 : 2)].clone(), B = {}; if (spit) mat.color.setHex(0x9ae06a); if (fat) { mat.color.setHex(0xd8d09a); body.scale.set(sc * 1.32, sc, sc * 1.32); } else if (spit) body.scale.set(sc * .86, sc, sc * .86);
  m.traverse(o => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; if (o.visible) o.material = mat; } });
  const f = face.clone(); f.scale.set(82, 82, 82); f.position.set(0, 10.1, 9.8); B.Head.add(f);  // Head kemiği cm ölçeğinde
  if (fat) { const b = new THREE.Mesh(belly, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, emissive: 0x3a1c04, emissiveIntensity: .6 })); b.scale.set(27, 29, 25); b.position.set(0, 6, 9); B.Spine.add(b); f.scale.set(74, 80, 74); g.userData.belly = b; }
  if (spit) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x7dff2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 })); q.scale.setScalar(16); q.position.set(0, 5.4, 17.5); B.Head.add(q); g.userData.maw = q;
    const am = new THREE.MeshBasicMaterial({ color: 0x86e832, transparent: true, opacity: .8 }); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(.45, 3 + (i * 7 % 5) * 1.6, 3, 6), am); t.position.set(-2.6 + i * 1.3, -.5 - (i * 7 % 5), 17); B.Head.add(t); } }
  const mix = new THREE.AnimationMixer(m), run = kind === 'zkosan', act = mix.clipAction(clips[run ? 'Run' : 'Walk']); act.timeScale = run ? .95 : kind === 'zdev' ? .62 : rnd(.62, .8); act.time = Math.random(); act.play();
  if (!shM) shM = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * sc, 1.5 * sc), shM); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.04 * sc; g.add(sh);
  const st = { mix, act, B, m, mat, sc, body, sh, ph: Math.random() * 6, atk: 0, hit: 0, side: Math.random() < .5 ? 1 : -1, tilt: rnd(.12, .4) * (Math.random() < .5 ? 1 : -1) }; g.userData.z = st; return g; }

export function anim(g, dt, near) { const s = g.userData.z; s.ph += dt; if (s.dog) { animDog(s, dt, near); return; } if (g.userData.belly) { const k = 1 + .045 * Math.sin(s.ph * 5) + (s.swell || 0) * .5; g.userData.belly.scale.set(27 * k, 29 * k, 25 * k); g.userData.belly.material.emissiveIntensity = .6 + (s.swell || 0) * 5; } if (g.userData.maw) g.userData.maw.material.opacity = .35 + (s.spit > 0 ? .65 : .12 * Math.sin(s.ph * 6)); s.spit = Math.max(0, (s.spit || 0) - dt); s.act.paused = near; if (s.base) for (const n in s.base) s.B[n].quaternion.copy(s.base[n]); s.mix.update(dt * (s.hit > 0 ? .3 : 1)); s.hit = Math.max(0, s.hit - dt); s.atk = Math.max(0, s.atk - dt);
  if (!s.base) { s.base = {}; for (const n of ['Spine', 'Spine1', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand']) s.base[n] = new THREE.Quaternion(); } for (const n in s.base) s.base[n].copy(s.B[n].quaternion);
  const B = s.B, w = Math.sin(s.ph * 2.3), a = s.atk > 0 ? Math.sin(Math.PI * (1 - s.atk / .55)) : 0; // a: pençe savurma
  B.Spine.rotateX(.16 + a * .22 - (s.hit > 0 ? .4 : 0)); B.Spine1.rotateZ(w * .06); B.Head.rotateZ(s.tilt + w * .05); B.Head.rotateX(-.12 - a * .2);
  for (const k of [1, -1]) { const L = k > 0, n = L ? 'Left' : 'Right', me = L === (s.side > 0), up = me ? a : a * .3, lz = L ? .0 : .16; // model uzayı: ileri -Z, sol taraf -X
    const sx = L ? -1 : 1; aim(s.m, B[n + 'Arm'], new THREE.Vector3(sx * (.3 + up * .25), -.34 + up * 1.1 + w * k * .06 + lz, -1)); aim(s.m, B[n + 'ForeArm'], new THREE.Vector3(sx * (-.1 - up * .3), .02 + up * .5 - lz + Math.sin(s.ph * 1.7 + k) * .08 - (s.atk > 0 && s.atk < .27 && me ? 1.1 : 0), -1));
    aim(s.m, B[n + 'Hand'], new THREE.Vector3(sx * -.1, -.45 + up * .3, -1)); } }
function animDog(s, dt, near) { s.hit = Math.max(0, s.hit - dt); s.atk = Math.max(0, s.atk - dt); s.act.timeScale = near ? .28 : 1.22; s.mix.update(dt * (s.hit > 0 ? .3 : 1));
  const a = s.atk > 0 ? Math.sin(Math.PI * (1 - s.atk / .55)) : 0; s.body.position.set(0, -1.05 * s.sc + a * .95, a * .4); s.body.rotation.x = -a * .5; s.B.Neck.rotateZ(Math.sin(s.ph * 9) * (near ? .1 : .03)); s.sh.position.z = a * .5; }
export function attack(g) { const s = g.userData.z; s.atk = .55; s.side *= -1; }
export function hitZ(g) { g.userData.z.hit = .22; }
export function flash(g, on) { const m = g.userData.z.mat; m.emissive.setHex(on ? 0x360604 : 0); }
// devrilme: t 0..1
export function fall(g, t) { const s = g.userData.z, k = Math.min(1, t * 1.6), e = k * k * (2 - k); if (s.dog) { s.body.rotation.set(0, 0, e * 1.5); s.body.position.set(0, -1.05 * s.sc + e * .13, 0); if (t > .75) g.position.y -= .02; return; } s.body.rotation.x = -e * Math.PI / 2 * .97; s.body.position.y = -1.05 * s.sc + e * .14; s.sh.scale.set(1, 1 + e * .6, 1); if (t > .75) g.position.y -= .02; }
export function free(g) { g.userData.z.mix.stopAllAction(); g.userData.z.mat.dispose(); }
