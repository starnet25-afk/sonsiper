// Son Siper - 3B savaş haritaları: yıkık sokak, liman, askeri üs.
// Dokular ve modeller CC0 (ambientCG, Poly Haven), geri kalanı burada üretilir. Oyuncu (0,0,0), zemin FL.
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { yeni, texs } from './map2.js';
import { yeni3, texs3 } from './map3.js';
export const FL = -1.4;
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HW = 9, FH = 3.2; // sokak yarı genişliği, kat yüksekliği

// ---------- Birleştirilmiş geometri ----------
const B = {};
const buf = m => B[m] || (B[m] = { p: [], n: [], u: [], c: [], i: [] });
const col = new THREE.Color();
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
// a,b: karşı köşeler; c0/c1: alt ve üst ton (gömülü gölge)
function box(m, a, b, c0 = 1, c1 = c0, tint = 0xffffff, us = 1) {
  const g = buf(m), lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])]; col.set(tint);
  for (const [ax, s] of FACES) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, k = g.p.length / 3, w = s > 0 ? hi[ax] : lo[ax];
    for (const [du, dv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const p = [0, 0, 0]; p[ax] = w; p[u] = du ? hi[u] : lo[u]; p[v] = dv ? hi[v] : lo[v]; g.p.push(...p);
      const n = [0, 0, 0]; n[ax] = s; g.n.push(...n); g.u.push(...(ax === 0 ? [p[2] * us, p[1] * us] : ax === 1 ? [p[0] * us, p[2] * us] : [p[0] * us, p[1] * us]));
      const t = p[1] <= lo[1] ? c0 : c1; g.c.push(col.r * t, col.g * t, col.b * t);
    }
    if (s > 0) g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else g.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
}
// dört köşe (sağ el sırası), atlas uv'si
function quad(m, q, uv = [0, 0, 1, 1], c = 1, tint = 0xffffff) {
  const g = buf(m), k = g.p.length / 3; col.set(tint); const n = V(...q[1]).sub(V(...q[0])).cross(V(...q[3]).sub(V(...q[0]))).normalize();
  const U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
  for (let i = 0; i < 4; i++) { g.p.push(...q[i]); g.n.push(n.x, n.y, n.z); g.u.push(...U[i]); g.c.push(col.r * c, col.g * c, col.b * c); }
  g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
const _v = V(0, 0, 0), _n = new THREE.Matrix3();
function geo(m, G, mat, tint = 0xffffff, us = 1, shade) {
  const g = buf(m), k = g.p.length / 3, P = G.attributes.position, N = G.attributes.normal, UV = G.attributes.uv; _n.getNormalMatrix(mat); col.set(tint);
  for (let i = 0; i < P.count; i++) {
    _v.fromBufferAttribute(P, i).applyMatrix4(mat); const y = _v.y; g.p.push(_v.x, _v.y, _v.z); const x = _v.x, z = _v.z; _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); g.n.push(_v.x, _v.y, _v.z);
    if (us) { const ax = Math.abs(_v.x), ay = Math.abs(_v.y), az = Math.abs(_v.z); g.u.push(...(ay > ax && ay > az ? [x * us, z * us] : ax > az ? [z * us, y * us] : [x * us, y * us])); } else g.u.push(UV.getX(i), UV.getY(i));
    const s = shade ? shade(y) : 1; g.c.push(col.r * s, col.g * s, col.b * s);
  }
  if (G.index) for (let i = 0; i < G.index.count; i++) g.i.push(k + G.index.getX(i)); else for (let i = 0; i < P.count; i++) g.i.push(k + i);
}
const TR = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// ---------- Tuval dokuları ----------
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// cam atlası: 0 sağlam, 1 kırık, 2 perdeli, 3 çatlak
const glassTex = () => canvas(1024, 256, x => {
  for (let k = 0; k < 4; k++) {
    x.save(); x.translate(k * 256, 0); x.beginPath(); x.rect(0, 0, 256, 256); x.clip();
    const g = x.createLinearGradient(0, 0, 200, 256); g.addColorStop(0, 'rgba(150,160,168,.95)'); g.addColorStop(.45, 'rgba(70,80,90,.93)'); g.addColorStop(1, 'rgba(28,33,40,.95)');
    if (k === 1) { x.fillStyle = g; for (let i = 0; i < 26; i++) { const a = R() * 6.28, e = 128 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), px = 128 + Math.cos(a) * e, py = 128 + Math.sin(a) * e, L = 30 + R() * 62, t = .16 + R() * .16; x.beginPath(); x.moveTo(128 + Math.cos(a - t) * e * 1.05, 128 + Math.sin(a - t) * e * 1.05); x.lineTo(128 + Math.cos(a) * (e - L), 128 + Math.sin(a) * (e - L)); x.lineTo(128 + Math.cos(a + t) * e * 1.05, 128 + Math.sin(a + t) * e * 1.05); x.fill(); } }
    else {
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      if (k === 2) { x.fillStyle = 'rgba(176,164,140,.85)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(110, 0); x.quadraticCurveTo(60, 120, 70, 256); x.lineTo(0, 256); x.fill(); for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(60,50,40,.25)'; x.fillRect(8 + i * 13, 0, 4, 256); } }
      if (k === 3) { x.strokeStyle = 'rgba(225,235,240,.75)'; for (let i = 0; i < 13; i++) { let a = R() * 6.28, px = 100, py = 120; x.lineWidth = 1 + R() * 1.6; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { a += (R() - .5) * .5; px += Math.cos(a) * 30; py += Math.sin(a) * 30; x.lineTo(px, py); } x.stroke(); } x.fillStyle = '#0b0d10'; x.beginPath(); x.arc(100, 120, 13, 0, 7); x.fill(); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(190,180,160,${R() * .1})`; x.fillRect(R() * 256, R() * 256, 30 + R() * 50, 20 + R() * 50); }
    }
    x.strokeStyle = 'rgba(214,208,194,1)'; x.lineWidth = 14; x.strokeRect(5, 5, 246, 246); if (k !== 1) { x.lineWidth = 9; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.stroke(); } x.restore();
  }
});
// kir atlası 4x2: is, çatlak, leke, kurşun izi, zebra, moloz tozu, yazı, akıntı
const decalTex = () => canvas(1024, 512, x => {
  const cell = (i, f) => { x.save(); x.translate((i % 4) * 256, (i >> 2) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); f(); x.restore(); };
  const blob = (cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
  cell(0, () => { for (let i = 0; i < 26; i++) { const t = R(); blob(128 + (R() - .5) * 100 * (1 - t * .4), 215 - t * 150, 24 + 34 * (1 - t), '14,12,10', .5 * (1 - t * .7)); } });
  cell(1, () => { for (let k = 0; k < 7; k++) { let a = R() * 6.28, px = 128, py = 128; for (let j = 0; j < 14; j++) { x.strokeStyle = `rgba(12,11,10,${.9 - j * .06})`; x.lineWidth = Math.max(.6, 4 - j * .28); x.beginPath(); x.moveTo(px, py); a += (R() - .5) * 1; px += Math.cos(a) * 11; py += Math.sin(a) * 11; x.lineTo(px, py); x.stroke(); } } blob(128, 128, 40, '12,10,9', .5); });
  cell(2, () => { for (let i = 0; i < 12; i++) blob(128 + (R() - .5) * 90, 128 + (R() - .5) * 90, 30 + R() * 34, '20,17,14', .28); });
  cell(3, () => { for (let i = 0; i < 26; i++) { const px = 30 + R() * 196, py = 30 + R() * 196, r = 2.5 + R() * 4; x.fillStyle = 'rgba(205,198,186,.75)'; x.beginPath(); for (let a = 0; a < 7; a++) x.lineTo(px + Math.cos(a * .9) * r * (1.6 + R()), py + Math.sin(a * .9) * r * (1.6 + R())); x.fill(); x.fillStyle = 'rgba(16,14,12,.95)'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } });
  cell(4, () => { x.fillStyle = 'rgba(222,216,202,.8)'; x.fillRect(20, 0, 216, 256); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(0,0,0,${R() * .8})`; const s = R() * 13; x.fillRect(R() * 256, R() * 256, s, s * R() * 2); } });
  cell(5, () => { for (let i = 0; i < 20; i++) blob(128 + (R() - .5) * 110, 128 + (R() - .5) * 110, 20 + R() * 40, '150,138,120', .25); });
  cell(6, () => { x.font = '900 62px Impact,"Baloo 2",sans-serif'; x.textAlign = 'center'; x.translate(128, 120); x.rotate(-.07); for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(150,22,16,${.35 + i * .2})`; x.fillText('SON', (R() - .5) * 4, 0); x.fillText('SİPER', (R() - .5) * 4, 64); } for (let i = 0; i < 9; i++) x.fillRect(-80 + R() * 160, 60, 2 + R() * 2, 12 + R() * 42); });
  cell(7, () => { for (let i = 0; i < 24; i++) { const px = R() * 256, L = 80 + R() * 170, g = x.createLinearGradient(0, 0, 0, L); g.addColorStop(0, 'rgba(26,21,16,.42)'); g.addColorStop(1, 'rgba(26,21,16,0)'); x.fillStyle = g; x.fillRect(px, 0, 4 + R() * 16, L); } });
});
const DUV = i => { const a = (i % 4) / 4, b = 1 - (i >> 2) / 2; return [a + .002, b - .498, a + .248, b - .002]; };
const SIGNS = [['FIRIN', '#7d2a1c', '#f4e3c0'], ['ECZANE', '#e9e6dc', '#b01c1c'], ['KAHVE', '#3a2a1e', '#e2c79a'], ['BERBER', '#1f3d57', '#eeeade'], ['MANAV', '#2f5a34', '#f2ecd6'], ['TERZİ', '#574a68', '#ece6da'], ['KİTAP', '#8a6a24', '#fbf3df'], ['OTEL', '#22262b', '#e8c25a']];
const signTex = () => canvas(1024, 512, x => SIGNS.forEach(([t, bg, fg], i) => {
  x.save(); x.translate((i % 2) * 512, (i >> 1) * 128); x.beginPath(); x.rect(0, 0, 512, 128); x.clip(); x.fillStyle = bg; x.fillRect(0, 0, 512, 128); x.strokeStyle = fg; x.globalAlpha = .7; x.lineWidth = 5; x.strokeRect(9, 9, 494, 110); x.globalAlpha = 1; x.fillStyle = fg; x.font = '800 78px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 70);
  for (let j = 0; j < 70; j++) { x.fillStyle = `rgba(${R() < .5 ? '40,32,24' : '130,118,100'},${R() * .35})`; x.beginPath(); x.arc(R() * 512, R() * 128, R() * 20, 0, 7); x.fill(); } x.restore(); }));
const farTex = () => canvas(256, 256, x => { x.fillStyle = '#8d8375'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = R() < .15 ? '#5d564c' : '#38352f'; x.fillRect(10 + i * 42, 10 + j * 42, 22, 26); } });
const bagTex = () => canvas(256, 256, x => { x.fillStyle = '#a8946c'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { x.fillStyle = `rgba(60,48,28,${.12 + R() * .16})`; x.fillRect(i, 0, 1.6, 256); x.fillStyle = `rgba(235,215,170,${.06 + R() * .12})`; x.fillRect(0, i, 256, 1.6); } for (let i = 0; i < 30; i++) { const g = x.createRadialGradient(128, 128, 0, 128, 128, 60); x.fillStyle = `rgba(70,56,36,${R() * .16})`; x.beginPath(); x.arc(R() * 256, R() * 256, 10 + R() * 34, 0, 7); x.fill(); } });

// ---------- Bina ----------
let sgn = 0;
let solids = []; // atış ve görüş engelleri
const solid = (x0, x1, y1, z0, z1) => solids.push([Math.min(x0, x1), FL - .5, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)]);
// O: köşe, U: duvar boyunca, N: dışa doğru
function facade(o) {
  const { O, U, N, L, floors, mat, tint = 0xffffff, ruin = 0, door = -1, shops = true, depth = 9 } = o, n = Math.max(2, Math.round(L / 2.7)), bw = L / n, us = mat === 'bricks' ? .42 : .3;
  const P = (u, v, w) => [O[0] + U[0] * u + N[0] * w, FL + v, O[2] + U[2] * u + N[2] * w];
  const flip = U[0] * N[2] - U[2] * N[0] < 0; // yüz yönü
  const face = (m, u0, u1, v0, v1, w, uv, c, t) => flip ? quad(m, [P(u1, v0, w), P(u0, v0, w), P(u0, v1, w), P(u1, v1, w)], uv, c, t) : quad(m, [P(u0, v0, w), P(u1, v0, w), P(u1, v1, w), P(u0, v1, w)], uv, c, t);
  const bx = (m, u0, u1, v0, v1, w0, w1, c0, c1, t = tint, s = us) => box(m, P(u0, v0, w0), P(u1, v1, w1), c0, c1, t, s);
  const gone = (f, b) => ruin && f >= floors - 1 && (Math.sin(b * 1.7 + O[2]) * .5 + .5 < ruin) || (ruin > .5 && f === floors - 2 && Math.sin(b * 1.7 + O[2]) * .5 + .5 < ruin - .45);
  for (let f = 0; f < floors; f++) for (let b = 0; b < n; b++) {
    const u0 = b * bw, u1 = u0 + bw, v = f * FH, um = u0 + bw / 2, ao = f === 0 ? .62 : .95;
    if (gone(f, b)) { // yıkık: basamaklı duvar parçaları, kırık döşeme, demirler
      if (gone(f - 1, b)) continue;
      for (let k = 0; k < 5; k++) { const a = gone(f, b - 1) && b > 0 || k > 1 ? 1 : 2.4, h = rr(.08, .7) * (k === 0 || k === 4 ? a : 1); bx(mat, u0 + bw * k / 5, u0 + bw * (k + 1) / 5, v, v + h, -.3, 0, .9, 1); }
      bx('concrete', u0, u1, v - .2, v, -rr(2, 4.5), .02, .5, .8, 0xffffff, .3);
      for (let k = 0; k < 3; k++) { const u = rr(u0, u1), h = rr(.5, 1.3); geo('dark', new THREE.CylinderGeometry(.012, .012, h, 4), TR(...P(u, v + h / 2, -.15), rr(-.4, .4), 0, rr(-.4, .4)), 0x5a3a26, 0); }
      face('dark', u0, u1, v - FH * .02, v, -.31, undefined, 1, 0x14130f); continue;
    }
    if (f === 0 && shops) {
      const isDoor = b === door, w = isDoor ? 1.5 : bw - .55, h = isDoor ? 2.45 : 2.35, a = um - w / 2, c = um + w / 2;
      bx(mat, u0, a, v, v + FH, -.3, 0, .55, 1); bx(mat, c, u1, v, v + FH, -.3, 0, .55, 1); bx(mat, a, c, v + h, v + FH, -.3, 0, .8, 1);
      if (isDoor) { // zombilerin çıktığı karanlık kapı
        bx('concrete', a - .12, a, 0, h + .12, -.3, .07, .6, .9); bx('concrete', c, c + .12, 0, h + .12, -.3, .07, .6, .9); bx('concrete', a, c, h, h + .12, -.3, .07, .8, .9);
        bx('dark', a - .3, a, 0, h, -3, -.3, .5, .5, 0x2a251f); bx('dark', c, c + .3, 0, h, -3, -.3, .5, .5, 0x2a251f); face('dark', a - .3, c + .3, 0, h + .1, -2.9, undefined, 1, 0x050505); bx('dark', a, c, h, h + .1, -3, -.3, .3, .3, 0x1a1712); face('decal', um - 1.6, um + 1.6, h - .5, h + 2.4, .015, DUV(0));
      } else if (R() < .62 || b === o.shut) { // kepenk
        const op = b !== o.shut && R() < .3 ? rr(.5, 1.2) : 0; face('steel', a, c, op, h, -.14, [0, op / 2, w / 2, h / 2], .8, [0xffffff, 0xb8c4b4, 0xc4a890, 0x9fb0bc][R() * 4 | 0]); face('dark', a, c, 0, h, -.5, undefined, 1, 0x0a0a0a); if (R() < .6) face('decal', a, c, .1, h, -.125, DUV(R() < .5 ? 7 : 3));
      } else { bx(mat, a, c, 0, .55, -.3, 0, .55, .75); face('dark', a, c, .5, h, -.6, undefined, 1, 0x0c0d0e); const k = R() < .6 ? 1 : 3; face('glass', a, um, .55, h, -.16, [k / 4, 0, (k + 1) / 4, 1]); face('glass', um, c, .55, h, -.16, [1 / 4, 0, 2 / 4, 1]); }
      if (!isDoor && R() < .6) { const s = (sgn = (sgn + 3) % 8), sx = (s % 2) / 2, sy = 1 - (s >> 1) / 4; bx('dark', um - 1.12, um + 1.12, h + .08, h + .66, 0, .1, 1, 1, 0x2b2622); face('sign', um - 1.1, um + 1.1, h + .1, h + .64, .108, [sx, sy - .25, sx + .5, sy]); }
      if (!isDoor && R() < .3) { const tt = [0x8a3a2a, 0x3a5a50, 0x8a7a50][R() * 3 | 0]; for (let k = 0; k < 6; k++) { const uu = u0 + .2 + (bw - .4) * k / 6, ue = uu + (bw - .4) / 6; const q = [P(uu, h + .02, .95), P(ue, h - .02, .95), P(ue, h + .55, .02), P(uu, h + .55, .02)]; quad('cloth', flip ? [q[1], q[0], q[3], q[2]] : q, undefined, k % 2 ? .95 : .72, k % 2 ? 0xcfc4ac : tt); } }
    } else {
      const ww = 1.25, wh = 1.6, sl = .85, a = um - ww / 2, c = um + ww / 2, t = v + sl + wh;
      bx(mat, u0, a, v, v + FH, -.3, 0, ao, 1); bx(mat, c, u1, v, v + FH, -.3, 0, ao, 1); bx(mat, a, c, v, v + sl, -.3, 0, ao, .95); bx(mat, a, c, t, v + FH, -.3, 0, .8, 1);
      bx('concrete', a - .1, c + .1, v + sl - .09, v + sl, -.25, .11, .7, 1); bx('concrete', a - .06, c + .06, t, t + .14, -.05, .06, .7, .95);
      face('dark', a, c, v + sl, t, -.9, undefined, 1, 0x0b0c0e); bx('dark', a - .02, a, v + sl, t, -.9, -.28, .8, .8, 0x2a261f); bx('dark', c, c + .02, v + sl, t, -.9, -.28, .8, .8, 0x2a261f);
      const r = R(); if (r < .16) { for (let k = 0; k < 4; k++) { const y = v + sl + .2 + k * .4; geo('wood', new THREE.BoxGeometry(...(U[0] ? [ww + .3, .2, .03] : [.03, .2, ww + .3])), TR(...P(um, y, .02), U[0] ? 0 : rr(-.12, .12), 0, U[0] ? rr(-.12, .12) : 0), 0xb8a88e, .5); } }
      else { const k = r < .5 ? 1 : r < .68 ? 3 : r < .84 ? 2 : 0; face('glass', a, c, v + sl, t, -.18, [k / 4, 0, (k + 1) / 4, 1]); }
      if (R() < (ruin ? .45 : .2)) face('decal', um - 1.1, um + 1.1, t - .35, t + 2, .012, DUV(0)); // is
      if (R() < .4) face('decal', um - .75, um + .75, v - .75, v + sl - .08, .012, DUV(7)); // akıntı
      if (R() < .14 && f) { // balkon
        bx('concrete', um - 1.05, um + 1.05, v - .02, v + .1, 0, .95, .5, .9); for (let k = 0; k <= 14; k++) { const u = um - 1.03 + k * .147; bx('dark', u, u + .018, v + .1, v + .95, .9, .92, 1, 1, 0x2a2b2c); } bx('dark', um - 1.05, um + 1.05, v + .95, v + .99, .88, .94, 1, 1, 0x303234); for (const s of [-1.05, 1.03]) bx('dark', um + s, um + s + .02, v + .1, v + .97, 0, .92, 1, 1, 0x2a2b2c); }
      if (R() < .16) { bx('dark', c + .12, c + .72, v + .9, v + 1.35, 0, .3, .9, 1, 0xb9b6ab); bx('dark', c + .2, c + .6, v + .95, v + 1.3, .3, .305, 1, 1, 0x3a3c3e); } // klima
    }
    if (R() < .22) face('decal', u0 + .1, u0 + 1.6, v + rr(.3, 1.2), v + 2.7, .014, DUV(3)); // kurşun izi
  }
  // kat silmeleri, saçak
  for (let f = 1; f <= floors; f++) { let s = -1; for (let b = 0; b <= n; b++) { const ok = b < n && !gone(f - 1, b) && (f < floors ? !gone(f, b) : true); if (ok && s < 0) s = b; if (!ok && s >= 0) { const top = f === floors; bx('concrete', s * bw, b * bw, f * FH - .1, f * FH + (top ? .3 : .08), top ? -.35 : -.05, top ? .2 : .07, .7, 1, 0xfffaf0); s = -1; } } }
  // yan duvarlar, çatı, iç duvar
  const H = (ruin ? floors - 1 : floors) * FH, sd = o.sides || [1, 1];
  for (const [i, u] of [[0, 0], [1, L - .3]]) if (sd[i]) { bx(mat, u, u + .3, 0, H, -depth, -.3, .5, 1); if (ruin) for (let k = 0; k < 7; k++) bx(mat, u, u + .3, H, H + rr(.2, 2.4) * (1 - k / 9), -.3 - (k + 1) * depth / 8, -.3 - k * depth / 8, 1, 1);
    for (let f = 0; f < (ruin ? floors - 1 : floors); f++) for (let k = 0; k < 2; k++) { const e = i ? L : 0, d = i ? .012 : -.012, w = -2.5 - k * 3.2, y = f * FH; const q = [P(e + d, y + 1, w), P(e + d, y + 1, w - 1.1), P(e + d, y + 2.4, w - 1.1), P(e + d, y + 2.4, w)]; const kk = R() < .5 ? 0 : 3; quad('glass', (i === 1) === flip ? q : [q[1], q[0], q[3], q[2]], [kk / 4, 0, (kk + 1) / 4, 1], .8); } }
  bx('concrete', 0, L, H - .15, H, -depth, -.3, .6, .7, 0x9a948a); if (ruin) bx('plaster', .3, L - .3, H, H + 2.2, -depth + .1, -depth + .3, .6, .9, 0xb4a48a);
  else { for (let k = 0; k < 3; k++) { const u = rr(1.5, L - 1.5), w = -rr(1.2, 4); if (R() < .5) { geo('steel', new THREE.CylinderGeometry(.55, .55, 1.3, 14), TR(...P(u, H + .95, w)), 0xaab0b4, .5); } else { bx('dark', u, u + .05, H, H + 2.6, w, w + .05, 1, 1, 0x3a3a3a); for (let j = 0; j < 4; j++) bx('dark', u - .5 + j * .06, u + .55 - j * .06, H + 1.6 + j * .28, H + 1.63 + j * .28, w, w + .03, 1, 1, 0x3a3a3a); } } }
  return { P, H };
}
function rubble(x, z, r, h, mat = 'concrete', tint = 0xffffff) {
  const seg = 16, ring = 5, G = new THREE.CircleGeometry(1, seg, 0); const g = new THREE.BufferGeometry(), p = [0, h, 0], ix = [];
  for (let a = 1; a <= ring; a++) for (let s = 0; s < seg; s++) { const q = a / ring, rad = r * q * rr(.9, 1.1), an = s / seg * 6.283; p.push(Math.cos(an) * rad, a === ring ? -.05 : h * (1 - q) ** 1.1 * rr(.7, 1.25), Math.sin(an) * rad); }
  for (let s = 0; s < seg; s++) { ix.push(0, 1 + (s + 1) % seg, 1 + s); for (let a = 0; a < ring - 1; a++) { const i = 1 + a * seg + s, j = 1 + a * seg + (s + 1) % seg; ix.push(i, j, i + seg, j, j + seg, i + seg); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); geo('gravel', g, TR(x, FL + .02, z), 0xb0a698, .45);
  for (let i = 0; i < r * 26; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 1.15, s = rr(.1, .42) * (R() < .15 ? 1.8 : 1); geo(R() < .3 ? 'bricks' : mat, new THREE.BoxGeometry(s, s * rr(.3, .7), s * rr(.5, 1.3)), TR(x + Math.cos(a) * q * r, FL + Math.max(0, h * (1 - q)) + rr(0, .1), z + Math.sin(a) * q * r, R() * 3, R() * 3, R() * 3), tint, .5, y => .7 + Math.min(.3, (y - FL) * .4)); }
  for (let i = 0; i < r * 3; i++) geo('dark', new THREE.CylinderGeometry(.013, .013, rr(.8, 1.7), 4), TR(x + rr(-r, r) * .6, FL + h * .7, z + rr(-r, r) * .6, rr(-.9, .9), 0, rr(-.9, .9)), 0x6a4630, 0);
}
const bagGeo = (() => { const g = new THREE.SphereGeometry(1, 14, 9), p = g.attributes.position, e = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < p.count; i++) p.setXYZ(i, e(p.getX(i), .55) * .31, e(p.getY(i), .7) * .1, e(p.getZ(i), .6) * .17); g.computeVertexNormals(); return g; })();
// ortak savaşta arkadaşın önüne konan siper (haritadan bağımsız tek parça)
let bagM = null, capM = null;
export function siper() {
  const g = new THREE.Group(), r = 1.02, a0 = -1.35, a1 = 1.35, C = [0xffffff, 0xe8dcc6, 0xd6cdb8].map(c => new THREE.Color(c)), l = [], q = [], rn = (a, b) => a + Math.random() * (b - a);
  for (let y = 0; y < 5; y++) { const n = Math.round((a1 - a0) * r / .54); for (let i = 0; i <= n - (y % 2); i++) { const a = a0 + (a1 - a0) * (i + (y % 2) * .5) / n; l.push(TR(-Math.sin(a) * r, FL + .1 + y * .172, -Math.cos(a) * r, rn(-.05, .05), a + rn(-.08, .08), rn(-.05, .05), 1, rn(.98, 1.12), 1)); if (y === 4) q.push(TR(-Math.sin(a) * r, FL + .9, -Math.cos(a) * r, 0, a, 0, .29, .07, .17)); } }
  bagM = bagM || new THREE.MeshLambertMaterial({ map: bagTex() }); capM = capM || new THREE.MeshLambertMaterial({ color: 0xf4f8ff });
  const b = new THREE.InstancedMesh(bagGeo, bagM, l.length), s = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), capM, q.length); l.forEach((m, i) => { b.setMatrixAt(i, m); b.setColorAt(i, C[Math.random() * 3 | 0]); }); q.forEach((m, i) => s.setMatrixAt(i, m)); b.frustumCulled = s.frustumCulled = false; g.add(b, s); g.userData.snow = s; return g; }
function bagWall(cx, cz, r, a0, a1, rows) { for (let y = 0; y < rows; y++) { const n = Math.round((a1 - a0) * r / .56); for (let i = 0; i <= n - (y % 2); i++) { const a = a0 + (a1 - a0) * (i + (y % 2) * .5) / n; if (y === rows - 1 && R() < .22) continue; geo('bag', bagGeo, TR(cx - Math.sin(a) * r + rr(-.02, .02), FL + .1 + y * .172, cz - Math.cos(a) * r + rr(-.02, .02), rr(-.06, .06), a + rr(-.1, .1), rr(-.06, .06), 1, rr(.95, 1.12), 1), [0xffffff, 0xe8dcc6, 0xd6cdb8][R() * 3 | 0], 0, yy => .55 + Math.min(.45, (yy - FL) * .6)); } } }

// ---------- Ortak parçalar (liman, üs) ----------
const Y0 = V(0, 1, 0);
// iki nokta arasında kare profil
function bar(m, a, b, w, tint = 0xffffff, h = w, us = .5) { const p = V(...a), q = V(...b), d = q.clone().sub(p), L = d.length(); const mt = new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(Y0, d.normalize()), V(1, 1, 1)); geo(m, new THREE.BoxGeometry(w, L, h), mt, tint, us); }
const contTex = () => canvas(512, 512, x => { x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) { const a = i * 64, g = x.createLinearGradient(a, 0, a + 64, 0); g.addColorStop(0, '#d8d8d8'); g.addColorStop(.34, '#d8d8d8'); g.addColorStop(.46, '#6f6f6f'); g.addColorStop(.52, '#a2a2a2'); g.addColorStop(.86, '#a8a8a8'); g.addColorStop(.94, '#f6f6f6'); g.addColorStop(1, '#d8d8d8'); x.fillStyle = g; x.fillRect(a, 0, 64, 512); }
  for (let i = 0; i < 22; i++) { const px = R() * 512, L = 60 + R() * 260, y = R() * 512, g = x.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, `rgba(96,48,22,${.12 + R() * .22})`); g.addColorStop(1, 'rgba(96,48,22,0)'); x.fillStyle = g; for (let q = 0; q < 4; q++) x.fillRect(px + q, y, 9 - q * 2, L); } for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(${R() < .5 ? '80,42,22' : '40,38,36'},${R() * .2})`; x.beginPath(); x.arc(R() * 512, R() * 512, R() * 7, 0, 7); x.fill(); } });
