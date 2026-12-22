// Dron Avcısı - gerçekçi silah gövdeleri: gerçek ölçülü yan profil + eğik kenar + aşınmış metal/ahşap/polimer dokuları
import * as THREE from './three.module.min.js';
import { mergeGeometries } from './addons/BufferGeometryUtils.js';

// ---------- Dokular (tuvalde üretilir, 1 karo = 12 cm) ----------
function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function noiseField(n, oct, seed, sx = 1, sy = 1) {
  const out = new Float32Array(n * n), R = rng(seed); let amp = 1, tot = 0;
  for (let o = 0; o < oct.length; o++) {
    const fx = Math.max(1, Math.round(oct[o] * sx)), fy = Math.max(1, Math.round(oct[o] * sy)), g = new Float32Array(fx * fy); for (let i = 0; i < g.length; i++) g[i] = R();
    for (let y = 0; y < n; y++) { const v = y / n * fy, y0 = v | 0, y1 = (y0 + 1) % fy, b = v - y0, wb = b * b * (3 - 2 * b);
      for (let x = 0; x < n; x++) { const u = x / n * fx, x0 = u | 0, x1 = (x0 + 1) % fx, a = u - x0, wa = a * a * (3 - 2 * a);
        out[y * n + x] += amp * ((g[y0 * fx + x0] * (1 - wa) + g[y0 * fx + x1] * wa) * (1 - wb) + (g[y1 * fx + x0] * (1 - wa) + g[y1 * fx + x1] * wa) * wb); } }
    tot += amp; amp *= .6;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
function tex(n, fn, srgb) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let i = 0; i < n * n; i++) { const p = fn(i); d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function normalTex(h, n, k) { return tex(n, i => { const x = i % n, y = (i / n) | 0, dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1); return [(-dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255]; }); }
const N = 256;
const fine = noiseField(N, [128, 64], 11), blot = noiseField(N, [6, 14, 40], 23), brush = noiseField(N, [10, 24], 5, .5, 9), weave = noiseField(N, [90, 128], 91);
const mix = (a, b, t) => a + (b - a) * t, cl = v => Math.max(0, Math.min(255, v));
function metal(col, rough, met, k = .5) { // parkerize / mat eloksal
  const m = new THREE.MeshStandardMaterial({ color: col, metalness: met, roughness: rough, vertexColors: true });
  m.map = metal.map || (metal.map = tex(N, i => { const v = 205 + (blot[i] - .5) * 90 + (fine[i] - .5) * 40; return [cl(v), cl(v), cl(v + 2)]; }, true));
  m.roughnessMap = metal.r || (metal.r = tex(N, i => { const v = 190 + (blot[i] - .5) * 150 + (fine[i] - .5) * 60; return [0, cl(v), 255]; }));
  m.normalMap = metal.n || (metal.n = normalTex(fine, N, 1.1)); m.normalScale.setScalar(k * .3); return m;
}
const poly = new THREE.MeshStandardMaterial({ color: 0x26282a, metalness: 0, roughness: .78, vertexColors: true });
{ const h = noiseField(N, [100, 128], 77); poly.normalMap = normalTex(h, N, 1.6); poly.normalScale.setScalar(.35); poly.map = metal(0, 1, 0).map; }
const fde = poly.clone(); fde.color.setHex(0x8a7252);
const od = poly.clone(); od.color.setHex(0x4a4f39);
const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .42, vertexColors: true });
{ const a = noiseField(N, [5, 9, 22], 41, .3, 3), b = noiseField(N, [110, 128], 8, .12, 1);
  wood.map = tex(N, i => { const r = .5 + .5 * Math.sin((a[i] * 26)), f = b[i], t = r * .55 + f * .6 - .12; return [cl(mix(38, 104, t)), cl(mix(20, 60, t)), cl(mix(12, 32, t))]; }, true);
  wood.normalMap = normalTex(b, N, 1.2); wood.normalScale.setScalar(.35); }
export const M = {
  gun: metal(0x26282b, .6, .7), black: metal(0x17191b, .62, .5), steel: metal(0x6d7175, .42, .95, .25), bright: metal(0xc2c5c8, .3, 1, .2),
  poly, fde, od, wood,
  rubber: new THREE.MeshStandardMaterial({ color: 0x131314, roughness: .95, vertexColors: true, normalMap: poly.normalMap }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc79a45, metalness: 1, roughness: .28, vertexColors: true }),
  hole: new THREE.MeshBasicMaterial({ color: 0x050505 }),
  lens: new THREE.MeshPhysicalMaterial({ color: 0x141d2e, metalness: .95, roughness: .04, emissive: 0x04060c, emissiveIntensity: .5 }),
  mark: new THREE.MeshBasicMaterial({ color: 0xbfc3c4 }), red: new THREE.MeshBasicMaterial({ color: 0xc8281c }),
};

