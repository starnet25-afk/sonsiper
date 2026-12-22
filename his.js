// Son Siper - gerçeklik ve oynanış hissi: geri tepme, kurşun izi, toz, kan, patlama, enkaz, yön/mesafeli ses, yankı, ortam sesi, vurulma yönü
import * as THREE from './three.module.min.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = Math.random, rr = (a, b) => a + R() * (b - a), FL = -1.4;
let X = null, map = false, region = 0, playing = false;
const bol = () => X.S.fx !== false; // Ayarlar > Efekt: Çok

// ================= SES =================
let A = null, cikis = null, bus = null, lp = null, wet = null, pos = null, sus = 0, amb = null, ambT = 6, kalpT = 0, muf = 0;
const IR = [[.9, 2.6], [1.3, 2.2], [1.1, 2.4], [.55, 4], [1.7, 1.7]]; // bölgeye göre yankı süresi ve sönümü
const irs = {};
function ir(i) { if (irs[i]) return irs[i]; const [d, p] = IR[i], n = A.sampleRate * d | 0, b = A.createBuffer(2, n, A.sampleRate);
  for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); let y = 0; for (let j = 0; j < n; j++) { const k = j / n, a = .12 + .5 * (1 - k); y += ((R() * 2 - 1) - y) * a; q[j] = y * Math.pow(1 - k, p) * (j < A.sampleRate * .012 ? 0 : 1); } for (const [t, g] of [[.07, .5], [.13, .33], [.21, .2]]) { const s = (t + c * .011) * A.sampleRate | 0; for (let j = 0; j < 260 && s + j < n; j++) q[s + j] += (R() * 2 - 1) * g * (1 - j / 260); } }
  return irs[i] = b; }
function chain(a) { if (A === a) return; A = a; const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = .003; c.release.value = .18; cikis = a.createGain(); c.connect(cikis); cikis.connect(a.destination);
  lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.connect(c); bus = a.createGain(); bus.connect(lp);
  try { const cv = a.createConvolver(), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160; wet = a.createGain(); wet.gain.value = 0; wet._cv = cv; bus.connect(wet); wet.connect(hp); hp.connect(cv); cv.connect(lp); } catch (e) { wet = null; } }
// seslerin bağlanacağı yer; at() içindeyse yöne ve uzaklığa göre
export function out(a) { chain(a); if (!pos) return bus; const p = pos, d = p.length(), g = a.createGain(); g.gain.value = Math.max(.3, Math.min(1.1, 1.15 / (1 + (d / 20) ** 2)));
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(2200, 17000 - d * 480); f.connect(g); let e = g;
  if (a.createStereoPanner) { const q = p.clone().applyQuaternion(X.camera.quaternion.clone().invert()), s = a.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, q.x / Math.max(1.5, d))) * .8; g.connect(s); e = s; } e.connect(bus); return f; }
// arkadaş konuşurken oyun sesini kıs
let kisik = false; export function kis(v) { if (v === kisik || !lp) return; kisik = v; cikis.gain.setTargetAtTime(v ? .38 : 1, A.currentTime, v ? .08 : .35); }
export function at(p, fn) { pos = map && X.scene ? p.clone() : null; try { fn(); } finally { pos = null; } }
function env() { if (!A || !wet) return; const on = map && playing && X.S.sound; wet.gain.value = on ? .34 : 0; if (on && wet._i !== region) { wet._i = region; wet._cv.buffer = ir(region); }
  if (on && !amb) { const n = A.sampleRate * 4, b = A.createBuffer(1, n, A.sampleRate), q = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y += ((R() * 2 - 1) - y) * .05; q[i] = y * 3; } for (let i = 0; i < 4000; i++) { const k = i / 4000; q[i] = q[i] * k + q[n - 4000 + i] * (1 - k); }
    const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / A.sampleRate; const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'bandpass'; f.Q.value = .5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(lp); s.start(); amb = { f, g }; }
  if (amb) { const t = performance.now() / 1000, sea = region === 1, w = sea ? .5 + .5 * Math.sin(t * .75) : .5 + .3 * Math.sin(t * .31) + .2 * Math.sin(t * .83 + 1); amb.f.frequency.setTargetAtTime(sea ? 420 + w * 500 : region === 3 ? 520 + w * 420 : 190 + w * 230, A.currentTime, .3); amb.g.gain.setTargetAtTime(on ? (sea ? .02 + .06 * w * w : .025 + .035 * w) : 0, A.currentTime, .3); } }
