// Dron Avcısı - gerçekçi dron modelleri (guns.js geometri takımı ve dokularıyla)
import * as THREE from './three.module.min.js';
import { Kit, M } from './guns.js';

const tone = (base, col, o = {}) => { const m = base.clone(); m.color.setHex(col); Object.assign(m, o); return m; };
const armor = tone(M.gun, 0x9aa3ad, { metalness: .4, roughness: .45 }), armorD = tone(M.gun, 0x646c75, { metalness: .4, roughness: .5 }), carbon = tone(M.poly, 0x3c4045, { roughness: .4 }), white = tone(M.poly, 0xe8e8e2, { roughness: .5 }), gold = tone(M.brass, 0xffc83a, { metalness: .45, emissive: new THREE.Color(0x4a3000) }), olive = tone(M.od, 0x8d9460);
const steel = tone(M.steel, 0xb8bec4, { metalness: .5 }), bright = tone(M.bright, 0xe4e7ea, { metalness: .55 });
const red = new THREE.MeshBasicMaterial({ color: 0xff2a1a, vertexColors: true }), green = new THREE.MeshBasicMaterial({ color: 0x35ff70, vertexColors: true });
const bladeM = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: .5, metalness: .3, side: THREE.DoubleSide });
const discM = new THREE.MeshBasicMaterial({ color: 0xbfc7cc, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// üstten profil (x,z) → kalınlık t olan pahlı levha
function plate(k, pts, t, y, mat, bv) { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: t - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2 });
  g.translate(0, 0, -(t - bv * 2) / 2); g.rotateX(Math.PI / 2); g.translate(0, y, 0); k.put(g, mat, .8); }
function tube(k, a, b, r0, r1, mat, seg = 10) { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); k.put(g, mat, 0); }
function ball(k, r, x, y, z, mat, sx = 1, sy = 1, sz = 1, th = Math.PI) { const g = new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, th); g.scale(sx, sy, sz); g.translate(x, y, z); k.put(g, mat, 0); }
function ring(k, R, r, x, y, z, mat) { const g = new THREE.TorusGeometry(R, r, 8, 40); g.rotateX(Math.PI / 2); g.translate(x, y, z); k.put(g, mat, 0); }
// motor yuvası
function motor(k, s, x, z, y) { k.cyl(s * .11, s * .13, armorD, x, y, z, 'y', 16); k.cyl(s * .085, s * .05, steel, x, y + s * .09, z, 'y', 16); k.cyl(s * .113, s * .018, M.brass, x, y - s * .02, z, 'y', 16); k.cyl(s * .022, s * .07, bright, x, y + s * .13, z, 'y', 8); }
// kamera kulesi: öne bakan mercek
function gimbal(k, s, y, z, r) { k.box(s * r * 1.6, s * r * .5, s * r, armorD, 0, y + s * r * .9, z, s * .02); ball(k, s * r, 0, y, z, carbon); k.cyl(s * r * .62, s * r * .7, M.black, 0, y, z + s * r * .75, 'z', 20); k.cyl(s * r * .45, s * r * .1, M.lens, 0, y, z + s * r * 1.12, 'z', 20); }
function gunPod(k, s, x, y, z) { k.box(s * .1, s * .1, s * .34, M.black, x, y, z, s * .018); tube(k, V(x, y, z + s * .16), V(x, y, z + s * .52), s * .028, s * .024, steel, 10); k.cyl(s * .036, s * .07, M.black, x, y, z + s * .52, 'z', 10); k.box(s * .025, s * .12, s * .025, M.black, x, y + s * .1, z, s * .004); }
function skids(k, s, w, y) { for (const sx of [-1, 1]) { tube(k, V(sx * w, y, -s * .42), V(sx * w, y, s * .42), s * .026, s * .026, carbon, 8); for (const z of [-s * .24, s * .24]) tube(k, V(sx * w * .55, -s * .06, z * .7), V(sx * w, y, z), s * .022, s * .022, carbon, 8); } }
function antenna(k, s, x, y, z, h) { tube(k, V(x, y, z), V(x * 1.25, y + s * h, z - s * h * .35), s * .012, s * .008, M.black, 6); ball(k, s * .026, x * 1.25, y + s * h, z - s * h * .35, M.black); }