const hescoTex = () => canvas(256, 256, x => { x.fillStyle = '#b39c74'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() < .5 ? '78,62,40' : '225,205,165'},${R() * .16})`; x.beginPath(); x.arc(R() * 256, R() * 256, 10 + R() * 34, 0, 7); x.fill(); } x.strokeStyle = 'rgba(58,54,48,.8)'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } });
const SG2 = [['KARTAL', '#fff'], ['MAVİ DENİZ', '#fff'], ['DOĞU HATTI', '#fff'], ['SİPER LOJİSTİK', '#fff'], ['GİRİŞ YASAK', '#fff', '#a81d16'], ['HANGAR 1', '#e8dfc4', '#3c4434'], ['DİKKAT MAYIN', '#141414', '#e0b020'], ['RIHTIM 7', '#141414', '#e0b020']];
const sign2Tex = () => canvas(1024, 512, x => SG2.forEach(([t, fg, bg], i) => { x.save(); x.translate((i % 2) * 512, (i >> 1) * 128); x.beginPath(); x.rect(0, 0, 512, 128); x.clip(); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 512, 128); } x.fillStyle = fg; x.globalAlpha = .9; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${t.length > 11 ? 58 : 74}px "Baloo 2",sans-serif`; x.fillText(t, 256, 70); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < (bg ? 30 : 90); j++) { x.fillStyle = `rgba(0,0,0,${R() * .8})`; x.beginPath(); x.arc(R() * 512, R() * 128, R() * 7, 0, 7); x.fill(); } x.restore(); }));
const S2 = i => { const a = (i % 2) / 2, b = 1 - (i >> 1) / 4; return [a, b - .25, a + .5, b]; };
// duvara dik yön s=±1 olan x düzleminde / z düzleminde levha
const plateX = (m, x, s, z0, z1, y0, y1, uv, c = 1, t) => quad(m, s > 0 ? [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], uv, c, t);
const plateZ = (m, z, x0, x1, y0, y1, uv, c = 1, t) => quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv, c, t);
const CC = [0xa8402c, 0x2f5f8e, 0x3f6f4c, 0xc77a2a, 0x8d9196, 0x7a2f2f, 0x2c7a80, 0xc9c2b0];
const CH = 2.6, CW = 2.44;
// konteyner: x0,z0 küçük köşe; ax: 'z' ya da 'x' uzun eksen
function cont(x0, y, z0, len, ax, tint, o = {}) {
  const x1 = x0 + (ax === 'x' ? len : CW), z1 = z0 + (ax === 'z' ? len : CW), y1 = y + CH, e = .05, dk = new THREE.Color(tint).multiplyScalar(.72).getHex();
  if (!o.open) box('cont', [x0 + e, y + .1, z0 + e], [x1 - e, y1 - e, z1 - e], o.low ? .62 : .85, 1, tint, .446);
  else { // ağzı +x ya da -x yönüne açık
    box('cont', [x0 + e, y + .1, z0 + e], [x1 - e, y1 - e, z0 + e + .06], .6, 1, tint, .446); box('cont', [x0 + e, y + .1, z1 - e - .06], [x1 - e, y1 - e, z1 - e], .6, 1, tint, .446); box('cont', [x0 + e, y1 - .12, z0 + e], [x1 - e, y1 - e, z1 - e], .5, 1, tint, .446); box('wood', [x0, y + .02, z0], [x1, y + .12, z1], .3, .3, 0x6a5a48, .5);
    const bx = o.open > 0 ? x0 + .1 : x1 - .1; box('dark', [bx - .05, y + .1, z0 + .1], [bx + .05, y1 - .1, z1 - .1], .4, .4, 0x0a0908); for (const [z, s] of [[z0, -1], [z1, 1]]) { const px = o.open > 0 ? x1 : x0; geo('cont', new THREE.BoxGeometry(.06, CH - .2, 1.18), TR(px + o.open * .55, y + CH / 2, z + s * .28, 0, o.open * s * 1.12, 0), tint, .446); }
  }
  for (const x of [x0, x1 - .14]) for (const z of [z0, z1 - .14]) box('steel', [x, y, z], [x + .14, y1, z + .14], .7, 1, dk, .4);
  for (const yy of [y, y1 - .12]) { box('steel', [x0, yy, z0], [x1, yy + .12, z0 + .09], .7, .9, dk, .4); box('steel', [x0, yy, z1 - .09], [x1, yy + .12, z1], .7, .9, dk, .4); box('steel', [x0, yy, z0], [x0 + .09, yy + .12, z1], .7, .9, dk, .4); box('steel', [x1 - .09, yy, z0], [x1, yy + .12, z1], .7, .9, dk, .4); }
  if (!o.open) { // kapı çubukları iki uçta
    for (const end of [0, 1]) for (let k = 0; k < 4; k++) { const t = [.3, .85, 1.55, 2.1][k]; if (ax === 'z') { const z = end ? z1 : z0; box('steel', [x0 + t, y + .15, z - .03], [x0 + t + .05, y1 - .15, z + .03], .9, 1, 0xb8b4aa, .4); } else { const x = end ? x1 : x0; box('steel', [x - .03, y + .15, z0 + t], [x + .03, y1 - .15, z0 + t + .05], .9, 1, 0xb8b4aa, .4); } }
    if (o.logo != null && ax === 'z') { const s = x0 > 0 ? -1 : 1, x = s > 0 ? x1 + .005 : x0 - .005, m = (z0 + z1) / 2; plateX('sign2', x, s, m + 1.9 * 1, m - 1.9, y + 1, y + 1.95, S2(o.logo)); }
    if (R() < .5 && ax === 'z') { const s = x0 > 0 ? -1 : 1, x = s > 0 ? x1 + .003 : x0 - .003, z = rr(z0 + .3, z1 - 2.5); plateX('decal', x, s, z + 2.2, z, y + .2, y1 - .1, DUV(R() < .5 ? 3 : 7)); }
  }
}
function barrel(x, z, tint, y = 0, lie = 0) { const g = new THREE.CylinderGeometry(.29, .29, .88, 16); geo('steel', g, TR(x, FL + y + (lie ? .29 : .44), z, lie ? 1.57 : 0, 0, lie), tint, .5, yy => .7 + Math.min(.3, (yy - FL) * .4)); if (!lie) for (const h of [.02, .3, .59, .86]) geo('steel', new THREE.CylinderGeometry(.305, .305, .035, 16), TR(x, FL + y + h, z), new THREE.Color(tint).multiplyScalar(.75).getHex(), .5); }
function crate(x, z, s, a = 0, y = 0) { geo('wood', new THREE.BoxGeometry(s, s * .8, s), TR(x, FL + y + s * .4, z, 0, a), 0xcdb890, .6, yy => .65 + Math.min(.35, (yy - FL) * .4)); for (const k of [-1, 1]) for (const q of [-1, 1]) geo('wood', new THREE.BoxGeometry(.07, s * .82, .07), TR(x + Math.cos(a) * k * s * .49 + Math.sin(a) * q * s * .49, FL + y + s * .4, z - Math.sin(a) * k * s * .49 + Math.cos(a) * q * s * .49, 0, a), 0x9a8666, .6); }
function mast(x, z, h, dir) { bar('steel', [x, FL, z], [x, FL + h, z], .2, 0x9a9c9c); bar('steel', [x - 1.1, FL + h, z], [x + 1.1, FL + h, z], .12, 0x9a9c9c); for (let k = -2; k <= 2; k++) geo('dark', new THREE.BoxGeometry(.32, .3, .16), TR(x + k * .5, FL + h + .2, z + dir * .1, dir * .5), 0x55585a, 0); }
const pad = (m, x0, x1, z0, z1, y, tint, us, c = 1) => quad(m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [x0 * us, -z0 * us, x1 * us, -z1 * us], c, tint);
const flat = (x, z, w, h, c, a = 0) => { const co = Math.cos(a), si = Math.sin(a), p = (u, v) => [x + u * co + v * si, FL + .03, z - u * si + v * co]; quad('decal', [p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2)], DUV(c)); };
const line = (x0, x1, z0, z1, t, y = .022) => quad('dark', [[x0, FL + y, z0], [x1, FL + y, z0], [x1, FL + y, z1], [x0, FL + y, z1]], undefined, 1, t);