// ---------- Geometri takımı: ileri = -Z, yukarı = +Y; profiller (u=ileri, y) ----------
export class Kit {
  constructor() { this.b = new Map(); this.g = new THREE.Group(); }
  put(geo, mat, edge) {
    let g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), S = 1 / .12;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
      if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getZ(i); v = p.getX(i); } else { u = p.getX(i); v = p.getY(i); }
      uv[i * 2] = u * S; uv[i * 2 + 1] = v * S;
      const w = edge ? 1 + edge * Math.max(0, Math.min(1, (1 - Math.max(ax, ay, az)) * 4)) : 1, ao = .82 + .18 * Math.max(0, Math.min(1, n.getY(i) * .6 + .7)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = w * ao; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('normal', n); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(o); return this;
  }
  // yan profilden katı: pts [[u,y,(r)]...], w kalınlık, bv kenar pahı
  side(pts, w, mat, { x = 0, bv = .0018, holes = [], edge = .9, r = 0, seg = 2 } = {}) {
    const sh = poly2(pts, r); for (const h of holes) sh.holes.push(poly2(h.pts || h, h.r || 0));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.0004, w - bv * 2), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: seg, curveSegments: 8 });
    g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(Math.PI / 2); g.translate(x, 0, 0); return this.put(g, mat, edge);
  }
  box(w, h, d, mat, x, y, z, bv = .001, rx = 0) { const g = new THREE.ExtrudeGeometry(poly2([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]], 0), { depth: Math.max(.0002, w - bv * 2), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 1 });
    g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(Math.PI / 2); if (rx) g.rotateX(rx); g.translate(x, y, z); return this.put(g, mat, .9); }
  // namlu yönünde torna: prof [[u,r]...]
  turn(prof, mat, x, y, seg = 28, edge = 0) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[1], .00001), p[0])), seg); // y=u
    let h = g.toNonIndexed(); h.computeVertexNormals(); h = smooth(h, prof, seg); h.rotateX(-Math.PI / 2); h.translate(x, y, 0); return this.put(h, mat, edge); }
  cyl(r, len, mat, x, y, z, axis = 'z', seg = 20) { const g = new THREE.CylinderGeometry(r, r, len, seg); if (axis === 'z') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateZ(Math.PI / 2); g.translate(x, y, z); return this.put(g, mat, 0); }
  done() { for (const [m, l] of this.b) { const me = new THREE.Mesh(mergeGeometries(l), m); this.g.add(me); } this.b.clear(); return this.g; }
}
function smooth(g) { // sert halka kenarları, yumuşak çevre
  const p = g.attributes.position, n = g.attributes.normal, fl = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z); fl.fromBufferAttribute(n, i); const rad = Math.hypot(fl.x, fl.z); const s = (fl.x * x + fl.z * z) < 0 ? -1 : 1; if (l > 1e-4) n.setXYZ(i, x / l * rad * s, fl.y, z / l * rad * s); } return g; }
function poly2(pts, r) { const s = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], R = p[2] != null ? p[2] : r;
    if (!R) { i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); continue; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(R, la * .49), rb = Math.min(R, lb * .49);
    const A = [p[0] + (a[0] - p[0]) / la * ra, p[1] + (a[1] - p[1]) / la * ra], B = [p[0] + (b[0] - p[0]) / lb * rb, p[1] + (b[1] - p[1]) / lb * rb];
    i ? s.lineTo(A[0], A[1]) : s.moveTo(A[0], A[1]); s.quadraticCurveTo(p[0], p[1], B[0], B[1]); }
  s.closePath(); return s; }