const tik = (f, t0, vol, dur) => { if (!A || !X.S.sound) return; const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + t0; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .8, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(bus || A.destination); o.start(t); o.stop(t + dur + .02); };
const kovanSes = sh => { const t = rr(.38, .55); if (sh) { tik(900, t, .05, .05); tik(760, t + .11, .025, .04); } else { tik(rr(4200, 5200), t, .035, .07); tik(rr(4800, 5600), t + rr(.07, .12), .018, .05); } };
function vizz() { if (!A || !X.S.sound) return; const n = A.sampleRate * .16 | 0, b = A.createBuffer(1, n, A.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (R() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2; const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime; s.buffer = b; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(rr(3200, 4600), t); f.frequency.exponentialRampToValueAtTime(900, t + .16); g.gain.value = .55; s.connect(f); f.connect(g); let e = g; if (A.createStereoPanner) { const p = A.createStereoPanner(), sd = R() < .5 ? -1 : 1; p.pan.setValueAtTime(sd * .8, t); p.pan.linearRampToValueAtTime(-sd * .3, t + .16); g.connect(p); e = p; } e.connect(bus); s.start(t + .04); }

// ================= GERİ TEPME VE KAMERA =================
const TEP = { tabanca: [.85, .3], tufek: [.34, .22], pompali: [2.3, .5], keskin: [2.6, .5], altipatlar: [1.9, .55], agir: [2.1, .6], seri: [.27, .24], bullpup: [.26, .16], tamburlu: [1.25, .45], hafif: [.3, .22], makineli: [.42, .32], roket: [2, .5] }, D = Math.PI / 180;
let tp = 0, ty = 0, kp = 0, ky = 0, sr = 0, sarT = 0, sarA = 0, roll = 0, fov = 0, lq = null; const kq = new THREE.Quaternion(), ke = new THREE.Euler(), base = new THREE.Quaternion(), vq = new THREE.Quaternion(); let held = false, seri = 0;
export function tepme(k, rec = 1, mul = 1) { if (!map) return; const [a, b] = TEP[k] || TEP.tabanca; seri = Math.min(1, seri + .12); const m = mul * D * Math.min(1.3, .55 + .45 * rec); tp = Math.min(5.5 * D, tp + a * m * (1 - seri * .35)); ty += (R() - .5) * 2 * b * m; ty = Math.max(-2 * D, Math.min(2 * D, ty)); fov = Math.min(1, fov + a * .3); isik(.1 + a * .06); }
// nişan ve görüntü birlikte teper; nokta her zaman merminin gideceği yeri gösterir
export function cam0() { if (held) { X.camera.quaternion.copy(base); held = false; } }
export function cam1(dt) { const c = X.camera, u = Math.min(1, dt * 9); seri = Math.max(0, seri - dt * 1.6); tp -= tp * u; ty -= ty * u; const w = Math.min(1, dt * 34); kp += (tp - kp) * w; ky += (ty - ky) * w;
  base.copy(c.quaternion); held = true; if (map && (Math.abs(kp) + Math.abs(ky) > 1e-5)) c.quaternion.multiply(kq.setFromEuler(ke.set(kp, ky, 0, 'YXZ'))); }
// sarsıntı yalnız çizimde: nişanı bozmaz
export const sars = a => { sarA = Math.max(sarA, a); sarT = Math.max(sarT, Math.min(.5, .14 + a * .022)); };
let vh = false, ff = 0;
export function view() { const c = X.camera; vh = false; if (!map) return; const k = sarT > 0 ? Math.min(1, sarT / .2) * sarA * .0011 : 0; if (k > 1e-5 || Math.abs(roll) > 1e-4) { vh = true; vq.copy(c.quaternion); const t = performance.now(); c.quaternion.multiply(kq.setFromEuler(ke.set(k * (Math.sin(t * .071) + (R() - .5)), k * (Math.sin(t * .057 + 2) + (R() - .5)), roll + k * .9 * Math.sin(t * .043), 'YXZ'))); }
  if (fov > .01 && !X.zoom()) { ff = c.fov; c.fov = ff * (1 - fov * .022); c.updateProjectionMatrix(); } else ff = 0; }
export function unview() { const c = X.camera; if (vh) c.quaternion.copy(vq); if (ff) { c.fov = ff; c.updateProjectionMatrix(); ff = 0; } }

// ================= IŞIK PARLAMASI =================
let fl = 0, hb = 0, hs = -1; function isik(a) { fl = Math.min(1.1, Math.max(fl, a)); }
function updLight(dt) { const h = X.hemi; if (h.intensity !== hs) hb = h.intensity; if (fl > 0) { fl = Math.max(0, fl - dt * (fl > .4 ? 3.2 : 5)); h.intensity = hb * (1 + fl); } else if (h.intensity !== hb) h.intensity = hb; hs = h.intensity; }

// ================= PARÇACIKLAR (tek çizim) =================
const N = 420, pp = new Float32Array(N * 3).fill(-99), pc = new Float32Array(N * 3), pv = new Float32Array(N * 3), pl = new Float32Array(N), pb = new Uint8Array(N); let pi = 0, pLive = 0, pts = null; const col = new THREE.Color();
const FC = [0x6b6259, 0x767a7c, 0x8f7c5c, 0xdfe6ee, 0x6a645c], TOZ = [0xa89a88, 0xa9adb0, 0xc4ad84, 0xf0f4f8, 0xa09684];
function chip(p, n, c, v, up, life, dir) { if (!bol()) n = n * .4 | 0; for (let i = 0; i < n; i++) { const j = pi; pi = (pi + 1) % N; const s = v * rr(.3, 1); pp[j * 3] = p.x; pp[j * 3 + 1] = p.y; pp[j * 3 + 2] = p.z; pv[j * 3] = (R() - .5) * 2 * s + (dir ? dir.x * s : 0); pv[j * 3 + 1] = (R() - .3) * s + up * R() + (dir ? dir.y * s : 0); pv[j * 3 + 2] = (R() - .5) * 2 * s + (dir ? dir.z * s : 0); col.set(c).multiplyScalar(rr(.55, 1.1)); pc[j * 3] = col.r; pc[j * 3 + 1] = col.g; pc[j * 3 + 2] = col.b; pl[j] = life * rr(.6, 1.2); pb[j] = 0; } pLive = 2.5; }
function updChips(dt) { if (pLive <= 0) { pts.visible = false; return; } pLive -= dt; pts.visible = true; for (let j = 0; j < N; j++) { if (pl[j] <= 0) continue; pl[j] -= dt; if (pl[j] <= 0) { pp[j * 3 + 1] = -99; continue; } if (pb[j] > 2) continue; pv[j * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) pp[j * 3 + k] += pv[j * 3 + k] * dt; if (pp[j * 3 + 1] < FL + .02) { pp[j * 3 + 1] = FL + .02; pv[j * 3 + 1] *= -.35; pv[j * 3] *= .5; pv[j * 3 + 2] *= .5; pb[j]++; } } pts.geometry.attributes.position.needsUpdate = pts.geometry.attributes.color.needsUpdate = true; }

// ================= İZLER: kurşun deliği, yanık, kan =================
const tex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const blob = (x, a, b, r, c0, c1) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const T = {
  delik: () => tex(64, x => { blob(x, 32, 32, 30, 'rgba(200,190,175,.75)', 'rgba(200,190,175,0)'); for (let i = 0; i < 9; i++) { const a = R() * 6.28, l = rr(12, 26); x.strokeStyle = 'rgba(20,18,16,.65)'; x.lineWidth = rr(.8, 1.8); x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * l * .6 + rr(-2, 2), 32 + Math.sin(a) * l * .6 + rr(-2, 2)); x.lineTo(32 + Math.cos(a) * l, 32 + Math.sin(a) * l); x.stroke(); } blob(x, 32, 32, 13, 'rgba(8,7,6,1)', 'rgba(30,26,22,0)'); blob(x, 32, 32, 7, 'rgba(0,0,0,1)', 'rgba(0,0,0,.8)'); }),
  yanik: () => tex(256, x => { for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * R() * 84; blob(x, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rr(16, 44), 'rgba(12,10,8,.26)', 'rgba(12,10,8,0)'); } for (let i = 0; i < 40; i++) { const a = R() * 6.28, r0 = rr(20, 50), r1 = rr(70, 124); x.strokeStyle = `rgba(14,11,9,${rr(.1, .34)})`; x.lineWidth = rr(1, 5); x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); x.stroke(); } }),
  kan: () => tex(128, x => { for (let i = 0; i < 9; i++) blob(x, 64 + rr(-14, 14), 64 + rr(-14, 14), rr(12, 25), 'rgba(74,6,4,.95)', 'rgba(60,4,3,0)'); for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = rr(22, 58), r = rr(.8, 4); x.fillStyle = `rgba(80,6,4,${rr(.5, .95)})`; x.beginPath(); x.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * rr(1, 2.2), r, a, 0, 7); x.fill(); } })
};
const dec = {}; const flat = new THREE.PlaneGeometry(1, 1);
function decal(k, n, life) { const l = []; const t = T[k](); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: 2, toneMapped: true })); m.visible = false; m.renderOrder = 1; X.scene.add(m); l.push(m); } dec[k] = { l, i: 0, life }; }
function put(k, p, n, size, op = 1, grow = 0) { const d = dec[k], m = d.l[d.i]; d.i = (d.i + 1) % d.l.length; m.position.copy(p); m.rotation.set(n === 1 ? -Math.PI / 2 : 0, n === 0 ? Math.PI / 2 : 0, 0); m.rotateZ(R() * 6.28); m.visible = true; m.userData = { t: 0, s: size, op, grow }; m.scale.setScalar(grow ? size * .2 : size); m.material.opacity = op; m.material.color.setScalar(X.night() ? .6 : 1); return m; }
function updDec(dt) { for (const k in dec) { const d = dec[k]; for (const m of d.l) { if (!m.visible) continue; const u = m.userData; u.t += dt; if (u.grow && u.t < u.grow) m.scale.setScalar(u.s * (.2 + .8 * Math.sqrt(u.t / u.grow))); const f = d.life - u.t; if (f < 2) { m.material.opacity = u.op * Math.max(0, f / 2); if (f <= 0) m.visible = false; } } } }