const cache = {};
function parts(type, s) { // { body, accent (Kit), props:[[x,y,z,r]], eye:[x,y,z,r], coin? }
  const k = new Kit(), a = new Kit(), props = []; let eye;
  const arm = (ax, az, y, r) => { const x = ax * s, z = az * s; tube(k, V(x * .28, y, z * .28), V(x, y + s * .02, z), s * .07, s * .048, carbon); tube(k, V(x * .3, y - s * .05, z * .3), V(x * .8, y - s * .015, z * .8), s * .016, s * .016, steel, 6); motor(k, s, x, z, y + s * .04); props.push([x, y + s * .2, z, s * r]);
    ball(k, s * .032, x, y - s * .07, z, z > 0 ? green : red); };
  if (type === 'kamikaze') { // FPV intihar dronu: karbon X gövde, altında harp başlığı
    plate(k, [[-.2, -.45], [.2, -.45], [.28, -.1], [.2, .42], [-.2, .42], [-.28, -.1]].map(p => [p[0] * s, p[1] * s]), s * .05, 0, carbon, s * .012);
    plate(k, [[-.15, -.3], [.15, -.3], [.15, .28], [-.15, .28]].map(p => [p[0] * s, p[1] * s]), s * .03, s * .17, carbon, s * .008);
    for (const [x, z] of [[-.13, -.25], [.13, -.25], [-.13, .23], [.13, .23]]) k.cyl(s * .022, s * .17, bright, x * s, s * .09, z * s, 'y', 8);
    a.box(s * .26, s * .14, s * .5, carbon, 0, s * .26, -s * .05, s * .03); for (const z of [-.17, .08]) k.box(s * .28, s * .155, s * .05, M.black, 0, s * .262, z * s, s * .006);
    for (const [x, z] of [[-.68, .56], [.68, .56], [-.68, -.62], [.68, -.62]]) arm(x, z, 0, .36);
    k.turn([[-.55 * s, 0], [-.55 * s, .11 * s], [-.45 * s, .15 * s], [.35 * s, .15 * s], [.37 * s, .17 * s], [.45 * s, .17 * s], [.47 * s, .14 * s], [.62 * s, .09 * s], [.74 * s, .03 * s], [.74 * s, 0]].map(p => [-p[0], p[1]]).reverse(), olive, 0, -s * .2, 24);
    for (const z of [-.3, .2]) { k.cyl(s * .165, s * .05, M.black, 0, -s * .2, z * s, 'z', 20); }
    a.cyl(s * .157, s * .06, carbon, 0, -s * .2, s * .36, 'z', 24); tube(k, V(0, -s * .2, s * .72), V(0, -s * .2, s * .9), s * .012, s * .012, bright, 6);
    for (const x of [-1, 1]) { const g = new THREE.BoxGeometry(s * .03, s * .2, s * .18); g.rotateZ(x * .8); g.translate(x * s * .15, -s * .32, -s * .46); k.put(g, olive); }
    gimbal(k, s, s * .1, s * .36, .085); antenna(k, s, s * .08, s * .2, -s * .34, .4); antenna(k, s, -s * .08, s * .2, -s * .34, .4); eye = [0, s * .1, s * .47, s * .03];
  } else if (type === 'boss' || type === 'dbos') { // ağır silahlı altılı
    const hex = (r, sq) => Array.from({ length: 8 }, (_, i) => { const t = i / 8 * Math.PI * 2 + Math.PI / 8; return [Math.cos(t) * r * s, Math.sin(t) * r * sq * s]; });
    plate(k, hex(.6, 1.05), s * .16, 0, armorD, s * .04); plate(k, hex(.52, 1.0), s * .14, s * .13, armor, s * .045); plate(k, hex(.4, .95), s * .12, -s * .13, armorD, s * .035);
    a.put((() => { const g = new THREE.SphereGeometry(s * .3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, .55, 1.2); g.translate(0, s * .19, -s * .02); return g; })(), carbon);
    ring(k, s * .32, s * .022, 0, s * .2, -s * .02, M.black);
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2, x = Math.sin(t) * 1.08, z = Math.cos(t) * 1.08; arm(x, z, s * .03, .34); ring(k, s * .37, s * .022, x * s, s * .22, z * s, armorD); a.box(s * .13, s * .04, s * .13, carbon, x * s * .7, s * .1, z * s * .7, s * .012); }
    for (const x of [-1, 1]) { gunPod(k, s, x * s * .34, -s * .25, s * .3); gunPod(k, s, x * s * .5, -s * .2, s * .18); k.box(s * .1, s * .09, s * .3, M.black, x * s * .2, -s * .24, -s * .25, s * .015); }
    for (let i = 0; i < 6; i++) k.box(s * .5, s * .012, s * .022, M.hole, 0, s * .215, -s * .3 - i * s * .034, 0);
    gimbal(k, s, -s * .31, s * .1, .15); antenna(k, s, s * .2, s * .2, -s * .38, .42); antenna(k, s, -s * .2, s * .2, -s * .38, .42); skids(k, s, s * .46, -s * .56); if (type === 'dbos') { for (const x of [-1, 1]) { for (let i = 0; i < 3; i++) { k.cyl(s * .06, s * .5, olive, x * s * (.62 + i * .14), -s * .34, s * .05, 'z', 14); const g = new THREE.ConeGeometry(s * .06, s * .16, 14); g.rotateX(Math.PI / 2); g.translate(x * s * (.62 + i * .14), -s * .34, s * .38); a.put(g, carbon); } k.box(s * .46, s * .05, s * .3, armorD, x * s * .76, -s * .25, s * .05, s * .012); plate(k, [[x * .3, .2], [x * .75, .05], [x * .7, .5], [x * .3, .75]].map(p => [p[0] * s, p[1] * s]), s * .1, s * .17, armor, s * .03); } ring(k, s * .82, s * .04, 0, s * .02, 0, armorD); a.cyl(s * .14, s * .1, carbon, 0, s * .38, -s * .02, 'y', 20); }
    eye = [0, -s * .31, s * .29, s * .055];
  } else { // dörtlü: mini / normal / zırhlı / can / altın
    const big = type === 'zirhli', shell = type === 'can' ? white : type === 'altin' ? gold : big ? armor : type === 'mini' ? armor : olive;
    plate(k, [[-.2, -.52], [.2, -.52], [.36, -.24], [.34, .24], [.18, .5], [-.18, .5], [-.34, .24], [-.36, -.24]].map(p => [p[0] * s, p[1] * s]), s * .14, 0, armorD, s * .035);
    plate(k, [[-.16, -.46], [.16, -.46], [.29, -.2], [.27, .2], [.13, .4], [-.13, .4], [-.27, .2], [-.29, -.2]].map(p => [p[0] * s, p[1] * s]), s * .13, s * .12, shell, s * .045);
    a.put((() => { const g = new THREE.SphereGeometry(s * .2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, .6, 1.45); g.translate(0, s * .18, s * .02); return g; })(), carbon);
    for (const x of [-1, 1]) { a.box(s * .035, s * .045, s * .4, carbon, x * s * .34, s * .02, 0, s * .01); for (let i = 0; i < 3; i++) k.box(s * .02, s * .012, s * .09, M.hole, x * s * .235, s * .19, s * (.06 - i * .07), 0); }
    k.box(s * .3, s * .15, s * .22, M.black, 0, s * .06, -s * .55, s * .03); k.box(s * .06, s * .02, s * .01, green, 0, s * .1, -s * .665, 0);
    for (const [x, z] of [[-.72, .66], [.72, .66], [-.72, -.66], [.72, -.66]]) { arm(x, z, 0, big ? .36 : .42); if (big) { ring(k, s * .39, s * .028, x * s, s * .2, z * s, armorD); tube(k, V(x * s, s * .05, z * s), V(x * s * 1.54, s * .2, z * s), s * .02, s * .02, armorD, 6); } }
    gimbal(k, s, -s * .17, s * .34, big ? .14 : .12); skids(k, s, s * .34, -s * .42); antenna(k, s, s * .14, s * .18, -s * .42, .36);
    if (big) { for (const x of [-1, 1]) { gunPod(k, s, x * s * .28, -s * .14, s * .18); plate(k, [[x * .3, -.3], [x * .52, -.18], [x * .52, .18], [x * .3, .3]].map(p => [p[0] * s, p[1] * s]), s * .09, s * .06, armor, s * .025); } antenna(k, s, -s * .14, s * .18, -s * .42, .36); }
    else if (type === 'normal') gunPod(k, s, 0, -s * .2, -s * .05);
    if (type === 'can') { const cm = tone(M.poly, 0xd81e1e); k.box(s * .34, s * .05, s * .11, cm, 0, s * .33, 0, s * .008); k.box(s * .11, s * .05, s * .34, cm, 0, s * .33, 0, s * .008); }
    eye = [0, -s * .17, s * (.34 + (big ? .165 : .14)), s * .032];
  }
  return { body: k.done(), accent: a.done(), props, eye };
}
function rotor(r) { const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, -r * .045); sh.quadraticCurveTo(r * .45, -r * .17, r * .98, -r * .05); sh.quadraticCurveTo(r * 1.02, r * .03, r * .9, r * .045); sh.quadraticCurveTo(r * .45, r * .07, 0, r * .045);
  const bg = new THREE.ShapeGeometry(sh, 8); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(bg, bladeM); b.rotation.z = i * Math.PI; g.add(b); }
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 28), discM); g.add(d); g.add(new THREE.Mesh(new THREE.RingGeometry(r * .95, r, 40), discM)); g.rotation.x = -Math.PI / 2; g.rotation.z = Math.random() * 3; return g; }