export const slot = (u0, u1, y, h) => ({ pts: [[u0, y - h / 2], [u1, y - h / 2], [u1, y + h / 2], [u0, y + h / 2]], r: h * .5 });
export function rail(k, u0, u1, y, mat = M.black, w = .0212) { const p = [[u0, y]]; for (let u = u0; u < u1 - .009; u += .01) p.push([u, y + .0075], [u + .0052, y + .0075], [u + .0052, y + .0042], [u + .01, y + .0042]); p.push([u1, y + .0042], [u1, y]); k.side(p, w, mat, { bv: .0006, seg: 1 }); k.side([[u0, y - .004], [u1, y - .004], [u1, y + .0035], [u0, y + .0035]], w * .74, mat, { bv: .0005, seg: 1 }); }
export function guard(k, u0, u1, y0, y1, mat, w = .009) { const t = .0032; k.side([[u0, y1, 0], [u0, y0, .012], [u1, y0, .012], [u1, y1, 0]], w, mat, { bv: .0008, holes: [{ pts: [[u0 + t, y1 - .0006], [u0 + t, y0 + t], [u1 - t, y0 + t], [u1 - t, y1 - .0006]], r: .009 }] }); }
export function trigger(k, u, y) { k.side([[u - .003, y], [u + .004, y], [u + .0035, y - .009], [u + .008, y - .021], [u + .005, y - .022], [u - .001, y - .011]], .0062, M.steel, { bv: .0012, r: .002 }); }
export function pins(k, l, w, mat = M.steel) { for (const [u, y, r] of l) { k.cyl(r, w, mat, 0, y, -u, 'x', 14); k.cyl(r * .5, w + .0004, M.hole, 0, y, -u, 'x', 6); } }