// ---------- 2. bölge: liman ----------
function sceneLiman() {
  pad('concrete', -40, 40, 16, -48, FL, 0xb9b4a8, .16, .95);
  for (let i = -4; i <= 5; i++) line(-40, 40, i * 5 - 24, i * 5 - 24.05, 0x4c4a45); for (const x of [-15, -5, 5, 15]) line(x, x + .05, 16, -48, 0x4c4a45);
  for (const x of [-6.6, 6.6]) for (let z = 8; z > -46; z -= 2.2) line(x - .07, x + .07, z, z - 1.5, 0xc79a22, .026);
  for (const z of [-37, -44]) for (const d of [0, .3]) line(-40, 40, z - d, z - d - .1, 0x2c2a28, .03);
  for (let i = 0; i < 44; i++) flat(rr(-6.5, 6.5), rr(-44, 6), rr(1.4, 5), rr(1.4, 5), [1, 2, 2, 2, 5][R() * 5 | 0], R() * 6);
  // rıhtım kenarı, babalar
  box('concrete', [-90, FL - 5, -48], [90, FL + .22, -47.3], .5, .95, 0xc4beb0, .3); for (let x = -36; x <= 36; x += 6) { geo('steel', new THREE.CylinderGeometry(.24, .3, .6, 12), TR(x, FL + .45, -47.6), 0x3a3632, .5); geo('steel', new THREE.CylinderGeometry(.36, .3, .18, 12), TR(x, FL + .8, -47.6), 0x3a3632, .5); }
  // konteyner sıraları: s yön, z uzak uç, uzunluk, kat
  const row = (s, zf, len, hs) => { const x0 = s > 0 ? HW : -HW - CW; hs.forEach((h, k) => { const L = len / hs.length, z0 = zf + k * L; for (let f = 0; f < h; f++) cont(x0, FL + f * CH, z0 + .03, L - .06, 'z', CC[R() * 8 | 0], { low: f === 0, logo: R() < .6 ? R() * 4 | 0 : null }); for (let f = 0; f < 3; f++) cont(x0 + s * (CW + .12), FL + f * CH, z0 + .03, L - .06, 'z', CC[R() * 8 | 0]); solid(x0, x0 + CW, FL + h * CH, z0, z0 + L); solid(x0 + s * CW, x0 + s * CW + CW, FL + 3 * CH, z0, z0 + L); }); };
  row(-1, -3.6, 12.2, [2, 3]); row(-1, -21.4, 12.2, [2, 2]); row(-1, -37, 12.2, [3, 2]);
  row(1, -11.8, 6.1, [2]); row(1, -5.2, 12.2, [2, 3]); row(1, -28.2, 12.2, [3, 2]);
  cont(-13.4, FL, -6.3, 6.1, 'x', 0xa8402c, { open: 1 }); cont(-14, FL + CH, -6.3, 6.1, 'x', 0x3f6f4c); solid(-13.9, -7.9, FL + 5.2, -6.35, -3.8);
  cont(4.2, FL, -34.6, 6.1, 'x', 0x2f5f8e); solid(4.2, 10.3, FL + CH, -34.6, -32.2); geo('cont', new THREE.BoxGeometry(6.1, CH, CW), TR(-5.6, FL + 1.25, -29.5, 0, .5, .05), 0xc77a2a, .446, y => .65 + Math.min(.35, (y - FL) * .2)); solid(-7.8, -3.4, FL + 2.4, -31, -28);
  // arkadaki depo
  box('cont', [-26, FL, 10], [26, FL + 8, 10.4], .55, 1, 0x8f9a9c, .446); solid(-26, 26, FL + 8, 10, 14); for (const x of [-10, 0, 10]) { box('steel', [x - 2.6, FL, 9.85], [x + 2.6, FL + 4.6, 10], .6, .9, 0x3f5560, .4); for (let k = 0; k < 9; k++) box('dark', [x - 2.6, FL + .5 * k, 9.8], [x + 2.6, FL + .5 * k + .05, 9.86], 1, 1, 0x26343c); quad('sign2', [[x + 1.8, FL + 5.1, 9.95], [x - 1.8, FL + 5.1, 9.95], [x - 1.8, FL + 6, 9.95], [x + 1.8, FL + 6, 9.95]], S2(x ? 3 : 7)); } bar('steel', [-26, FL + 8.05, 10], [26, FL + 8.05, 10], .3, 0x5a6468);
  // rıhtım vinci
  const Y = 0xd09a1c, cz = [-37, -44], H = 21; for (const x of [-8.5, 8.5]) { for (const z of cz) { bar('steel', [x, FL + .9, z], [x, FL + H, z], .75, Y); box('steel', [x - 1.1, FL, z - .45], [x + 1.1, FL + .95, z + .45], .6, .9, 0x3a3c3e, .4); } bar('steel', [x, FL + 5.5, cz[0]], [x, FL + 5.5, cz[1]], .5, Y); bar('steel', [x, FL + 5.5, cz[0]], [x, FL + H, cz[1]], .28, Y); bar('steel', [x, FL + H, cz[0] + 3], [x, FL + H, -78], .8, Y, 1); bar('steel', [x * .25, FL + H + 9, -44], [x * .25, FL + H, -76], .16, 0x8a6a20); bar('steel', [x * .25, FL + H + 9, -44], [x * .25, FL + H, -36], .2, 0x8a6a20); bar('steel', [x, FL + H, -44], [x * .25, FL + H + 9, -44], .5, Y); }
  for (const [z, y] of [[cz[0], H], [cz[1], H], [cz[0], 13], [cz[1], 13], [-60, H], [-76, H]]) bar('steel', [-8.5, FL + y, z], [8.5, FL + y, z], .55, Y); bar('steel', [-8.5, FL + 13, cz[0]], [8.5, FL + H, cz[0]], .25, Y); bar('steel', [8.5, FL + 13, cz[0]], [-8.5, FL + H, cz[0]], .25, Y);
  box('steel', [-3.4, FL + H - 3, -52], [-.8, FL + H - .4, -49], .8, 1, 0xd8d4c8, .4); plateZ('glass', -48.98, -3.3, -.9, FL + H - 2.4, FL + H - 1, [0, 0, .25, 1]); for (const [a, b] of [[-2, -60], [2, -60], [-2, -62.4], [2, -62.4]]) bar('dark', [a, FL + 13.4, b], [a, FL + H, b], .05, 0x1c1c1c); cont(-3.05, FL + 10.8, -62.4, 6.1, 'x', 0xa8402c);
  // gemi
  const sh = new THREE.Shape(); sh.moveTo(-44, -2.4); sh.lineTo(40, -2.4); sh.quadraticCurveTo(45, 2, 52, 9.5); sh.lineTo(36, 8); sh.lineTo(-46, 7); sh.closePath(); geo('steel', new THREE.ExtrudeGeometry(sh, { depth: 15, bevelEnabled: false, curveSegments: 6 }), TR(-4, FL, -74), 0x34445a, .12); box('steel', [-48, FL - 2.4, -58.95], [36.6, FL + .1, -58.8], .7, .9, 0x8a2f24, .12); box('steel', [-49.6, FL + 6.3, -58.95], [42, FL + 6.6, -58.85], 1, 1, 0xd8d6cc, .2); for (let i = 0; i < 26; i++) plateZ('decal', -58.75, -46 + i * 3.2, -42.4 + i * 3.2, FL + rr(-1, 2), FL + 6.4, DUV(7));
  for (let c = 0; c < 9; c++) { const x = -26 + c * 6.3, h = 2 + (R() * 4 | 0); for (let f = 0; f < h; f++) box('cont', [x, FL + 7.2 + f * CH, -62.5], [x + 6.1, FL + 7.2 + (f + 1) * CH - .08, -60], .9, 1, CC[R() * 8 | 0], .446); }
  box('concrete', [-45, FL + 7, -72], [-31, FL + 18, -61], .9, 1, 0xeeece4, .2); for (let f = 0; f < 4; f++) for (let k = 0; k < 7; k++) box('dark', [-44.2 + k * 1.9, FL + 8.4 + f * 2.5, -60.98], [-43.1 + k * 1.9, FL + 9.3 + f * 2.5, -60.9], 1, 1, 0x1c242c); box('concrete', [-47, FL + 18, -72], [-29, FL + 20.6, -61.6], 1, 1, 0xf2f0e8, .2); box('dark', [-46.6, FL + 18.9, -61.65], [-29.4, FL + 20, -61.5], 1, 1, 0x18222c); geo('steel', new THREE.CylinderGeometry(1.5, 1.7, 5, 16), TR(-41, FL + 23, -68), 0xa8402c, .3); bar('steel', [-35, FL + 20, -66], [-35, FL + 28, -66], .3, 0xe0ded6);
  // tank, depo, ışık direkleri
  for (const [x, z, r, h] of [[27, -24, 6, 10], [31, -40, 6, 9], [-29, -16, 5, 9]]) { geo('steel', new THREE.CylinderGeometry(r, r, h, 28), TR(x, FL + h / 2, z), 0xd4d0c4, .2, y => .75 + Math.min(.25, (y - FL) * .05)); for (let k = 1; k < 4; k++) geo('steel', new THREE.CylinderGeometry(r + .05, r + .05, .14, 28), TR(x, FL + h * k / 4, z), 0x9a968c, .3); geo('steel', new THREE.ConeGeometry(r, 1.2, 28), TR(x, FL + h + .6, z), 0xbab6aa, .3); }
  box('cont', [-46, FL, -44], [-24, FL + 9, -26], .6, 1, 0x7f8f98, .446); for (const [x, z, d] of [[-7.7, -9.8, 1], [7.7, -13.4, 1], [-7.8, -25, 1], [7.8, -30.4, 1]]) mast(x, z, 9.5, d);
  // siper ve küçük eşya
  bagWall(0, 0, 1.42, -2.05, 2.05, 5); bagWall(-3.5, -23.4, 1.6, -.8, .8, 4); bagWall(4.6, -20, 1.4, -.9, .7, 4);
  for (const [x, z, c, l] of [[7.7, -8.3, 0x2f5f8e], [8.2, -8.9, 0xa8402c], [7.5, -9.1, 0x2f5f8e], [6.6, -7.2, 0xa8402c, .4], [-7.7, -13, 0xc77a2a], [-8.2, -13.5, 0x3f6f4c], [-6.6, -25.6, 0x2f5f8e, 1.2], [-7.6, .8, 0x3f6f4c], [-8.1, 1.4, 0xa8402c], [7.9, 3, 0xc77a2a]]) barrel(x, z, c, 0, l || 0);
  for (const [x, z, s, a, y] of [[7.6, -2.2, 1.1, .2, 0], [7.9, -1, .9, .5, 0], [7.5, -2.1, .8, .5, .88], [-7.8, -14.9, 1.2, .1, 0], [-6.3, -20.8, 1.1, .7, 0], [6.8, -24.6, 1.3, .3, 0]]) crate(x, z, s, a, y);
  rubble(6.8, -29, 1.4, .45, 'steel', 0xb8a898);
  return {
    ad: 'LİMAN', fires: [[7.7, FL + 1, -8.3, .4], [-5.6, FL + 2.5, -29.5, 1.5]], smokes: [[-5.6, FL + 3.2, -29.5, 1], [-41, FL + 26, -68, 1.8], [34, 8, -80, 3.6]], ash: 0xd8e2ea,
    models: { concrete_road_barrier: [[-2.6, -26.8, .1], [2.4, -27, -.1], [-4.4, 4.2, .5], [4.2, 4.6, -.4], [1.6, 5.6, .05], [-1.2, 5.8, -.1]], trashbag: [[-7.9, -12, 0], [7.9, -12.6, 1], [8.1, 4, 2]], metal_trash_can: [[7.7, -3.6, .4]], covered_car: [[-6.9, -18.2, .06, -.6]] }, boxes: [[-4.2, -.9, .8, -27.4, -26.2], [.8, 4, .8, -27.6, -26.4], [-7.9, -5.9, 1.35, -20.4, -16]],
    ZP: [{ p: [[-12.4, -5.07], [-6.8, -5.07]] }, { p: [[-14.6, -7.9], [-7.6, -7.9]] }, { p: [[15, -13.3], [7, -13.3]] }, { p: [[-.4, -27.6 + 7], [.4, -17]], far: 1, k: 'uzak' }, { p: [[14, -30.2], [6.2, -30.2], [5.2, -26], [2, -18]], far: 1 }],
    IP: [[[.4, -51], [.2, -44], [0, -36], [0, -24]], [[1.8, -51], [1.4, -44], [.4, -36], [.2, -23]], [[2.6, -51], [2.4, -44], [.8, -34], [.4, -25]], [[-13, -23.1], [-6.4, -23.1]], [[14, -13.3], [6.8, -13.3]], [[14, -30.2], [6.2, -30.2], [3, -24.6]]], BP: 0, SN: [[-9.7, 5.22, -15.4], [9.7, 5.22, -19]],
    tops: [[-10.4, 8, -21, -11], [10.4, 8, -26, -5]], center: [[-5, 5], [4, 9], [-32, -25]], floorY: () => 0, water: true, sun: [.5, .7, .5], skyRot: 1.2,
    day: { fog: [0xb7c4cc, 24, 150], sun: [0xfff0d8, 3.6], hemi: [0xcfdcec, 0x6c6c68, 2.2], sky: 0xf4faff }, night: { fog: [0x566a80, 14, 110], sun: [0xb8ccf0, 2.2], hemi: [0x9fb4d8, 0x4a4e58, 2.5], sky: 0x7f97b8 },
  };
}