// ================= İZLİ MERMİ =================
const TR = []; let ti = 0; const up = V(0, 1, 0);
export function mermi(a, b, c, own) { if (!map) return false; const o = TR[ti]; ti = (ti + 1) % TR.length; o.a.copy(a); o.d.copy(b).sub(a); o.L = o.d.length(); if (o.L < .3) return true; o.d.multiplyScalar(1 / o.L); o.t = 0; o.sp = own ? 190 : 95; o.len = own ? 2.6 : 2.2; o.w = own ? .012 : .022; o.m.material.color.set(c); o.on = true; o.m.quaternion.setFromUnitVectors(up, o.d); o.m.visible = true; o.f = 1; set(o);
  if (!own && a.length() > 3 && b.length() < 3) vizz(); return true; }
function set(o) { const h = Math.min(o.L, o.t * o.sp + o.len), t = Math.max(0, h - o.len), l = Math.max(.05, h - t); o.m.position.copy(o.a).addScaledVector(o.d, t + l / 2); const w = o.w * (1 + o.m.position.length() * .07); o.m.scale.set(w, l, w); }
function updTr(dt) { for (const o of TR) { if (!o.on) continue; if (o.f) { o.f = 0; continue; } o.t += dt; if (o.t * o.sp > o.L) { o.on = false; o.m.visible = false; continue; } set(o); } }