// ---------- Hücum tüfeği (M4 tarzı) ----------
export function rifleBody(o = {}) {
  const k = new Kit(), B = .042;
  k.side([[-.032, .02], [-.032, .055], [-.026, .063], [.192, .063], [.192, .022], [.165, .0175], [-.028, .0175]], .034, M.gun, { bv: .004, seg: 3 });       // üst gövde
  k.side([[-.034, .019], [.17, .019], [.171, -.034], [.162, -.04], [.1, -.04], [.092, -.016], [.03, -.014], [.012, -.02], [-.014, -.012], [-.034, .003]], .027, M.gun, { bv: .003, r: .003 }); // alt gövde
  k.side([[.092, .012], [.172, .012], [.173, -.036], [.166, -.043], [.096, -.043]], .031, M.gun, { bv: .003, r: .003 });                                      // şarjör yuvası
  for (let i = 0; i < 5; i++) k.side([[.104 + i * .013, -.036], [.109 + i * .013, -.036], [.109 + i * .013, -.008], [.104 + i * .013, -.008]], .0325, M.gun, { bv: .0008, seg: 1 });
  // sağ: fişek atma penceresi + kapak + ileri itici + şarjör düğmesi
  k.side([[.07, .03], [.152, .03], [.152, .05], [.07, .05]], .001, M.hole, { x: .0171, bv: 0, edge: 0 });
  k.side([[.074, .034], [.148, .034], [.148, .047], [.074, .047]], .002, M.steel, { x: .0168, bv: .0005, edge: 0 }); k.cyl(.0035, .078, M.bright, .0165, .041, -.111, 'z', 12);
  k.side([[.068, .019], [.154, .019], [.154, .028], [.068, .028]], .0024, M.black, { x: .0182, bv: .0008 });
  k.side([[.045, .026], [.066, .03], [.066, .05], [.045, .046]], .009, M.gun, { x: .0175, bv: .002 }); k.cyl(.0062, .026, M.black, .022, .047, -.03, 'z', 16);
  k.box(.006, .008, .012, M.black, .0152, -.004, -.098); k.box(.007, .012, .016, M.black, -.0148, 0, -.095); k.box(.005, .024, .01, M.black, -.015, .002, -.112);
  k.cyl(.0065, .036, M.black, 0, .004, .002, 'x', 16); k.side([[-.002, .001], [.022, .003], [.022, .007], [-.002, .009]], .0055, M.black, { x: -.0165, bv: .001 });  // emniyet
  pins(k, [[.176, .006, .0042], [-.02, .008, .0042], [.044, .001, .0026], [.066, -.003, .0026]], .0345);
  // kurma kolu
  k.box(.052, .007, .013, M.black, 0, .0585, .037, .0015); k.box(.012, .008, .024, M.black, -.024, .0585, .031, .002);
  rail(k, -.03, .505, .062);
  // el kundağı: delikli yan plakalar, içinden namlu görünür
  const hs = []; for (let i = 0; i < 6; i++) hs.push(slot(.212 + i * .049, .246 + i * .049, .046, .0105));
  const hs2 = []; for (let i = 0; i < 6; i++) hs2.push(slot(.212 + i * .049, .246 + i * .049, .029, .0065));
  for (const s of [-1, 1]) k.side([[.194, .018], [.508, .018], [.512, .024], [.512, .058], [.505, .064], [.194, .064]], .005, M.black, { x: s * .0215, bv: .0018, holes: [...hs, ...hs2] });
  k.box(.04, .0045, .316, M.black, 0, .063, -.353, .0015); k.box(.036, .005, .316, M.black, 0, .0165, -.353, .002);
  for (const s of [-1, 1]) { k.side([[.194, .015], [.511, .015], [.511, .021], [.194, .021]], .008, M.black, { x: s * .018, bv: .0028, seg: 3 }); k.side([[.194, .06], [.511, .06], [.511, .0655], [.194, .0655]], .008, M.black, { x: s * .0185, bv: .0025, seg: 3 }); }
  k.turn([[.19, 0], [.19, .0085], [.36, .0085], [.362, .0105], [.385, .0105], [.387, .0075], [.565, .0075], [.565, 0]], M.steel, 0, B); k.cyl(.003, .2, M.steel, 0, .057, -.29, 'z', 10);
  // alev gizleyen
  k.turn([[.56, 0], [.56, .0105], [.568, .0112], [.571, .0095], [.575, .0112], [.62, .0112], [.623, .0095], [.623, .0052], [.6, .0045], [.6, 0]], M.black, 0, B, 28, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5; const g = new THREE.BoxGeometry(.0032, .0012, .034); g.translate(0, .0112, 0); g.rotateZ(a); g.translate(0, B, -.598); k.put(g, M.hole); }
  // katlı arpacık + gez
  k.box(.022, .008, .03, M.black, 0, .073, -.485, .0015); k.box(.012, .012, .02, M.black, 0, .08, -.482, .0015);
  k.box(.024, .009, .022, M.black, 0, .074, .008, .0015);
  // dipçik: tüp + SOPMOD tarzı
  k.turn([[-.23, 0], [-.23, .0145], [-.034, .0145], [-.034, .017], [-.028, .017], [-.028, 0]], M.black, 0, .041); k.cyl(.0175, .006, M.black, 0, .041, .038, 'z', 6);
  k.side([[-.105, .056, .006], [-.105, .02, .006], [-.13, .018], [-.215, -.052, .012], [-.262, -.06, .006], [-.268, .058, .008], [-.24, .064, .01], [-.125, .061, .01]], .034, M.poly, { bv: .007, seg: 4, holes: [{ pts: [[-.165, .013], [-.232, -.036], [-.238, .013]], r: .008 }] });
  k.side([[-.262, .062, .004], [-.262, -.062, .004], [-.279, -.058, .008], [-.283, .055, .008]], .037, M.rubber, { bv: .004, seg: 3 }); for (let i = 0; i < 9; i++) k.box(.036, .0025, .003, M.rubber, 0, .045 - i * .012, .283, .0005);
  // kabza
  k.side([[.024, -.012], [.006, -.05, .008], [-.004, -.07, .006], [-.02, -.112, .006], [-.055, -.104, .01], [-.032, -.045, .02], [-.012, -.01, .01]], .028, M.poly, { bv: .0085, seg: 5 });
  for (let i = 0; i < 8; i++) k.box(.0288, .002, .024, M.rubber, 0, -.04 - i * .0075, .016 + i * .0029, .0006, -.35);
  guard(k, .024, .096, -.043, -.013, M.gun); trigger(k, .05, -.012);
  if (!o.noSight) {
  // kırmızı nokta nişangâh (tüp)
  k.box(.024, .014, .036, M.black, 0, .0765, -.095, .002); k.box(.016, .012, .03, M.black, 0, .088, -.095, .002);
  k.turn([[.055, .0135], [.055, .0165], [.062, .0172], [.128, .0172], [.135, .0165], [.135, .0135], [.13, .0135], [.13, .0142], [.06, .0142], [.06, .0135], [.055, .0135]], M.black, 0, .108, 32);
  k.cyl(.0065, .012, M.black, .021, .108, -.095, 'x', 18); k.cyl(.0055, .008, M.black, 0, .128, -.085, 'z', 16); k.cyl(.007, .01, M.black, 0, .128, -.1, 'z', 16);
  }
  const g = k.done();
  // şarjör (ayrı parça, doldururken iner)
  const m = new Kit(); m.side([[.104, -.02], [.16, -.02], [.1625, -.06, .06], [.183, -.17, .02], [.186, -.178, .003], [.13, -.19, .003], [.109, -.09, .08]], .0225, M.gun, { bv: .003 });
  for (let i = 0; i < 3; i++) m.side([[.114 + i * .015, -.05], [.12 + i * .015, -.05], [.1235 + i * .0155, -.09, .05], [.142 + i * .0155, -.168], [.135 + i * .0155, -.17], [.1165 + i * .0155, -.09, .05]], .0242, M.gun, { bv: .0012, seg: 1 });
  m.side([[.128, -.186], [.187, -.174], [.188, -.18], [.129, -.193]], .026, M.black, { bv: .0015 }); m.cyl(.0045, .045, M.brass, 0, -.018, -.132, 'z', 12);
  const mg = m.done(); g.add(mg);
  if (!o.noSight) {
  // mercek
  const L = new THREE.Mesh(new THREE.CircleGeometry(.0136, 24), new THREE.MeshPhysicalMaterial({ color: 0x7fb7c9, transparent: true, opacity: .16, roughness: .02, metalness: .3 })); L.position.set(0, .108, -.128); g.add(L);
  const D = new THREE.Mesh(new THREE.CircleGeometry(.0009, 12), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); D.position.set(0, .108, -.12); g.add(D);
  }
  return { g, mag: mg, muzzle: [0, B, -.63], sight: [0, .108, -.06] };
}