export function build(type, size, col) {
  const s = size, p = cache[type] || (cache[type] = parts(type, s)), g = new THREE.Group();
  g.add(p.body.clone());
  const accent = M.poly.clone(); accent.color.setHex(col); accent.emissive.setHex(col); accent.emissiveIntensity = .35; accent.roughness = .35;
  const ac = p.accent.clone(); ac.traverse(o => { if (o.isMesh) o.material = accent; }); g.add(ac);
  const props = p.props.map(([x, y, z, r]) => { const q = rotor(r); q.position.set(x, y, z); g.add(q); return q; });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(p.eye[3], 12, 10), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); eye.position.set(p.eye[0], p.eye[1], p.eye[2]); g.add(eye);
  g.userData.eye = eye; g.userData.props = props; g.userData.accent = accent;
  if (type === 'altin') { const k = new Kit(); k.cyl(s * .26, s * .06, gold, 0, 0, 0, 'z', 32); ring(k, s * .001, s * .001, 0, 0, 0, gold); const c = k.done(); const t = new THREE.Mesh(new THREE.TorusGeometry(s * .2, s * .025, 8, 32), new THREE.MeshStandardMaterial({ color: 0xffe28a, metalness: .5, roughness: .25, emissive: 0x7a5200 })); c.add(t); c.position.y = s * .6; g.add(c); g.userData.coin = c; }
  return g;
}