function landing(M) { // çıkarma botu
  const g = new THREE.Group(), c = (h, r = .8) => new THREE.MeshLambertMaterial({ color: h, map: M.steel.map, side: 2 }), A = c(0x5c666a), K = c(0x3a4245), Rd = c(0x7a2a20), bx = (m, w, h, l, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); g.add(o); return o; };
  bx(Rd, 4.3, .7, 9.6, 0, .1, 0); bx(K, 4.1, .12, 9.6, 0, 1, 0); for (const s of [-1, 1]) { bx(A, .22, 1.9, 9.8, s * 2.2, 1.35, 0); bx(K, .34, .14, 9.8, s * 2.2, 2.34, 0); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.34, .12, 8, 16), K); t.position.set(s * 2.38, 1.1, -3.4 + i * 2.2); t.rotation.y = Math.PI / 2; g.add(t); } }
  bx(A, 4.5, 1.9, .2, 0, 1.35, -4.8); bx(A, 2.2, 1.9, 1.8, -.7, 2.5, -3.6); bx(c(0x1a2226), 2.24, .5, 1.5, -.7, 2.9, -3.5); bx(K, 2.5, .14, 2.1, -.7, 3.5, -3.6); bx(K, .08, 1.8, .08, -1.5, 4.4, -4); const f = bx(new THREE.MeshLambertMaterial({ color: 0xa81d16, side: 2 }), .02, .5, .9, -1.5, 5, -4.5); f.rotation.x = .1;
  const r = new THREE.Group(); r.position.set(0, 1.05, 4.85); const p = new THREE.Mesh(new THREE.BoxGeometry(4.1, .14, 2.5), A); p.position.z = 1.25; r.add(p); for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(4, .06, .08), K); q.position.set(0, .1, .3 + i * .48); r.add(q); } g.add(r); g.userData.ramp = r; return g; }