// ================= PUFLAR (toz, kan sisi, ateş topu) =================
const PF = []; let puTex = null, qi = 0;
function puf(p, c, s0, s1, life, op, vy = .3, add = false, vx = 0, vz = 0) { const o = PF[qi]; qi = (qi + 1) % PF.length; const m = o.s.material; o.s.position.copy(p); if (s1 > .6) o.s.position.y = Math.max(p.y, FL + s1 * .34); m.toneMapped = !add; m.color.set(c); m.opacity = op; const bl = add ? THREE.AdditiveBlending : THREE.NormalBlending; if (m.blending !== bl) { m.blending = bl; m.needsUpdate = true; } m.rotation = R() * 6; Object.assign(o, { t: 0, s0, s1, life, op, vy, vx, vz, on: true }); o.s.scale.setScalar(s0); o.s.visible = true; }
function updPuf(dt) { for (const o of PF) { if (!o.on) continue; o.t += dt; const k = o.t / o.life; if (k >= 1) { o.on = o.s.visible = false; continue; } o.s.scale.setScalar(o.s0 + (o.s1 - o.s0) * (1 - (1 - k) ** 2.4)); o.s.material.opacity = o.op * (1 - k) * Math.min(1, k * 14 + .35); o.s.position.y += o.vy * dt; o.s.position.x += o.vx * dt * (1 - k); o.s.position.z += o.vz * dt * (1 - k); } }