// ---------- Pompalı (870 tarzı, ceviz) ----------
export function shotgunBody() {
  const k = new Kit(), B = .052;
  k.side([[-.03, .02, .01], [-.035, .05, .012], [.0, .068, .02], [.17, .068], [.17, .006], [.16, .0], [.0, -.004], [-.02, .004, .01]], .033, M.black, { bv: .006, seg: 4 });
  k.side([[.055, .03], [.14, .03], [.14, .052], [.055, .052]], .001, M.hole, { x: .0166, bv: 0, edge: 0 }); k.side([[.06, .032], [.137, .032], [.137, .05], [.06, .05]], .003, M.bright, { x: .0158, bv: .001, edge: 0 });
  k.side([[.05, -.006], [.15, -.006], [.15, .0], [.05, .0]], .02, M.steel, { bv: .001 });
  k.turn([[.168, 0], [.168, .0135], [.2, .0125], [.73, .0108], [.735, .0104], [.735, .0092], [.6, .0092], [.6, 0]], M.black, 0, B, 32);
  const vr = [[.17, .0675]]; vr.push([.728, .0675], [.728, .0705], [.17, .0705]); k.side(vr, .0062, M.black, { bv: .0005, seg: 1 }); for (let i = 0; i < 13; i++) k.box(.004, .006, .008, M.black, 0, .0645, -.2 - i * .043, .0004);
  k.cyl(.0024, .006, M.bright, 0, .0735, -.722, 'y', 12);
  k.turn([[.165, 0], [.165, .0118], [.52, .0118], [.522, .0135], [.528, .0128], [.532, .0135], [.545, .0135], [.552, .009], [.552, 0]], M.black, 0, .024, 28);
  k.side([[.515, .02], [.535, .02], [.535, .054], [.515, .054]], .008, M.black, { bv: .001 }); k.turn([[.515, .0118], [.515, .0145], [.535, .0145], [.535, .0118]], M.black, 0, B, 28);
  // ceviz dipçik (tabanca kabzalı klasik hat)
  k.side([[-.028, .046, .004], [-.028, .006, .004], [-.05, -.012, .02], [-.075, -.05, .022], [-.105, -.056, .014], [-.125, -.03, .03], [-.2, -.052], [-.352, -.09, .004], [-.36, .032, .006], [-.2, .036, .05], [-.12, .03, .05], [-.06, .044, .04]], .039, M.wood, { bv: .013, seg: 7, edge: 0 });
  k.side([[-.351, .034, .004], [-.342, -.092, .004], [-.362, -.094, .008], [-.374, .032, .008]], .04, M.rubber, { bv: .009, seg: 4, edge: 0 });
  guard(k, .0, .075, -.036, -.002, M.black, .01); trigger(k, .03, -.002); k.cyl(.0035, .036, M.steel, 0, -.004, .004, 'x', 12);
  pins(k, [[.03, .008, .0028], [.115, .006, .0028]], .0342);
  const g = k.done();
  // sürgülü pompa kundağı
  const p = new Kit(); p.side([[.225, .036, .008], [.225, .004, .01], [.395, .004, .01], [.395, .036, .008]], .046, M.wood, { bv: .012, seg: 6, edge: 0 });
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) p.box(.002, .024, .004, M.wood, s * .0232, .02, -.24 - i * .0115, .0008);
  for (const s of [-1, 1]) p.box(.002, .009, .1, M.steel, s * .0135, .024, -.18, .0004);
  const pg = p.done(); g.add(pg);
  return { g, pumpG: pg, muzzle: [0, B, -.75], sight: [0, .08, 0] };
}