// ---------- 3. bölge: askeri üs ----------
function tank(x, z, ry, C = 0x7a7350) {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, FL, z), g = (G, a, t = C, u = .4) => geo('steel', G, m.clone().multiply(a), t, u, y => .6 + Math.min(.4, (y - FL) * .35));
  const hull = new THREE.Shape(); hull.moveTo(-3.2, .55); hull.lineTo(-3.4, 1.15); hull.lineTo(-3, 1.5); hull.lineTo(2.2, 1.5); hull.lineTo(3.6, .95); hull.lineTo(3, .5); hull.closePath(); g(new THREE.ExtrudeGeometry(hull, { depth: 2.2, bevelEnabled: false }), TR(0, 0, -1.1));
  for (const s of [-1, 1]) { const tr = new THREE.Shape(); tr.moveTo(-2.9, .05); tr.lineTo(2.5, .05); tr.lineTo(3.5, .6); tr.lineTo(3.3, .98); tr.lineTo(-3.3, .98); tr.lineTo(-3.5, .6); tr.closePath(); g(new THREE.ExtrudeGeometry(tr, { depth: .55, bevelEnabled: false }), TR(0, 0, s > 0 ? 1.12 : -1.67), 0x2b2925); for (let i = 0; i < 7; i++) g(new THREE.CylinderGeometry(.34, .34, .1, 14), TR(-2.5 + i * .82, .42, s * 1.7, 1.57), 0x5c573f); g(new THREE.BoxGeometry(6.6, .08, .8), TR(0, 1.06, s * 1.4)); g(new THREE.BoxGeometry(4.8, .36, .05), TR(-.4, .9, s * 1.78)); for (let i = 0; i < 26; i++) g(new THREE.BoxGeometry(.1, .05, .58), TR(-2.9 + i * .22, .04, s * 1.4), 0x1c1b19); }
  const tur = new THREE.Shape(); tur.moveTo(-1.9, -1); tur.lineTo(-1.9, 1); tur.lineTo(.5, 1.25); tur.lineTo(1.5, .6); tur.lineTo(1.5, -.6); tur.lineTo(.5, -1.25); tur.closePath(); g(new THREE.ExtrudeGeometry(tur, { depth: .72, bevelEnabled: true, bevelSize: .1, bevelThickness: .08, bevelSegments: 1 }), TR(0, 1.6, 0, -1.57, .35, 0)); // kule
  const yaw = .35, d = [Math.cos(yaw), 0, -Math.sin(yaw)]; g(new THREE.CylinderGeometry(.085, .1, 4.4, 12), TR(d[0] * 3.6, 2, d[2] * 3.6, 0, yaw, 1.5708)); g(new THREE.CylinderGeometry(.14, .14, .5, 12), TR(d[0] * 4.2, 2, d[2] * 4.2, 0, yaw, 1.5708)); g(new THREE.CylinderGeometry(.38, .42, .24, 14), TR(-.4, 2.45, .4)); g(new THREE.CylinderGeometry(.02, .02, 1.6, 5), TR(-1.5, 3.1, -.5), 0x222222, 0);
}
function truck(x, z, ry, C = 0x6d6b4c) {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, FL, z), g = (n, w, h, l, px, py, pz, t = C, u = .4, rx = 0) => geo(n, new THREE.BoxGeometry(w, h, l), m.clone().multiply(TR(px, py, pz, rx)), t, u, y => .62 + Math.min(.38, (y - FL) * .3));
  g('steel', 1, .22, 6.6, 0, .85, 0, 0x2a2a26); g('steel', 2.2, .62, 1.3, 0, 1.3, 2.75); g('steel', 2.25, 1.45, 1.35, 0, 1.75, 1.5); g('dark', 2.05, .62, .06, 0, 2.05, 2.19, 0x12181c, 0, -.12); for (const s of [-1, 1]) { g('dark', .04, .55, .85, s * 1.13, 2.08, 1.5, 0x12181c, 0); g('steel', .5, .12, 1.3, s * .95, 1.12, 2.7); geo('steel', new THREE.CylinderGeometry(.13, .13, .08, 12), m.clone().multiply(TR(s * .75, 1.3, 3.42, 1.57)), 0xd8d4c0, 0); }
  g('steel', 2.1, .24, .14, 0, .8, 3.5, 0x3a3a32); for (let i = 0; i < 6; i++) g('dark', .06, .42, .05, -.45 + i * .18, 1.28, 3.42, 0x1a1a16, 0);
  g('wood', 2.35, .1, 4.1, 0, 1.12, -1.35, 0x8a7a58); for (const s of [-1, 1]) g('steel', .06, .6, 4.1, s * 1.16, 1.45, -1.35); g('steel', 2.35, .6, .06, 0, 1.45, -3.4);
  const cv = new THREE.CylinderGeometry(1.2, 1.2, 4.1, 18, 1, true, 0, Math.PI); geo('cloth', cv, m.clone().multiply(TR(0, 1.72, -1.35)).multiply(new THREE.Matrix4().makeRotationZ(1.5708)).multiply(new THREE.Matrix4().makeRotationX(1.5708)), 0x6c6a48, .4); geo('cloth', new THREE.CircleGeometry(1.2, 18, 0, Math.PI), m.clone().multiply(TR(0, 1.72, .7)), 0x5c5a3e, .4);
  for (const pz of [2.6, -1.2, -2.5]) for (const s of [-1, 1]) { geo('dark', new THREE.CylinderGeometry(.52, .52, .34, 20), m.clone().multiply(TR(s * .98, .52, pz, 0, 0, 1.5708)), 0x1d1c1a, 0); geo('steel', new THREE.CylinderGeometry(.25, .25, .36, 12), m.clone().multiply(TR(s * .98, .52, pz, 0, 0, 1.5708)), 0x6d6b4c, .4); }
}
// yarım silindir baraka; ağzı s*x yönünde, ön yüz x düzleminde
function hut(x, z, r, len, s, tint, open) {
  const n = 18, G = new THREE.CylinderGeometry(r, r, len, n, 1, true, 0, Math.PI); geo('cont', G, TR(x - s * len / 2, FL, z, 0, 0, 1.5708).multiply(TR(0, 0, 0, 0, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(0)), tint, .446);
  const w = .75, h = 2.3, X = x - s * .1; // ön duvar kapı boşluklu
  const seg = 14; for (let i = 0; i < seg; i++) { const a = -r + 2 * r * i / seg, b = a + 2 * r / seg, m = (a + b) / 2, top = Math.sqrt(Math.max(0, r * r - m * m)); const lo = Math.abs(m) < w ? h : 0; if (top > lo) box('cont', [X - .04, FL + lo, z + a], [X + .04, FL + top, z + b], lo ? .9 : .6, 1, new THREE.Color(tint).multiplyScalar(.9).getHex(), .446); }
  box('steel', [X - .1, FL, z - w - .12], [X + .1, FL + h + .1, z - w], .7, 1, 0x4a4c40, .4); box('steel', [X - .1, FL, z + w], [X + .1, FL + h + .1, z + w + .12], .7, 1, 0x4a4c40, .4); box('steel', [X - .1, FL + h, z - w], [X + .1, FL + h + .12, z + w], 1, 1, 0x4a4c40, .4); box('dark', [x - s * 3, FL, z - 1.6], [x - s * 3.1, FL + 2.8, z + 1.6], .3, .3, 0x060605); for (const q of [-1.6, 1.6]) box('dark', [x - s * .2, FL, z + q], [x - s * 3, FL + 2.8, z + q + .05], .4, .4, 0x15130f);
  plateX('glass', X + s * .06, s, z + 2.5, z + 1.4, FL + 1.1, FL + 2, [.75, 0, 1, 1]); plateX('glass', X + s * .06, s, z - 1.4, z - 2.5, FL + 1.1, FL + 2, [0, 0, .25, 1]); plateX('decal', X + s * .07, s, z + 1.3, z - 1.3, FL + 1.8, FL + r, DUV(0));
}
const _tw = (() => { const s = new THREE.Shape(); s.moveTo(-.6, 0); s.lineTo(.6, 0); s.lineTo(.6, .22); s.lineTo(.16, .75); s.lineTo(.1, 3.6); s.lineTo(-.1, 3.6); s.lineTo(-.16, .75); s.lineTo(-.6, .22); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.44, bevelEnabled: false }); })();
function twall(x, z0, z1) { for (let z = z0; z > z1 + .1; z -= 1.5) { const lean = R() < .1 ? rr(-.07, .07) : rr(-.012, .012); geo('concrete', _tw, TR(x, FL, z - 1.46, 0, rr(-.015, .015), lean), [0xd8cfbc, 0xcbc2ae, 0xe0d8c6][R() * 3 | 0], .3, y => .66 + Math.min(.34, (y - FL) * .16)); const s = x > 0 ? -1 : 1; if (R() < .3) plateX('decal', x + s * .17, s, z - .1, z - 1.4, FL + .9, FL + rr(2.4, 3.3), DUV(R() < .5 ? 3 : 7)); geo('dark', new THREE.TorusGeometry(.2, .012, 4, 12), TR(x, FL + 3.75, z - .7, 0, rr(.8, 1.5), 0), 0x5a5a58, 0); geo('dark', new THREE.TorusGeometry(.2, .012, 4, 12), TR(x, FL + 3.75, z - .3, 0, rr(.2, .8), 0), 0x5a5a58, 0); } solid(x - .25, x + .25, FL + 3.6, z0, z1); }
function hesco(x0, z0, nx, nz, h) { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (let y = 0; y < h; y++) { const j = rr(-.03, .03); box('hesco', [x0 + i * 1.22 + .02 + j, FL + y * 1.3, z0 - k * 1.22 - .02], [x0 + (i + 1) * 1.22 - .02 + j, FL + (y + 1) * 1.3 - .03, z0 - (k + 1) * 1.22 + .02], y ? .85 : .6, 1, [0xffffff, 0xf0e6d2, 0xe4d8c0][R() * 3 | 0], .9); if (y === h - 1) geo('dirt', new THREE.SphereGeometry(.62, 8, 5, 0, 6.3, 0, 1.2), TR(x0 + (i + .5) * 1.22, FL + h * 1.3 - .16, z0 - (k + .5) * 1.22, 0, R() * 6, 0, 1, .42, 1), 0xd8c4a0, .5); } solid(x0, x0 + nx * 1.22, FL + h * 1.3, z0, z0 - nz * 1.22); }
function tower(x, z) { const h = 6.2; for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) bar('wood', [x + a * 1.25, FL, z + b * 1.25], [x + a, FL + h + 2.5, z + b], .2, 0x8a7658); for (let k = 0; k < 3; k++) { const y0 = FL + .3 + k * 2, y1 = y0 + 1.9; for (const b of [-1.3, 1.3]) { bar('wood', [x - 1.35, y0, z + b], [x + 1.35, y1, z + b], .09, 0x77664a); bar('wood', [x + 1.35, y0, z + b], [x - 1.35, y1, z + b], .09, 0x77664a); bar('wood', [x + b, y0, z - 1.35], [x + b, y1, z + 1.35], .09, 0x77664a); } }
  box('wood', [x - 1.7, FL + h, z - 1.7], [x + 1.7, FL + h + .14, z + 1.7], .6, 1, 0x9a8664, .5); for (const [a, b, c, d] of [[-1.6, -1.6, 1.6, -1.5], [-1.6, 1.5, 1.6, 1.6], [-1.6, -1.6, -1.5, 1.6], [1.5, -1.6, 1.6, 1.6]]) box('wood', [x + a, FL + h + .14, z + b], [x + c, FL + h + 1.1, z + d], .75, 1, 0x8d7a58, .5); geo('cont', new THREE.ConeGeometry(2.7, 1.1, 4, 1), TR(x, FL + h + 3, z, 0, .785, 0), 0x6d6b4c, .446); }