export function duman(p, n, s) { if (!map) return false; n = Math.max(1, Math.round(n * (bol() ? .8 : .4))); const g = X.night(); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * .32 * s, q = i % 3 ? (g ? 0x4a4642 : 0x6c665f) : (g ? 0x35322f : 0x4c4843); puf(V(p.x + Math.cos(a) * r, p.y + R() * .3 * s, p.z + Math.sin(a) * r), q, s * .3, s * rr(.75, 1.15), rr(1.3, 2.3), n > 4 ? .6 : .5, rr(.25, .7), false, Math.cos(a) * .35 * s + .2, Math.sin(a) * .35 * s); } return true; }
// ================= OLAYLAR =================
export function duvar(p, n, dir, big) { if (!map) return; const d = p.length(), q = p.clone().addScaledVector(dir, -.02 - d * .0012), c = FC[region], out = V(n === 0 ? -Math.sign(dir.x) : 0, n === 1 ? 1 : 0, n === 2 ? -Math.sign(dir.z) : 0);
  if (n !== 1 || region !== 3) put('delik', q, n, rr(.11, .16) * (big ? 1.5 : 1) * (1 + d * .045), .95); chip(q, big ? 11 : 7, c, 1.7, 1.4, .9, out);
  puf(q.clone().addScaledVector(out, .06), TOZ[region], .1 + d * .004, (n === 1 ? .7 : .5) * (big ? 1.5 : 1) + d * .02, rr(.5, .8), n === 1 ? .5 : .42, n === 1 ? .55 : .15, false, out.x * .7, out.z * .7);
  if (n !== 1 && R() < .3) X.spark(q, 0xffd9a0, 5, 3.2, .16, .05); }
export function kan(p, head, z) { if (!map) return; const c = 0x5e0503; chip(p, head ? 16 : 8, c, head ? 2.1 : 1.4, .9, .8, p.clone().normalize().multiplyScalar(.9)); puf(p, 0x6e0a06, .08, head ? .62 : .38, .42, head ? .7 : .55, -.1); }
export function dustu(p, dog) { if (!map) return; setTimeout(() => { if (map) put('kan', V(p.x + rr(-.2, .2), FL + .035, p.z + rr(-.2, .2)), 1, dog ? .8 : rr(1.1, 1.5), .85, 2.2); }, 620); puf(V(p.x, FL + .2, p.z), TOZ[region], .3, 1.3, 1.1, .3, .15); }
export function patla(p, s = 1) { if (!map) return; const d = p.length(), y = p.y < FL + 1.3; isik(Math.min(1, 7 * s / Math.max(5, d)) * .9); sars(Math.min(26, 90 * s / Math.max(3.4, d)));
  for (let i = 0; i < (bol() ? 7 : 3); i++) { const a = R() * 6.28, r = rr(0, .5) * s; puf(V(p.x + Math.cos(a) * r, p.y + rr(.1, .7) * s, p.z + Math.sin(a) * r), i % 2 ? 0xff4a10 : 0xff8428, .5 * s, rr(1.5, 2.5) * s, rr(.3, .55), .62, 1.2, true); }
  if (y) { par.position.set(p.x, FL + .04, p.z); par.scale.setScalar(9 * s); parT = 1; }
  chip(p, 34, FC[region], 6 * s, 4.5, 1.6); if (y) { put('yanik', V(p.x, FL + .03, p.z), 1, 3.1 * s, .9); const n = bol() ? 9 : 4; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * .4; puf(V(p.x, FL + .25, p.z), TOZ[region], .5, 2.1 * s, rr(.8, 1.3), .5, .25, false, Math.cos(a) * 4 * s, Math.sin(a) * 4 * s); } }
  if (d < 6 && playing) { muf = Math.max(muf, 1); tik(3600, .05, .05, 1.1); } }