// ---------- Keskin nişancı (sürgülü, tüplü şasi) ----------
export function sniperBody() {
  const k = new Kit(), B = .046;
  k.turn([[-.045, 0], [-.045, .0155], [.155, .0155], [.155, 0]], M.gun, 0, B, 32);                              // yuvarlak kapsül gövde
  k.side([[.045, .044], [.125, .044], [.125, .058], [.045, .058]], .002, M.hole, { x: .0148, bv: 0, edge: 0 }); k.cyl(.008, .09, M.bright, .0072, B + .002, -.085, 'z', 18);
  k.turn([[.15, 0], [.15, .0162], [.2, .0155], [.26, .0128], [.74, .0108], [.74, 0]], M.black, 0, B, 32);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .26; const g = new THREE.BoxGeometry(.0034, .0016, .36); g.translate(0, .0116, 0); g.rotateZ(a); g.translate(0, B, -.5); k.put(g, M.hole); }
  k.side([[.735, .032], [.745, .029], [.8, .029], [.806, .034], [.806, .058], [.8, .063], [.745, .063], [.735, .06]], .032, M.black, { bv: .004, seg: 3, holes: [slot(.75, .758, B, .02), slot(.767, .775, B, .02), slot(.784, .792, B, .02)] });
  k.cyl(.0045, .001, M.hole, 0, B, -.8065, 'z', 16);
  // sentetik şasi
  k.side([[-.03, .034], [.46, .034], [.47, .026, .006], [.462, .004, .012], [.3, -.006], [.17, -.016, .01], [.06, -.016], [.05, -.006], [-.005, -.008, .006], [-.03, .004]], .044, M.od, { bv: .008, seg: 5, edge: .15, holes: [slot(.33, .36, .014, .011), slot(.372, .402, .014, .011), slot(.414, .444, .014, .011)] });
  k.side([[-.008, .02], [.008, -.03, .01], [-.012, -.108, .008], [-.055, -.102, .012], [-.055, -.03, .02], [-.085, -.018, .012], [-.13, -.012, .015], [-.2, -.05, .02], [-.335, -.078, .008], [-.345, .036, .006], [-.12, .04, .02], [-.06, .03]], .036, M.od, { bv: .011, seg: 6, edge: .15, holes: [{ pts: [[-.2, .008], [-.3, -.006], [-.3, -.04], [-.215, -.028]], r: .01 }] });
  k.side([[-.13, .036, .006], [-.27, .036, .006], [-.262, .062, .01], [-.14, .062, .012]], .03, M.poly, { bv: .009, seg: 5, edge: 0 }); k.cyl(.0085, .04, M.black, .0, .012, .175, 'x', 18);
  k.side([[-.34, .04, .005], [-.332, -.084, .005], [-.352, -.084, .008], [-.362, .04, .008]], .039, M.rubber, { bv: .007, seg: 4, edge: 0 });
  guard(k, .0, .07, -.044, -.008, M.black, .01); trigger(k, .03, -.01);
  k.side([[.078, -.01], [.152, -.01], [.154, -.066], [.082, -.066]], .024, M.black, { bv: .003 }); k.side([[.079, -.064], [.156, -.064], [.156, -.071], [.079, -.071]], .027, M.black, { bv: .0015 });
  // katlı çatal ayak
  for (const s of [-1, 1]) { k.turn([[.2, 0], [.2, .006], [.215, .0065], [.222, .0045], [.4, .0045], [.402, .0062], [.43, .0062], [.43, 0]], M.black, s * .017, -.012, 14); }
  k.box(.046, .014, .03, M.black, 0, -.002, -.43, .003);
  // ray + halkalar + dürbün
  rail(k, -.03, .16, B + .016);
  const S = .108;
  k.turn([[-.075, .0], [-.075, .0175], [-.072, .0215], [-.03, .0215], [-.026, .0185], [.0, .015], [.215, .015], [.245, .0245], [.32, .0255], [.323, .0255], [.323, .0232], [.31, .0225], [.31, 0]], M.black, 0, S, 40);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const g = new THREE.BoxGeometry(.0016, .0014, .02); g.translate(0, .0217, 0); g.rotateZ(a); g.translate(0, S, .05); k.put(g, M.black); }
  k.cyl(.0168, .034, M.black, 0, S, -.095, 'z', 28); k.cyl(.0105, .012, M.black, 0, S + .02, -.095, 'y', 24); k.cyl(.0125, .013, M.black, 0, S + .032, -.095, 'y', 24); k.cyl(.0105, .01, M.black, .02, S, -.095, 'x', 24); k.cyl(.0125, .012, M.black, .031, S, -.095, 'x', 24); k.cyl(.0118, .014, M.black, -.023, S, -.095, 'x', 24);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; k.box(.0012, .011, .0012, M.black, Math.cos(a) * .0125, S + .032, -.095 + Math.sin(a) * .0125, 0); }
  k.box(.0012, .004, .0006, M.mark, 0, S + .0295, -.0822, 0);
  for (const u of [.03, .165]) { k.turn([[u - .009, .015], [u - .009, .0182], [u + .009, .0182], [u + .009, .015]], M.gun, 0, S, 32); k.box(.026, .02, .018, M.gun, 0, .078, -u, .002); k.box(.042, .008, .016, M.gun, 0, S, -u, .0015); for (const s of [-1, 1]) k.cyl(.0025, .001, M.hole, s * .018, S + .0042, -u, 'y', 6); }
  const g = k.done();
  // sürgü kolu (ayrı parça: atıştan sonra çekilir)
  const b = new Kit(); b.cyl(.0105, .05, M.bright, 0, B, .06, 'z', 20); b.cyl(.012, .012, M.black, 0, B, .088, 'z', 20);
  { const g1 = new THREE.CylinderGeometry(.0042, .005, .05, 14); g1.rotateZ(-2.0); g1.translate(.034, B - .012, .02); b.put(g1, M.steel); const g2 = new THREE.SphereGeometry(.0105, 20, 14); g2.scale(1, 1.1, 1); g2.translate(.06, B - .024, .02); b.put(g2, M.black); }
  const bg = b.done(); g.add(bg);
  const l1 = new THREE.Mesh(new THREE.CircleGeometry(.0228, 32), M.lens); l1.position.set(0, S, -.311); l1.rotation.y = Math.PI; g.add(l1);
  const l2 = new THREE.Mesh(new THREE.CircleGeometry(.0172, 32), M.lens); l2.position.set(0, S, .0757); g.add(l2);
  return { g, bolt: bg, muzzle: [0, B, -.83], sight: [0, S, .1] };
}