function sceneUs() {
  pad('dirt', -70, 70, 20, -100, FL - .02, 0xd9c29c, .13); for (let k = 0; k < 13; k++) { const z = 9 - k * 5; pad('concrete', -5, 5, z, z - 4.94, FL + .015, [0xd6cbb6, 0xc8bda8, 0xe0d6c2][R() * 3 | 0], .2); } for (let z = 6; z > -52; z -= 4.6) line(-.09, .09, z, z - 2.2, 0xc79a22, .03);
  for (let i = 0; i < 40; i++) flat(rr(-6, 6), rr(-50, 6), rr(1.5, 5), rr(1.5, 5), [1, 2, 5, 5, 5][R() * 5 | 0], R() * 6);
  // dağlar
  { const n = 72, p = [], ix = [], rows = 7; for (let r = 0; r < rows; r++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, d = 84 + r * 8, q = Math.sin(r / (rows - 1) * 3.14 * .62), h = q * (12 + 9 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7 + 2) + 4 * Math.sin(a * 17) + 2.4 * Math.sin(a * 31 + r)); p.push(Math.cos(a) * d, FL - .6 + Math.max(0, h) * (r ? 1 : 0), Math.sin(a) * d - 10); } for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); geo('far2', g, TR(0, 0, 0), 0xb89a70, .03, y => .75 + Math.min(.3, (y - FL) * .012)); }
  // yanlar: beton duvar, baraka, sandık duvarı
  twall(-9, 8, -7); hut(-9.6, -15.4, 3.5, 9, 1, 0x7f8266); solid(-9.5, -18, FL + 3.1, -11.9, -18.9); twall(-9, -19.6, -33.1);
  twall(9, 8, -2.5); hut(9.6, -6.7, 3.4, 9, -1, 0x8a866a); solid(9.5, 18, FL + 3, -3.3, -10.1); hesco(8.8, -13.6, 2, 13, 2); twall(9, -33, -42);
  hut(-24, -8, 4, 12, 1, 0x7f8266); hut(26, -20, 4, 12, -1, 0x8a866a); hut(-26, -34, 4, 12, 1, 0x8a866a);
  tower(12.8, -20); tower(-12.6, -28); tower(-12.4, 3);
  // arka: sandık duvarı ve kapı
  hesco(-12.2, 11.6, 8, 2, 2); hesco(2.4, 11.6, 8, 2, 2); box('steel', [-2.4, FL, 10.4], [2.4, FL + 2.5, 10.5], .7, 1, 0x5c5f48, .4); solid(-2.4, 2.4, FL + 2.5, 10.3, 10.6); quad('sign2', [[1.5, FL + 1.1, 10.38], [-1.5, FL + 1.1, 10.38], [-1.5, FL + 1.85, 10.38], [1.5, FL + 1.85, 10.38]], S2(4));
  // hangar
  { const hz = -50, r = 13; geo('cont', new THREE.CylinderGeometry(r, r, 24, 30, 1, true, 0, Math.PI), new THREE.Matrix4().makeRotationY(1.5708).setPosition(0, FL, hz - 12).multiply(new THREE.Matrix4().makeRotationZ(1.5708)), 0x8b917c, .3); const sg = 30; for (let i = 0; i < sg; i++) { const a = -r + 2 * r * i / sg, b = a + 2 * r / sg, m = (a + b) / 2, top = Math.sqrt(Math.max(0, r * r - m * m)), lo = Math.abs(m) < 7.4 ? 6.4 : 0; if (top > lo) box('cont', [a, FL + lo, hz], [b, FL + top, hz + .2], .8, 1, 0x7d836e, .3); } box('steel', [-7.7, FL, hz], [-7.3, FL + 6.6, hz + .4], .8, 1, 0x4a4e40, .4); box('steel', [7.3, FL, hz], [7.7, FL + 6.6, hz + .4], .8, 1, 0x4a4e40, .4); box('steel', [-7.7, FL + 6.4, hz], [7.7, FL + 6.8, hz + .4], 1, 1, 0x4a4e40, .4); plateZ('sign2', hz + .42, -3.2, 3.2, FL + 7.4, FL + 9, S2(5)); plateZ('dark', hz - 20, -12, 12, FL, FL + 11, undefined, 1, 0x15140f); box('cont', [4.4, FL, hz + .5], [7.4, FL + 6.4, hz + .7], .7, 1, 0x6e745f, .446); plateZ('decal', hz + .44, -8, 2, FL + 5, FL + 12.4, DUV(0)); solid(-13, -7.4, FL + 10, hz, hz - 22); solid(7.4, 13, FL + 10, hz, hz - 22);
    // hangarda uçak
    const P = 0x8d9296, zz = hz - 7; geo('steel', new THREE.CylinderGeometry(.95, .8, 10, 16), TR(0, FL + 2.2, zz - 3, 1.5708), P, .3); geo('steel', new THREE.ConeGeometry(.95, 3.6, 16), TR(0, FL + 2.2, zz + 3.8, 1.5708), 0x6e7377, .3); geo('glass', new THREE.SphereGeometry(.62, 12, 8), TR(0, FL + 2.95, zz + 1, 0, 0, 0, 1, .8, 2.2), 0x8090a0, 0); for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0, 0); w.lineTo(s * 5.4, -3.6); w.lineTo(s * 5.4, -4.8); w.lineTo(0, -5); w.closePath(); geo('cloth', new THREE.ExtrudeGeometry(w, { depth: .16, bevelEnabled: false }), TR(0, FL + 2.1, zz, -1.5708), P, 0); bar('steel', [s * .5, FL + 2.6, zz - 7], [s * 1.3, FL + 5, zz - 8], .16, P, 1.7); bar('dark', [s * 1.6, FL, zz - 3], [s * 1.2, FL + 1.8, zz - 3], .16, 0x2a2a2a); } bar('dark', [0, FL, zz + 2], [0, FL + 1.6, zz + 2], .16, 0x2a2a2a); }
  tank(-4.6, -31, -1.1); solid(-7.2, -2, FL + 2.2, -33.8, -28.4); truck(6.4, -24.2, .25); solid(4.9, 8, FL + 2.7, -28, -20.4); truck(-6.8, -21.6, 2.95); solid(-8.2, -5.4, FL + 2.7, -25.2, -18.2);
  // kamuflaj ağı, anten, sandıklar
  { const g = new THREE.PlaneGeometry(6, 5, 12, 10); g.rotateX(-1.5708); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 3, z = p.getZ(i) / 2.5; p.setY(i, 2.9 - (1 - x * x) * (1 - z * z) * .7 + rr(-.05, .05)); } g.computeVertexNormals(); geo('camo', g, TR(6.2, FL, 1.6, 0, 0, -.06), 0xffffff, .28); for (const [a, b] of [[3.4, -.8], [3.4, 4], [8.6, -.8], [8.6, 4]]) bar('steel', [a, FL, b], [a, FL + 2.9, b], .07, 0x5a5a48); }
  for (const [x, z, s, a, y] of [[7.4, .6, 1.1, .1, 0], [7.5, 1.9, 1, .4, 0], [7.4, .7, .8, .5, .88], [-7.7, -9, 1.1, .2, 0], [-7.6, -10.3, .9, .5, 0], [7.5, -12.2, 1, .3, 0], [-7.8, 1.4, 1.2, 0, 0]]) crate(x, z, s, a, y); for (const [x, z, c, l] of [[-7.6, .1, 0x6d6b4c], [-8.1, -.5, 0x6d6b4c], [7.7, -11.2, 0x8a3a2a], [8, -31, 0x6d6b4c], [-7.4, -17, 0x8a3a2a, .5]]) barrel(x, z, c, 0, l || 0);
  bagWall(0, 0, 1.42, -2.05, 2.05, 5); bagWall(3.4, -17.6, 1.5, -.8, .8, 4); bagWall(-3.2, -24.4, 1.5, -.9, .7, 4); rubble(6.2, -38, 2, .7); rubble(-6.6, -40, 2.4, .8);
  bar('steel', [16, FL, -44], [16, FL + 22, -44], .3, 0xb03a2a); for (let k = 0; k < 6; k++) bar('steel', [16, FL + 20 - k * 3, -44], [16 + (k % 2 ? 2 : -2), FL, -44 + (k % 3 - 1) * 5], .03, 0x3a3a3a); bar('steel', [-17, FL, -40], [-17, FL + 9, -40], .8, 0x9a968a);
  return {
    ad: 'ASKERİ ÜS', fires: [[7.7, FL + 1, -11.2, .4], [-4.6, FL + 2.5, -31, 1.4]], smokes: [[-4.6, FL + 3, -31, 1.1], [30, 6, -76, 3.6], [-44, 6, -66, 3.4]], ash: 0xe8cf9c,
    models: { concrete_road_barrier: [[-2, -36.8, .05], [2.6, -37.4, -.1], [-4.4, 4.2, .5], [4.6, 5.8, -.4], [1.6, 5.8, .05], [-1.2, 5.8, -.1]], metal_trash_can: [[-7.6, -6.2, .4]], street_lamp_01: [] }, boxes: [],
    ZP: [{ p: [[12.4, -6.7], [8.2, -6.7]] }, { p: [[-14.6, -9.4], [-7, -9.4 + .6]] }, { p: [[-12.4, -15.4], [-8.2, -15.4]] }, { p: [[14.6, -11.9], [6.4, -12]] }, { p: [[0, -27], [.3, -18]], far: 1, k: 'uzak' }, { p: [[0, -53], [.4, -36], [.4, -18]], far: 1, run: 1 }],
    IP: [[[0, -53], [.4, -36], [.4, -20]], [[2.4, -53], [1.4, -36], [.8, -22]], [[-12.4, -15.4], [-8.2, -15.4], [-5, -15]], [[14.6, -11.9], [6.4, -12]], [[-2.4, -53], [-.4, -36], [0, -21]]], SN: [[12.8, 6.34, -19], [-12.6, 6.34, -27]],
    tops: [[-10.2, 5.6, -30, -12], [10.4, 5.6, -30, -7]], center: [[-5, 5], [3, 9], [-32, -24]], floorY: () => 0, radar: [-17, FL + 9.4, -40], sun: [-.55, .62, .4], skyRot: 4.1,
    day: { fog: [0xd8c4a0, 20, 150], sun: [0xffe2ae, 3.9], hemi: [0xd8dce0, 0x8a7450, 2.2], sky: 0xffeed2 }, night: { fog: [0xa88058, 12, 100], sun: [0xffb070, 3], hemi: [0xb4b0b8, 0x6a5440, 2.4], sky: 0xd09a68 },
  };
}
const camoTex = () => canvas(256, 256, x => { x.clearRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { x.fillStyle = ['#5f6440', '#7d7650', '#474c30', '#94895e'][R() * 4 | 0]; x.save(); x.translate(R() * 256, R() * 256); x.rotate(R() * 6); x.beginPath(); x.ellipse(0, 0, 5 + R() * 12, 3 + R() * 5, 0, 0, 7); x.fill(); x.restore(); } });
// ---------- 1. bölge: yıkık sokak ----------
function sceneSokak() {
  // zemin
  const road = new THREE.PlaneGeometry(11.6, 74, 12, 60); road.rotateX(-Math.PI / 2); const rp = road.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); rp.setY(i, (1 - (x / 5.8) ** 2) * .05 + (Math.abs(x) < 5.5 ? rr(-.012, .012) : 0)); } road.computeVertexNormals();
  geo('asphalt', road, TR(0, FL - .03, -26), 0xa8a29a, .22);
  for (const s of [-1, 1]) { box('paving', [s * 5.98, FL - .3, 11], [s * HW, FL + .1, -63], .8, .92, 0xd2cabd, .4); box('concrete', [s * 5.75, FL - .3, 11], [s * 5.99, FL + .12, -63], .7, 1, 0xe8e4da, .4); box('gravel', [s * HW, FL - .3, 11], [s * 24, FL + .02, -63], .5, .55, 0xa89c8a, .4); }
  const ground = (x, z, w, h, c, a = 0) => { const co = Math.cos(a), si = Math.sin(a), p = (u, v) => [x + u * co + v * si, FL + .035, z - u * si + v * co]; quad('decal', [p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2)], DUV(c)); };
  for (let z = 6; z > -58; z -= 4.2) if (Math.abs(z + 8) > 3) ground(0, z, .3, 1.9, 4);
  for (let k = -5; k <= 5; k++) ground(k * 1.02, -8.2, .62, 3, 4);
  for (let i = 0; i < 34; i++) ground(rr(-4.6, 4.6), rr(-50, 6), rr(1.4, 4), rr(1.4, 4), [1, 2, 2, 5, 5][R() * 5 | 0], R() * 6);
  // binalar (kapı: zombi çıkışı)
  const LFT = z => ({ O: [-HW, 0, z], U: [0, 0, -1], N: [1, 0, 0] }), RGT = z => ({ O: [HW, 0, z], U: [0, 0, -1], N: [-1, 0, 0] });
  facade({ ...LFT(9), L: 18, floors: 3, mat: 'plaster', tint: 0xe2cfae, door: 4, shut: 3 }); solid(-HW, -18, FL + 9.6, 9, -9);
  facade({ ...LFT(-12), L: 16, floors: 3, mat: 'bricks', tint: 0xd8c4b8, ruin: .72 }); solid(-HW, -18, FL + 6.4, -12, -28);
  facade({ ...LFT(-31), L: 19, floors: 4, mat: 'stucco', tint: 0xc9b9a2 }); solid(-HW, -18, FL + 12.8, -31, -50);
  facade({ ...RGT(9), L: 23, floors: 3, mat: 'bricks', tint: 0xe6d2c4, door: 5, ruin: .3 }); solid(HW, 18, FL + 6.4, 9, -14);
  facade({ ...RGT(-17.2), L: 18, floors: 3, mat: 'stucco', tint: 0xbfc4b8, ruin: .8 }); solid(HW, 18, FL + 6.4, -17.2, -35.2);
  facade({ ...RGT(-38), L: 14, floors: 4, mat: 'plaster', tint: 0xcbb39a }); solid(HW, 18, FL + 12.8, -38, -52);
  facade({ O: [HW, 0, 9], U: [-1, 0, 0], N: [0, 0, -1], L: 18, floors: 3, mat: 'stucco', tint: 0xd2c6b2, depth: 5, sides: [0, 0] }); solid(-HW, HW, FL + 9.6, 9, 14);
  facade({ O: [-13, 0, -58], U: [1, 0, 0], N: [0, 0, 1], L: 26, floors: 4, mat: 'bricks', tint: 0xb8a89c, ruin: .6, depth: 6 }); solid(-13, 13, FL + 9.6, -58, -64);
  for (const [s, z0, z1] of [[-1, -9, -12], [1, -14, -17.2], [-1, -28, -31], [1, -35.2, -38]]) { box('bricks', [s * 18, FL, z0], [s * 18.4, FL + 5, z1], .45, .8, 0xa89890, .42); }
  // arka plan şehir
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, d = rr(58, 92), h = rr(10, 27), w = rr(7, 13), x = Math.cos(a) * d, z = Math.sin(a) * d - 18; if (Math.abs(x) < 20 && z > -66 && z < 20) continue; box('far', [x - w / 2, FL, z - w / 2], [x + w / 2, FL + h, z + w / 2], .7, 1, 0xffffff, .11); if (R() < .5) box('far', [x - w / 2, FL + h, z - w / 2], [x + rr(-.2, .3) * w, FL + h + rr(2, 5), z + w / 2], 1, 1, 0xffffff, .11); }
  // siper: oyuncunun önünde kum torbaları
  bagWall(0, 0, 1.42, -2.05, 2.05, 5); bagWall(-6.4, -17.5, 1.5, -.9, .5, 4); bagWall(4.4, -25, 1.7, -.6, .9, 5);
  // molozlar
  rubble(-7.6, -14.8, 2, .85, 'plaster', 0xc8b8a8); rubble(8, -23, 2.3, 1.05); rubble(-8, -24.5, 2.1, .9); rubble(7.9, 4.6, 1.5, .55, 'bricks', 0xe0c8bc); rubble(3.5, -42, 2.6, .8); rubble(-3, -52, 5, 1.8); rubble(-7.8, 5.5, 1.5, .6, 'plaster');
  for (let i = 0; i < 110; i++) { const s = rr(.03, .14), x = rr(-8.4, 8.4), z = rr(-46, 7); if (Math.hypot(x, z) < 1.8) continue; geo(R() < .4 ? 'bricks' : 'concrete', new THREE.BoxGeometry(s, s * .6, s * 1.2), TR(x, FL + (Math.abs(x) > 6 ? .12 : .03), z, R() * 3, R() * 3, R() * 3), 0xd8d0c4, .5); }
  // sarkan kumaş yazı ve yazılar
  quad('decal', [[-HW - .11, FL + .3, .95], [-HW - .11, FL + .3, -.95], [-HW - .11, FL + 2.3, -.95], [-HW - .11, FL + 2.3, .95]], DUV(6));

  return {
    ad: 'YIKIK SOKAK', wires: true, ash: 0xe8dcc8,
    fires: [[5.1, FL + .95, -5.2, .42], [-10.4, FL + 6.6, -19, 1.5], [10.6, FL + 6.6, -27, 1.6]], smokes: [[-11, FL + 7.5, -19, 1], [11, FL + 7.5, -27, 1.1], [24, 9, -78, 3.4], [-34, 10, -70, 3.8]],
    models: {
      covered_car: [[-6.7, -16.8, .12, .06], [6.6, -10.4, 3.02, .06], [3.4, -31, 1.1]],
      concrete_road_barrier: [[-4.6, -20.6, .1], [-2.3, -21.1, -.12], [4.7, -20.2, .25], [-4.4, 4.2, .5], [4.2, 4.6, -.4], [1.6, 5.6, .05], [-1.2, 5.8, -.1]],
      street_lamp_01: [[-6.3, -5.9, 1.57, .1], [6.3, -19.2, -1.57, .1], [-6.3, -33, 1.57, .1], [6.3, 3, -1.57, .1]],
      trashbag: [[-8.2, -7.4, 0, .1], [-7.7, -7.9, 2, .1], [-8.3, -8.3, 4, .1], [8.3, -1.4, 1, .1], [7.8, -.9, 3, .1], [8.2, -13.2, 5, .1]], metal_trash_can: [[5.1, -5.2, .4], [-7.9, -20, 1, .1]],
    }, boxes: [[-7.7, -5.7, 1.35, -19, -14.7], [5.6, 7.6, 1.35, -12.6, -8.2], [1.4, 5.4, 1.3, -32.2, -29.8], [-6, -1.2, .8, -21.5, -20.2], [3.5, 5.9, .8, -20.7, -19.7]],
    ZP: [
      { k: 'kapıR', p: [[11, -5.05], [7.6, -5.05]] }, { k: 'sokakL', p: [[-14.5, -10.6], [-8, -10.4]] }, { k: 'sokakR', p: [[15, -15.6], [7.6, -15.6], [4.2, -13.8]] },
      { k: 'uzak', p: [[-.6, -26], [.6, -19]], far: 1 }, { k: 'uzakR', p: [[13.5, -36.6], [7, -36], [.2, -34], [.2, -19]], far: 1 }],
    IP: [[[-14.5, -10.6], [-8, -10.4], [-5, -12]], [[15, -15.6], [7.6, -15.6], [4.2, -14.6]], [[13.5, -36.6], [7, -36], [.2, -34], [.2, -23]], [[-14.5, -29.5], [-8, -29.6], [-1, -28], [0, -23]], [[1, -50], [.4, -36], [0, -23]]], BP: 2, SN: [],
    tops: [[-10, 6.9, -25, -14], [10, 6.9, -26, -8]], center: [[-4, 4], [2.5, 6.5], [-24, -19]], floorY: x => Math.abs(x) > 6 ? .12 : 0, sun: [.52, .74, .43], skyRot: 2.2,
    day: { fog: [0xc9bba6, 16, 120], sun: [0xffe6c0, 3.7], hemi: [0xc4d2e4, 0x6a5c4c, 2.2], sky: 0xffffff }, night: { fog: [0x8a7664, 14, 95], sun: [0xffa866, 2.9], hemi: [0xa4b0cc, 0x5a4c44, 2.5], sky: 0xd0a68c },
  };
}