// vurulan dronun yanan parçaları düşer
const EN = []; const enG = [new THREE.BoxGeometry(.2, .05, .06), new THREE.BoxGeometry(.13, .08, .11), new THREE.CylinderGeometry(.045, .045, .05, 8)], enM = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: .7, metalness: .4 });
export function enkaz(p, s = 1) { if (!map) return; for (let i = 0; i < (bol() ? 4 : 2); i++) { const o = EN.find(e => !e.on) || EN[0]; o.on = true; o.t = 0; o.st = 0; o.b = 0; o.m.visible = true; o.m.position.copy(p); o.m.scale.setScalar(rr(.8, 1.5) * Math.max(.8, Math.min(2.2, s * 1.6))); o.v.set(rr(-2, 2), rr(.5, 3), rr(-2, 2)); o.r.set(rr(-9, 9), rr(-9, 9), rr(-9, 9)); o.yan = i < 2; } chip(p, 14, 0x2a2c30, 3.4, 1.5, 1.8); }
function updEn(dt) { for (const o of EN) { if (!o.on) continue; o.t += dt; if (o.t > 3.6) { o.on = o.m.visible = false; continue; } if (o.b < 3) { o.v.y -= 9.8 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.r.x * dt; o.m.rotation.y += o.r.y * dt; o.m.rotation.z += o.r.z * dt; if (o.m.position.y < FL + .05) { o.m.position.y = FL + .05; if (!o.b) puf(o.m.position, TOZ[region], .15, .7, .6, .4, .2); o.b++; o.v.y *= -.32; o.v.x *= .55; o.v.z *= .55; o.r.multiplyScalar(.4); } } else if (o.t > 3) o.m.position.y -= dt * .2;
    o.st -= dt; if (o.yan && o.st <= 0) { o.st = o.b < 3 ? .05 : .16; puf(o.m.position, 0x2b2826, .12, rr(.45, .75), .9, .5, .5); if (o.t < 1.6) puf(o.m.position, 0xff8a2a, .16, .05, .16, .9, .3, true); } } }

// ================= VURULMA =================
let src = null; const YON = []; let vig = null, vk = -1;
export const kim = p => { src = p; };
export function vurul(n, hp) { if (!map) return; const p = src; roll = (R() < .5 ? -1 : 1) * Math.min(.05, .014 + n * .0012); if (p) { YON.push({ x: p.x, z: p.z, t: 1.3 }); if (YON.length > 4) YON.shift(); const h = X.heading(), a = Math.atan2(-p.x, -p.z) - h; roll = (Math.sin(a) > 0 ? -1 : 1) * Math.abs(roll); } sars(Math.min(9, 2.5 + n * .25)); tp += Math.min(1.6, .4 + n * .05) * D; if (n >= 18) muf = Math.max(muf, .55); }
export function ciz(x, w, h, dpr) { if (!YON.length) return; const hd = X.heading(), r = Math.min(w, h) * .19; x.save(); x.translate(w / 2, h / 2); for (const o of YON) { const a = Math.atan2(-o.x, -o.z) - hd, k = Math.min(1, o.t * 1.6); x.save(); x.rotate(-a); x.globalAlpha = k * .9; const g = x.createLinearGradient(0, -r - 16 * dpr, 0, -r + 4 * dpr); g.addColorStop(0, 'rgba(255,40,24,0)'); g.addColorStop(1, 'rgba(255,40,24,.95)'); x.strokeStyle = g; x.lineWidth = 10 * dpr; x.beginPath(); x.arc(0, 0, r + 4 * dpr, -Math.PI / 2 - .34, -Math.PI / 2 + .34); x.stroke(); x.restore(); } x.restore(); x.globalAlpha = 1; }

// ================= AĞIR ÇEKİM =================
let sl = 0, sk = 1; export function yavas(t = .5, k = .35) { if (map) { sl = t; sk = k; } }
export const zaman = dt => { if (sl <= 0) return dt; sl -= dt; return dt * (sl > .18 ? sk : sk + (1 - sk) * (1 - Math.max(0, sl) / .18)); };

// ================= KURULUM VE DÖNGÜ =================
let sunS = null, par = null, parT = 0;
export function init(x) { X = x; vig = document.getElementById('azcan'); puTex = tex(128, c => { for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 40, y = Math.sin(a) * d, r = rr(8, 22) * (1.15 - d / 60), v = 205 - y * 1.1 + rr(-22, 22) | 0; blob(c, 64 + Math.cos(a) * d, 64 + y, r, `rgba(${v},${v},${v},.34)`, `rgba(${v},${v},${v},0)`); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(pc, 3)); pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .055, vertexColors: true, sizeAttenuation: true })); pts.frustumCulled = false; pts.visible = false; X.scene.add(pts);
  decal('delik', 44, 24); decal('yanik', 7, 40); decal('kan', 12, 26);
  par = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: X.glowTex(), color: 0xff8a30, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, toneMapped: false })); par.rotation.x = -Math.PI / 2; par.visible = false; X.scene.add(par);
  const cg = new THREE.CylinderGeometry(1, .35, 1, 6, 1, true); for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); m.visible = false; m.frustumCulled = false; X.scene.add(m); TR.push({ m, a: V(0, 0, 0), d: V(0, 0, 0), on: false }); }
  for (let i = 0; i < 110; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puTex, transparent: true, depthWrite: false })); s.visible = false; X.scene.add(s); PF.push({ s, on: false }); }
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(enG[i % 3], enM); m.visible = false; X.scene.add(m); EN.push({ m, v: V(0, 0, 0), r: V(0, 0, 0), on: false }); }
  window.__his = { dec, PF, EN, TR };
  sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: .5 })); sunS.visible = false; X.scene.add(sunS); }