// ---------- Tabanca (modern polimer gövdeli 9 mm) ----------
export function pistolBody() {
  const k = new Kit(), Y = .036; // Y: namlu ekseni
  // polimer gövde + toz kapağı + ray
  k.side([[-.03, .008], [-.034, .0195], [.132, .0195], [.132, .006, .003], [.128, .002], [.075, .002], [.066, -.004, .006], [.028, -.004, .01], [.02, -.02, .012], [.004, -.098, .004], [-.05, -.09, .006], [-.03, -.028, .02], [-.036, -.006, .012]], .0268, M.poly, { bv: .0052, seg: 5, edge: .15 });
  for (let i = 0; i < 3; i++) k.side([[.088 + i * .013, .0], [.094 + i * .013, .0], [.094 + i * .013, .006], [.088 + i * .013, .006]], .0235, M.hole, { bv: .0004, seg: 1, edge: 0 });
  k.side([[.076, .001], [.131, .001], [.131, .0035], [.076, .0035]], .0245, M.poly, { bv: .0007 });
  // kabza kaplaması: pütürlü paneller + ön/arka çentikler
  for (const s of [-1, 1]) for (let r = 0; r < 13; r++) for (let c = 0; c < 6; c++) { const y = -.03 - r * .0045, u = .006 - c * .0052 - r * .00145; k.box(.0012, .0026, .0032, M.poly, s * .0135, y, -u, .0004, -.28); }
  k.side([[.006, -.095], [-.052, -.0865], [-.054, -.093], [.004, -.102]], .029, M.black, { bv: .003 });
  // sürgü
  k.box(.0245, .002, .15, M.black, 0, .0195, -.045, .0004);
  for (const s of [-1, 1]) { k.side([[.045, .021], [.066, .021], [.069, .0245], [.045, .0245]], .003, M.black, { x: s * .0133, bv: .0008 }); k.side([[.008, .0165], [.036, .0165], [.036, .0195], [.012, .0205]], .0024, M.black, { x: s * .0138, bv: .0007 }); }
  k.box(.0045, .008, .008, M.black, -.0138, -.012, -.0195, .0012); // şarjör düğmesi
  guard(k, .026, .079, -.03, .003, M.poly, .0105); trigger(k, .047, .0015);
  pins(k, [[-.012, .012, .0018], [.036, .009, .0018], [.056, .013, .0018]], .0274, M.black);
  const g = k.done();
  // kızak (ayrı parça: atışta geri kaçar)
  const s = new Kit(), top = .0515;
  s.side([[-.036, .021], [-.038, .046, .003], [-.034, top], [.137, top], [.142, .047, .003], [.142, .028, .004], [.138, .021]], .0252, M.gun, { bv: .0038, seg: 3, edge: 1.3 });
  for (const sd of [-1, 1]) { for (let i = 0; i < 8; i++) s.side([[-.03 + i * .0046, .0245], [-.0279 + i * .0046, .0245], [-.0262 + i * .0046, .047], [-.0283 + i * .0046, .047]], .0006, M.hole, { x: sd * .01255, bv: 0, edge: 0 }); for (let i = 0; i < 5; i++) s.side([[.108 + i * .0046, .0245], [.1101 + i * .0046, .0245], [.1118 + i * .0046, .047], [.1097 + i * .0046, .047]], .0006, M.hole, { x: sd * .01255, bv: 0, edge: 0 }); }
  s.box(.0175, .0008, .047, M.hole, .0045, top + .0001, -.055, 0); s.side([[.032, .036], [.079, .036], [.079, top], [.032, top]], .0008, M.hole, { x: .01235, bv: 0, edge: 0 });
  s.box(.0155, .0006, .044, M.bright, .0045, top + .0004, -.055, .0002); s.side([[.034, .038], [.077, .038], [.077, top - .001], [.034, top - .001]], .0008, M.bright, { x: .0125, bv: .0002, edge: 0 });
  s.side([[.02, .0375], [.033, .0375], [.033, .0415], [.02, .0415]], .0016, M.steel, { x: .0127, bv: .0004 });
  s.turn([[.1405, 0], [.1405, .0082], [.1428, .0082], [.1428, .0072]], M.black, 0, Y, 28); s.cyl(.0068, .001, M.bright, 0, Y, -.1431, 'z', 26); s.cyl(.0046, .0012, M.hole, 0, Y, -.1433, 'z', 22); s.cyl(.0036, .003, M.steel, 0, .0262, -.1415, 'z', 18);
  // gez / arpacık, beyaz noktalı
  for (const sd of [-1, 1]) { s.side([[-.031, top - .001], [-.02, top - .001], [-.022, top + .0065], [-.031, top + .0065]], .0085, M.black, { x: sd * .0064, bv: .0007 }); s.cyl(.0011, .0004, M.mark, sd * .0064, top + .0036, .0312, 'z', 12); }
  s.side([[.122, top - .001], [.133, top - .001], [.13, top + .0062], [.126, top + .0062]], .0036, M.black, { bv: .0005 }); s.cyl(.0011, .0004, M.mark, 0, top + .0036, -.1235, 'z', 12);
  s.box(.0215, .021, .0012, M.black, 0, .0345, .0374, .0003); s.cyl(.0022, .0014, M.steel, 0, .036, .0378, 'z', 14);
  const sl = s.done(); g.add(sl);
  const m = new Kit(); m.side([[.003, -.05], [-.03, -.045], [-.042, -.094], [.0, -.1]], .021, M.gun, { bv: .002 }); m.side([[.01, -.1], [-.052, -.091], [-.054, -.098], [.008, -.108]], .029, M.black, { bv: .0025 }); m.cyl(.0045, .024, M.brass, 0, -.048, .018, 'z', 12); const mg = m.done(); g.add(mg);
  return { g, slide: sl, mag: mg, muzzle: [0, Y, -.155], sight: [0, .056, .03] };
}