// ---------- Kurulum ----------
export const REGIONS = [{ ad: 'YIKIK SOKAK' }, { ad: 'LİMAN' }, { ad: 'ASKERİ ÜS' }, { ad: 'KARLI KÖY' }, { ad: 'FABRİKA' }, { ad: 'ANTİK KENT' }, { ad: 'BOĞAZ KÖPRÜSÜ' }, { ad: 'ORMAN KAMPI' }];
const SC = [sceneSokak, sceneLiman, sceneUs, ...yeni({ FL, HW, V, R, rr, buf, box, quad, geo, TR, bar, barrel, crate, bagWall, rubble, pad, flat, line, solid, plateX, plateZ, S2, DUV, CC, mast }), ...yeni3({ FL, HW, V, R, rr, B, buf, box, quad, geo, TR, bar, barrel, crate, bagWall, rubble, pad, flat, line, solid, plateX, plateZ, S2, DUV, truck, tower })]; let _mats = null, chain = Promise.resolve();
const _gl = {}; // ortak modeller
export function build(o, region = 0) { return chain = chain.catch(() => {}).then(() => make(o, region)); } // sırayla kurulur
// zemin ve uzak parçalar en son çizilir (önde kalan duvarların arkası boşuna boyanmaz)
const ZEMIN = { asphalt: 5, paving: 5, dirt: 6, cim: 6, snow: 6, gravel: 5, far: 7, far2: 7 };
// büyük parçayı oyuncunun çevresinde 6 yöne böler: ekranda olmayan yön hiç çizilmez (köşeler ortak kalır)
function dilim(g) { const ix = g.index.array, n = ix.length; if (n < 3600) { g.computeBoundingSphere(); return [g]; } const p = g.attributes.position.array, S = [[], [], [], [], [], []]; for (let i = 0; i < n; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; S[((Math.atan2(p[a] + p[b] + p[c], -(p[a + 2] + p[b + 2] + p[c + 2])) + Math.PI) / 1.0472 | 0) % 6].push(ix[i], ix[i + 1], ix[i + 2]); }
  return S.map((l, i) => [l, i]).filter(([l]) => l.length).map(([l, yn]) => { const q = new THREE.BufferGeometry(); q.userData.yon = -Math.PI + (yn + .5) * 1.0472; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(l); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of l) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } const o = V(...lo), e = V(...hi); q.boundingSphere = new THREE.Sphere(o.clone().add(e).multiplyScalar(.5), o.distanceTo(e) / 2); return q; }); }
// ---------- Güneşe göre renk alan, yere yakın yerde koyulaşan sis (bütün malzemeler) ----------
export const SIS = { d: { x: 0, y: 1, z: 0 }, c: { x: 0, y: 0, z: 0 }, s: { x: 0, y: .3, z: .02 } };
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) { u.sisD = { value: SIS.d }; u.sisC = { value: SIS.c }; u.sisS = { value: SIS.s }; } }
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vSis;\n#endif', fog_vertex: '#ifdef USE_FOG\nvSis = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif',
  fog_pars_fragment: '#ifdef USE_FOG\nuniform vec3 fogColor; varying vec3 vSis; uniform vec3 sisD; uniform vec3 sisC; uniform vec3 sisS;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear; uniform float fogFar;\n#endif\n#endif',
  fog_fragment: '#ifdef USE_FOG\n{ float sL = length(vSis);\n#ifdef FOG_EXP2\nfloat sF = 1. - exp(-fogDensity * fogDensity * sL * sL);\n#else\nfloat sF = smoothstep(fogNear, fogFar, sL);\n#endif\nsF = 1. - (1. - sF) * (1. - sisS.x * (1. - exp(-sL * sisS.z)) * exp(-max(vSis.y + 1.4, 0.) * sisS.y)); float sG = max(dot(vSis / max(sL, .001), sisD), 0.); sG *= sG; gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, sisC, sG * sG * .75), sF); }\n#endif' });