export function sahne(on, i) { map = on; region = i < 0 ? 0 : i; temiz(); if (on) { X.hemi.intensity *= 1.28; hs = hb = X.hemi.intensity; fl = 0; } document.documentElement.classList.toggle('harita', on); if (on) { const d = X.sun.position.clone().sub(X.sun.target.position).normalize(); sunS.position.copy(d).multiplyScalar(130); sunS.scale.setScalar(X.night() ? 42 : 78); sunS.material.color.copy(X.sun.color); sunS.material.opacity = X.night() ? .3 : .5; } sunS.visible = on; }
export function temiz() { for (const k in dec) for (const m of dec[k].l) m.visible = false; for (const o of [...PF]) { o.on = o.s.visible = false; } for (const o of [...TR, ...EN]) { o.on = o.m.visible = false; } pp.fill(-99); pl.fill(0); if (pts) pts.geometry.attributes.position.needsUpdate = true; YON.length = 0; tp = ty = kp = ky = sarT = sarA = roll = fov = sl = muf = 0; src = null; }
let eT = 0;
export function upd(dt, on, hp) { playing = on; updLight(dt); updTr(dt); if (!map) { if ((eT -= dt) <= 0) { eT = .5; env(); } if (vig && vk !== 0) { vk = 0; vig.style.opacity = 0; } return; }
  if (parT > 0) { parT -= dt * 2.4; par.visible = parT > 0; par.material.opacity = Math.max(0, parT) ** 2 * .8; }
  updChips(dt); updPuf(dt); updDec(dt); updEn(dt); if (sarT > 0) { sarT -= dt; if (sarT <= 0) sarA = 0; } roll *= Math.max(0, 1 - dt * 6); fov = Math.max(0, fov - dt * 7); for (let i = YON.length - 1; i >= 0; i--) if ((YON[i].t -= dt) <= 0) YON.splice(i, 1);
  muf = Math.max(0, muf - dt * .75); const az = on && hp > 0 && hp <= 30 ? 1 - hp / 45 : 0; if ((eT -= dt) <= 0) { eT = .25; env(); }
  if (lp) { const f = 20000 * Math.pow(.05, Math.min(1, muf)) * (az ? .3 : 1); if (Math.abs(f - (lp._f || 0)) > 50) { lp._f = f; lp.frequency.setTargetAtTime(Math.max(700, f), A.currentTime, .05); } }
  if (az) { kalpT -= dt; if (kalpT <= 0) { kalpT = .72 + hp * .012; for (const [t, v] of [[0, .5], [.17, .36]]) if (A && X.S.sound) { const o = A.createOscillator(), g = A.createGain(), s = A.currentTime + t; o.frequency.setValueAtTime(68, s); o.frequency.exponentialRampToValueAtTime(38, s + .13); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .17); o.connect(g); g.connect(lp); o.start(s); o.stop(s + .2); } } } else kalpT = 0;
  if (vig) { const o = az ? Math.round((.22 + az * .34 + .2 * Math.max(0, kalpT - .35)) * 25) / 25 : 0; if (o !== vk) { vk = o; vig.style.opacity = o; } }
  if (on && (ambT -= dt) <= 0) { ambT = rr(7, 17); const p = V(rr(-60, 60), 2, -90); if (region !== 3 || R() < .5) { pos = p; try { R() < .55 ? X.ses('boom', .16, rr(.4, .55)) : [0, .11, .22, .33].slice(0, 2 + R() * 3 | 0).forEach(t => X.ses('shot2', .09, .6, t)); } finally { pos = null; } } } }
export { kovanSes };