const ruzgar = { value: 0 }, _gok = {};
async function mats() {
  const TL = new THREE.TextureLoader(), T = {};
  const names = ['asphalt', 'bricks', 'plaster', 'stucco', 'concrete', 'paving', 'gravel', 'steel', 'wood', 'sky', 'dirt'], nrm = ['asphalt', 'bricks', 'plaster', 'stucco', 'paving', 'dirt'];
  await Promise.all([...names.map(n => TL.loadAsync(`map/${n}.jpg`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; T[n] = t; })), ...nrm.map(n => TL.loadAsync(`map/${n}_n.jpg`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; T[n + '_n'] = t; }))]);
  T.sky.wrapT = THREE.ClampToEdgeWrapping;
  const L = (o, n) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o, ...(n ? { normalMap: T[n + '_n'], normalScale: new THREE.Vector2(1, 1) } : {}) });
  const M = {
    asphalt: L({ map: T.asphalt }, 'asphalt'), bricks: L({ map: T.bricks }, 'bricks'), plaster: L({ map: T.plaster }, 'plaster'), stucco: L({ map: T.stucco }, 'stucco'), concrete: L({ map: T.concrete }), paving: L({ map: T.paving }, 'paving'), gravel: L({ map: T.gravel }), steel: L({ map: T.steel, side: 2 }), wood: L({ map: T.wood }), bag: L({ map: bagTex() }), cloth: L({ side: 2 }),
    dark: L({}), glass: L({ map: glassTex(), transparent: true, alphaTest: .25 }), sign: L({ map: signTex() }), far: L({ map: Object.assign(farTex(), { wrapS: 1000, wrapT: 1000 }) }),
    decal: L({ map: decalTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  const wr = t => Object.assign(t, { wrapS: 1000, wrapT: 1000 });
  Object.assign(M, { cont: L({ map: wr(contTex()), side: 2 }), hesco: L({ map: wr(hescoTex()) }), dirt: L({ map: T.dirt }, 'dirt'), far2: L({ map: T.dirt }), sign2: L({ map: sign2Tex(), transparent: true, alphaTest: .1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), camo: L({ map: wr(camoTex()), side: 2, alphaTest: .5 }) });
  const X = texs(canvas); Object.assign(M, { snow: L({ map: wr(X.snow()) }), levha: L({ map: wr(X.plate()), side: 2 }), isik: new THREE.MeshBasicMaterial({ vertexColors: true }), cam: L({ side: 2, transparent: true, opacity: .42, depthWrite: false }) });
  // yeni bölgelerin malzemeleri; yaprak rüzgârda sallanır ve arkadan da aydınlık görünür
  const Y = texs3(canvas), ruz = m => { m.onBeforeCompile = s => { s.uniforms.uZ = ruzgar; s.vertexShader = 'uniform float uZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = smoothstep(.02, .48, mod(uv.y, .5)); transformed.x += (sin(uZ * 1.3 + position.x * .35 + position.z * .5) * .07 + sin(uZ * 3.1 + position.y * 1.7 + position.z * 2.) * .022) * w; transformed.z += sin(uZ * 1.1 + position.x * .6) * .04 * w; }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; };
  Object.assign(M, { mermer: L({ map: wr(Y.mermer()) }), cim: L({ map: wr(Y.cim()) }), kabuk: L({ map: wr(Y.kabuk()) }), boya: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x8a929a, side: 2 }), yaprak: ruz(L({ map: Y.yaprak(), side: 2, alphaTest: .42, alphaToCoverage: true })), ev: L({ map: wr(Y.ev()) }), tabela: L({ map: Y.tabela() }), huzme: new THREE.MeshBasicMaterial({ map: Y.huzme(), vertexColors: true, transparent: true, opacity: .3, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }) });
  return { T, M };
}
async function make({ smokeTex, glowTex }, region) {
  const { T, M } = await (_mats || (_mats = mats().catch(e => { _mats = null; throw e; })));
  seed = 7 + region * 13; sgn = 0; solids = []; const D = SC[region](), mine = solids; for (const [x0, x1, h, z0, z1] of D.boxes) solid(x0, x1, FL + h, z0, z1);
  const group = new THREE.Group(); group.name = 'harita'; let tris = 0, hepsi = 2; const dl = [];
  for (const [k, b] of Object.entries(B)) {
    const g0 = new THREE.BufferGeometry(), g = g0; g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); tris += b.i.length / 3; delete B[k];
    for (const g of dilim(g0)) { const m = new THREE.Mesh(g, M[k]); m.name = k; m.receiveShadow = !k.startsWith('far'); m.castShadow = !['decal', 'far', 'far2', 'sign', 'sign2', 'glass', 'asphalt', 'paving', 'dirt', 'isik', 'cam', 'cim', 'huzme', 'ev', 'tabela'].includes(k); if (k === 'decal') m.renderOrder = -2; if (k === 'yaprak') m.customDepthMaterial = M.yaprakG || (M.yaprakG = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: M.yaprak.map, alphaTest: .42, side: 2 })); if (k === 'glass' || k === 'cam' || k === 'huzme') m.renderOrder = -1; m.matrixAutoUpdate = false; if (ZEMIN[k]) m.renderOrder = ZEMIN[k]; if (g.userData.yon != null) dl.push(m); group.add(m); }
  }
  // gökyüzü
  const gt = D.gok ? await (_gok[D.gok] || (_gok[D.gok] = new THREE.TextureLoader().loadAsync(`map/${D.gok}.jpg`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; }).catch(() => { delete _gok[D.gok]; return T.sky; }))) : T.sky;
  const skyM = new THREE.MeshBasicMaterial({ map: gt, side: THREE.BackSide, fog: false, depthWrite: false }), sg = new THREE.SphereGeometry(150, 40, 16, 0, 6.2832, 0, 1.62); const sky = new THREE.Mesh(sg, skyM); sky.rotation.y = D.skyRot; sky.position.y = -4; sky.renderOrder = 20; if (D.water && D.water.s) sky.position.y = -10; group.add(sky);
  if (D.wires) {
  // teller
  const wp = []; const wire = (a, b, sag) => { let q = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * 3.1416) * sag, a[2] + (b[2] - a[2]) * t]; if (q) wp.push(...q, ...p); q = p; } };
  for (const [z1, z2, y] of [[-5, -7, 6.4], [-13, -11, 5.2], [-20, -24, 4.8], [-33, -31, 6.6], [2, 5, 6.8]]) { wire([-HW, FL + y, z1], [HW, FL + y + .5, z2], .9); wire([-HW, FL + y - .5, z1 + .4], [HW, FL + y + .3, z2 - .7], 1.2); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x15130f })));
  }
  // hazır modeller
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(D.models).filter(([, l]) => l.length).map(([n, list]) => (_gl[n] || (_gl[n] = gl.loadAsync(`map/${n}.glb`).then(o => { o.scene.traverse(m => { if (m.isMesh) { const s = m.material; m.material = new THREE.MeshLambertMaterial({ map: s.map, normalMap: s.normalMap, transparent: s.transparent, side: s.side, color: s.color }); m.castShadow = m.receiveShadow = true; m.userData.ortak = 1; } }); return o.scene; }))).then(g => { for (const [x, z, ry, y = 0] of list) { const o = g.clone(); o.position.set(x, FL + Math.max(0, y), z); o.rotation.y = ry; o.updateMatrixWorld(true); group.add(o); } }).catch(e => { delete _gl[n]; console.warn('harita modeli', n, e); })));
  // deniz ve dönen radar
  let sea = null, dish = null;
  if (D.water) { const W = D.water.s ? D.water : null, n = T.stucco_n.clone(); if (W) n.repeat.set(W.r, W.r); else n.repeat.set(16, 12); n.needsUpdate = true; const m = new THREE.Mesh(W ? new THREE.CircleGeometry(W.s / 2.2, 48) : new THREE.PlaneGeometry(320, 130), new THREE.MeshPhongMaterial({ color: 0x3c5a68, normalMap: n, normalScale: new THREE.Vector2(1.4, 1.4), specular: 0x9fb4c0, shininess: 60 })); m.rotation.x = -Math.PI / 2; m.position.set(0, W ? FL + W.y : FL - 1.7, W ? -8 : -112); group.add(m); sea = n; }
  if (D.radar) { dish = new THREE.Group(); dish.position.set(...D.radar); const mt = new THREE.MeshLambertMaterial({ color: 0xc8c4b4, side: 2 }); const c = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 8, 0, 6.2832, 0, .75), mt); c.rotation.x = -1.35; c.position.set(0, 1.6, 2.6); c.scale.set(1.3, 1, .8); dish.add(c); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.2), mt); b.position.y = .6; dish.add(b); const f = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 6), mt); f.rotation.x = 1.4; f.position.set(0, 1.7, -1.1); dish.add(f); group.add(dish); }

  // ateş, duman, uçuşan kül
  const fire = [], smokes = [], sp = (map, c, add) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: c, transparent: true, depthWrite: false, toneMapped: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 })); group.add(s); return s; };
  for (const [x, y, z, k] of D.fires) for (let i = 0; i < 7; i++) fire.push({ s: sp(glowTex(), i % 3 ? 0xff7a1e : 0xffc04a, true), x, y, z, k, t: i / 7 });
  for (const [x, y, z, k] of D.smokes) for (let i = 0; i < 7; i++) smokes.push({ s: sp(smokeTex(), 0x4a443e, false), x, y, z, k, t: i / 7, r: R() * 6 });
  const N = D.flakes || 90, fall = D.fall || .12, ash = new Float32Array(N * 3); for (let i = 0; i < N; i++) ash.set([rr(-9, 9), rr(-1.3, 5), rr(-16, 6)], i * 3); const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ash, 3)); const am = new THREE.PointsMaterial({ map: glowTex(), color: D.ash, size: D.flakeSize || .045, transparent: true, opacity: D.flakes ? .9 : .55, depthWrite: false }); const ap = new THREE.Points(ag, am); ap.frustumCulled = false; group.add(ap);
  let time = 0;
  function update(dt) {
    time += dt; ruzgar.value = time; if (sea) { sea.offset.x = time * .012; sea.offset.y = time * .02; } if (dish) dish.rotation.y = time * .5;
    for (const f of fire) { f.t += dt * 1.3; if (f.t > 1) f.t -= 1; const k = f.t; f.s.position.set(f.x + Math.sin(time * 5 + k * 9) * .1 * f.k, f.y + k * 1.5 * f.k, f.z + Math.cos(time * 4 + k * 7) * .08 * f.k); f.s.scale.set(f.k * (1.2 - k * .8), f.k * (1.7 - k), 1); f.s.material.opacity = Math.sin(k * 3.14) * .8; }
    for (const f of smokes) { f.t += dt * .07; if (f.t > 1) f.t -= 1; const k = f.t; f.s.position.set(f.x + k * k * 5 * f.k, f.y + k * 8 * f.k, f.z); f.s.scale.setScalar(f.k * (1.4 + k * 5)); f.s.material.rotation = f.r + k * 1.2; f.s.material.opacity = Math.min(1, k * 6) * (1 - k) * .75; }
    for (let i = 0; i < N; i++) { ash[i * 3] += dt * (.25 + .2 * Math.sin(time + i)); ash[i * 3 + 1] -= dt * fall * (.8 + (i % 5) * .12); if (ash[i * 3 + 1] < FL) ash[i * 3 + 1] = 5; if (ash[i * 3] > 9) ash[i * 3] = -9; } ag.attributes.position.needsUpdate = true;
  }
  update(0);

  // ---------- Görüş / çarpışma ----------
  // o'dan d yönüne ilk engel: {t,n}; zemin dahil edilebilir
  function hit(d, max = 1e9, ground = false, o = null) {
    const ox = o ? o.x : 0, oy = o ? o.y : 0, oz = o ? o.z : 0; let best = max, n = null; const P = [ox, oy, oz], D = [d.x, d.y, d.z];
    for (const b of mine) { let t0 = 0, t1 = best, ax = -1; for (let k = 0; k < 3; k++) { if (Math.abs(D[k]) < 1e-7) { if (P[k] < b[k] || P[k] > b[k + 3]) { t1 = -1; break; } continue; } let a = (b[k] - P[k]) / D[k], c = (b[k + 3] - P[k]) / D[k]; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; ax = k; } if (c < t1) t1 = c; if (t0 > t1) break; } if (t0 <= t1 && ax >= 0 && t0 < best) { best = t0; n = ax; } }
    if (ground && d.y < 0) { const t = (FL + .05 - oy) / d.y; if (t < best) { best = t; n = 1; } }
    return n === null ? null : { t: best, n };
  }
  const blocked = (d, dist) => { const h = hit(d, dist); return !!h && h.t < dist - 1.2; };
  const inside = p => mine.some(b => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]);
  const floorY = D.floorY;
  // ---------- Çıkış noktaları ----------
  const ZP = D.ZP; let lastZ = -1;
  // zombiler yalnız karşıdan ve uzaktan doğar (sürekli sağa sola dönmek yormasın): uzun ön yollar
  const onde = p => p.every(([x, z]) => z < 0 && Math.abs(x) <= -z * .75) && p[0][1] <= -28 && Math.abs(p[0][0]) <= -p[0][1] * .6;
  // engelin içinden geçen yol elenir (yol sonu -> oyuncu dahil)
  const acik = p => { const q = [...p, [0, -1.6]]; for (let i = 0; i < q.length - 1; i++) { const [ax, az] = q[i], [bx, bz] = q[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += .25) { const X = ax + (bx - ax) * t / (L || 1), Z = az + (bz - az) * t / (L || 1), y = D.floorY(X); if (Z < -7 && mine.some(o => X > o[0] - .25 && X < o[3] + .25 && Z > o[2] - .25 && Z < o[5] + .25 && o[4] > y - 1 && o[1] < y + .6)) return false; } } return true; };
  // son nokta ortada değilse ortadaki koridora bağlanır
  const orta = p => { const [x, z] = p[p.length - 1]; return Math.abs(x) <= 1.2 ? p : [...p, [Math.sign(x) * .5, Math.max(z + 6, -17)]]; };
  const aday = [...ZP.map(z => z.p), ...D.IP].filter(onde).flatMap(p => [orta(p), p]);
  let ON = [...new Set(aday.filter(acik))];
  if (ON.length < 3) for (const x of [0, -.8, .8, -1.6, 1.6, -2.6, 2.6, -3.6, 3.6]) { const p = [[x, -44], [x * .3, -16]]; if (acik(p)) ON.push(p); if (ON.length >= 4) break; }
  if (!ON.length) ON = [[[0, -44], [0, -18]]];
  // yolu, başlangıç uzaklığı en çok "en" olacak biçimde baştan kırpar
  function kirp(p, en) { let i = p.length - 1; while (i > 0 && Math.hypot(...p[i - 1]) <= en) i--; if (!i) return p.map(q => q.slice());
    const [ax, az] = p[i - 1], [bx, bz] = p[i]; let lo = 0, hi = 1; for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (Math.hypot(ax + (bx - ax) * m, az + (bz - az) * m) > en) lo = m; else hi = m; }
    return [[ax + (bx - ax) * hi, az + (bz - az) * hi], ...p.slice(i).map(q => q.slice())]; }
  function spawnZ(type) { let c; do c = Math.random() * ON.length | 0; while (c === lastZ && ON.length > 1); lastZ = c;
    const en = type === 'zkosan' || type === 'zkopek' ? 34 : type === 'zdev' ? 28 : 22 + Math.random() * 6, j = () => (Math.random() - .5) * .5;
    return kirp(ON[c], en).map(([x, z], i, l) => i < l.length - 1 ? [x + j(), z + j()] : [x, z]); }
  function spawnD(type) {
    let x, y, z; const s = Math.random() < .5 ? -1 : 1;
    if (type === 'boss') { x = 0; y = 6; z = -24; }
    else if (Math.random() < .28) [x, y, z] = D.center.map(([a, b]) => rr2(a, b)); // karşıdan
    else { const t = D.tops[s < 0 ? 0 : 1]; x = t[0]; y = t[1]; const on = -Math.abs(x) * 1.45; z = rr2(on - 7, on); } // yanlardaki engellerin üstünden, önde
    const dist = Math.hypot(x, y, z); return { yaw: Math.atan2(-x, -z), elev: Math.asin(y / dist), dist };
  }
  const rr2 = (a, b) => a + Math.random() * (b - a);

  // ---------- Işık havası ----------
  const sunDir = V(...D.sun).normalize();
  function light({ scene, sun, hemi, renderer }, night) { hepsi = 2;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
    if (!sun.castShadow) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 34; c.bottom = -34; c.near = 1; c.far = 120; c.updateProjectionMatrix(); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; sun.target.position.set(0, 0, -20); scene.add(sun.target); }
    sun.position.copy(sunDir).multiplyScalar(60).add(sun.target.position);
    const q = night ? D.night : D.day; scene.fog = new THREE.Fog(...q.fog); sun.color.set(q.sun[0]); sun.intensity = q.sun[1]; hemi.color.set(q.hemi[0]); hemi.groundColor.set(q.hemi[1]); hemi.intensity = q.hemi[2]; skyM.color.set(q.sky);
    const c = new THREE.Color(q.sun[0]).lerp(scene.fog.color, .35).multiplyScalar(night ? .8 : 1.15), Z = q.sis || D.sis || [.3, .3, .02]; Object.assign(SIS.d, { x: sunDir.x, y: sunDir.y, z: sunDir.z }); Object.assign(SIS.c, { x: c.r, y: c.g, z: c.b }); Object.assign(SIS.s, { x: Z[0], y: Z[1], z: Z[2] });
  }
  function unlight({ scene, sun, hemi }) { scene.fog = null; sun.castShadow = false; sun.color.set(0xffffff); sun.intensity = 1.6; sun.position.set(3, 8, 4); sun.target.position.set(0, 0, 0); hemi.color.set(0xdfefff); hemi.groundColor.set(0x404040); hemi.intensity = 1.6; }
  // düşman çıkarma botu (yalnız limanda): dalga başında iskeleye yanaşır, sonra geri çekilir
  let boat = null, bt = 99; if (D.water === true) { boat = landing(M); group.add(boat); boat.visible = false; }
  function land() { if (boat) { bt = 0; boat.visible = true; } }
  // insan düşmanların çıkış yolları ve keskin nişancı yerleri
  let li = -1; function spawnH(type) { const L = D.IP; let c, g = 0; do c = Math.random() * L.length | 0; while (c === li && g++ < 5); li = c; if (type === 'ipatron') c = D.BP || 0; return L[c].map(([x, z], i) => [x + (i ? (Math.random() - .5) * .6 : 0), z]); }
  // ekranda olmayan dilimleri gizler (dilimin ucu oyuncuda olduğu için küreyle elenemiyor); gölge haritası çizilirken hepsi açık kalır
  const gv = V(0, 0, 0); function ciz(cam) { if (hepsi > 0) { hepsi--; for (const m of dl) m.visible = true; return; } gv.set(0, 0, -1).applyQuaternion(cam.quaternion); const all = Math.abs(gv.y) > .5, y = Math.atan2(gv.x, -gv.z), h = Math.atan(Math.tan(cam.fov * .00873) * cam.aspect / cam.zoom) + .64 + Math.abs(gv.y) * .5; for (const m of dl) { let a = Math.abs(m.geometry.userData.yon - y); if (a > Math.PI) a = Math.abs(a - 6.2832); m.visible = all || a < h; } }
  const sil = () => { group.traverse(o => { if (o.isMesh || o.isPoints || o.isLineSegments) { if (o.name || !o.userData.ortak) o.geometry.dispose(); } if (o.isSprite) o.material.dispose(); }); if (sea) sea.dispose(); };
  return { onYol: ON.length, sil, ciz, IP: D.IP, SN: D.SN || [], spawnH, land, group, update: dt => { update(dt); if (boat && bt < 30) { bt += dt; const k = bt < 4 ? 1 - (1 - bt / 4) ** 2 : bt < 11 ? 1 : Math.max(0, 1 - ((bt - 11) / 7) ** 2); boat.position.set(1.2, FL - .95 + Math.sin(bt * 1.7) * .08, -86 + 34.2 * k); boat.rotation.z = Math.sin(bt * 1.3) * .015; boat.userData.ramp.rotation.x = -1.2 + Math.max(0, Math.min(1, (bt - 3.6) * 1.6, (12 - bt) * 1.5)) * 1.32; if (bt > 18) boat.visible = false; } }, hit, blocked, inside, floorY, spawnZ, spawnD, light, unlight, ZP, solids: mine, tris, region, ad: D.ad };
}
