// Son Siper - ek silah gövdeleri ve takılabilir parçalar (guns.js takımıyla, ileri = -Z)
import * as THREE from './three.module.min.js';
import { Kit, M, rail, guard, trigger, pins, slot } from './guns.js';
const grip = (k, m = M.poly) => { k.side([[.024, -.012], [.006, -.05, .008], [-.004, -.07, .006], [-.02, -.112, .006], [-.055, -.104, .01], [-.032, -.045, .02], [-.012, -.01, .01]], .028, m, { bv: .0085, seg: 5 }); for (let i = 0; i < 8; i++) k.box(.0288, .002, .024, M.rubber, 0, -.04 - i * .0075, .016 + i * .0029, .0006, -.35); };

// ---------- Hafif makineli (9 mm, kısa, eğri şarjör) ----------
export function smgBody() {
  const k = new Kit(), B = .043;
  k.side([[-.075, .02, .004], [-.075, .055, .008], [-.06, .063, .006], [.17, .063], [.17, .022], [.16, .018]], .036, M.gun, { bv: .007, seg: 4 });
  k.side([[-.05, .022], [.075, .022], [.075, -.006, .004], [.03, -.012], [-.02, -.012, .006], [-.05, .004]], .03, M.poly, { bv: .004, seg: 3 });
  k.side([[.075, .024], [.135, .024], [.137, -.022, .003], [.08, -.022, .003]], .031, M.gun, { bv: .003 }); // şarjör yuvası
  k.side([[.035, .034], [.1, .034], [.1, .05], [.035, .05]], .001, M.hole, { x: .0181, bv: 0, edge: 0 }); k.side([[.038, .036], [.097, .036], [.097, .048], [.038, .048]], .002, M.steel, { x: .0177, bv: .0005, edge: 0 });
  // el kundağı: yivli polimer
  k.side([[.165, .012, .01], [.165, .06, .008], [.30, .058, .012], [.305, .03, .008], [.285, .008, .014], [.18, .004, .01]], .044, M.poly, { bv: .011, seg: 5, edge: .2, holes: [slot(.19, .215, .05, .006), slot(.225, .25, .05, .006), slot(.26, .285, .05, .006)] });
  for (let i = 0; i < 9; i++) k.box(.0445, .014, .003, M.rubber, 0, .023, -.185 - i * .011, .001);
  // kurma kolu borusu + namlu + arpacık halkası
  k.turn([[.16, 0], [.16, .0105], [.335, .0105], [.34, .008], [.34, 0]], M.gun, 0, .07, 24); k.cyl(.0045, .03, M.black, -.02, .072, -.27, 'x', 14); k.cyl(.007, .012, M.rubber, -.037, .072, -.27, 'x', 16);
  k.turn([[.3, 0], [.3, .0095], [.345, .0095], [.348, .0125], [.362, .0125], [.365, .0085], [.4, .0085], [.402, .0065], [.402, .0045], [.38, .004], [.38, 0]], M.black, 0, B, 28);
  k.turn([[.326, .0128], [.326, .0165], [.34, .0165], [.34, .0128], [.326, .0128]], M.black, 0, .096, 32); k.box(.0028, .02, .004, M.black, 0, .089, -.333, .0004); k.box(.012, .02, .013, M.black, 0, .078, -.333, .002);
  // arka tamburlu gez
  k.box(.024, .01, .026, M.black, 0, .067, .042, .002); k.cyl(.0115, .02, M.black, 0, .08, .042, 'x', 24); k.cyl(.0035, .0204, M.hole, 0, .083, .042, 'x', 10);
  rail(k, -.02, .15, .062);
  // çekmeli dipçik
  for (const s of [-1, 1]) k.side([[-.31, .031], [-.06, .031], [-.06, .039], [-.31, .039]], .005, M.steel, { x: s * .0165, bv: .0015 });
  k.side([[-.3, .06, .006], [-.3, -.05, .01], [-.318, -.052, .006], [-.326, .058, .008]], .034, M.rubber, { bv: .006, seg: 4 }); k.box(.036, .02, .02, M.gun, 0, .035, .305, .004); k.side([[-.075, .018], [-.095, .022], [-.095, .056], [-.075, .06]], .036, M.black, { bv: .003 });
  k.cyl(.007, .037, M.black, 0, -.002, .012, 'x', 18); k.box(.0025, .004, .016, M.red, .0165, -.002, .012, .0004);
  grip(k); guard(k, .022, .08, -.043, -.01, M.poly, .011); trigger(k, .046, -.01); pins(k, [[-.055, .03, .003], [.07, .008, .003]], .0305);
  const g = k.done();
  const m = new Kit(); m.side([[.084, -.01], [.13, -.01], [.134, -.07, .07], [.158, -.17], [.115, -.182], [.09, -.09, .08]], .021, M.gun, { bv: .003 }); for (let i = 0; i < 2; i++) m.side([[.096 + i * .014, -.03], [.101 + i * .014, -.03], [.104 + i * .015, -.08, .06], [.124 + i * .016, -.165], [.118 + i * .016, -.167], [.099 + i * .015, -.08, .06]], .0224, M.gun, { bv: .001, seg: 1 }); m.side([[.112, -.177], [.162, -.165], [.163, -.172], [.113, -.185]], .0245, M.black, { bv: .0015 }); m.cyl(.0045, .03, M.brass, 0, -.008, -.106, 'z', 12); const mg = m.done(); g.add(mg);
  return { g, mag: mg, muzzle: [0, B, -.405], sight: [0, .096, .04], at: { muz: [B, .402, .0085], opt: [.0715, .06], grip: [.004, .245], mag: [-.02, .138, -.175, .023] } };
}

// ---------- Altıpatlar ----------
export function revolverBody() {
  const k = new Kit(), B = .05, C = .037;
  k.side([[-.03, .012, .006], [-.034, .04, .008], [-.02, .062, .008], [.082, .064], [.09, .064], [.09, .012], [.075, .006], [-.01, -.004, .008]], .021, M.steel, { bv: .004, seg: 4, holes: [[[.008, .0585], [.056, .0585], [.056, .0155], [.008, .0155]]] });
  // namlu + alt ağırlık + havalandırmalı sırt
  k.turn([[.088, 0], [.088, .0115], [.25, .0105], [.252, .009], [.252, .0055], [.235, .005], [.235, 0]], M.steel, 0, B, 32);
  k.side([[.088, .05], [.088, .02, .004], [.236, .02, .012], [.25, .036, .004], [.25, .05]], .018, M.steel, { bv: .006, seg: 5 }); k.side([[.1, .031], [.2, .031], [.2, .0325], [.1, .0325]], .0184, M.hole, { bv: 0, edge: 0 });
  k.side([[-.01, .062], [.25, .062], [.25, .068], [-.01, .0685]], .008, M.steel, { bv: .0012, holes: [] }); for (let i = 0; i < 4; i++) k.side([[.108 + i * .035, .0585], [.128 + i * .035, .0585], [.128 + i * .035, .063], [.108 + i * .035, .063]], .0084, M.hole, { bv: .0003, edge: 0, seg: 1 });
  k.side([[.222, .067], [.248, .067], [.246, .072], [.238, .079, .002], [.234, .079]], .0036, M.black, { bv: .0006 }); k.box(.0038, .004, .003, M.red, 0, .0765, -.2375, .0004); k.box(.014, .008, .012, M.black, 0, .0705, .003, .001); k.box(.004, .006, .013, M.hole, 0, .073, .003, 0);
  k.cyl(.0035, .1, M.bright, 0, .027, -.125, 'z', 14);
  // horoz, tetik, korkuluk, ceviz kabza
  k.side([[-.026, .036], [-.02, .054, .004], [-.032, .065, .006], [-.05, .0705, .002], [-.0525, .0665, .002], [-.041, .058, .006], [-.037, .036]], .0075, M.steel, { bv: .0015, seg: 3 }); for (let i = 0; i < 4; i++) k.box(.0078, .0006, .0012, M.hole, 0, .0687 + i * .0006, .0405 + i * .0026, 0);
  guard(k, .004, .062, -.032, .01, M.steel, .011); trigger(k, .032, .008);
  k.side([[.0, .004], [.012, -.026, .012], [.004, -.06, .02], [.002, -.1, .01], [-.052, -.094, .012], [-.034, -.045, .03], [-.031, -.008, .012], [-.03, .012, .004]], .027, M.wood, { bv: .0095, seg: 7, edge: 0 }); for (const s of [-1, 1]) k.cyl(.0042, .0015, M.brass, s * .0137, -.062, .02, 'x', 18);
  k.turn([[-.008, 0], [-.008, .0165], [-.003, .0212], [.0062, .0212], [.0062, 0]], M.steel, 0, C, 36); // fişek diplerini kapatan arka kalkan
  pins(k, [[.07, .012, .0025], [-.012, .02, .0025]], .0215);
  const g = k.done();
  // döner tambur
  const c = new Kit(), R = .021; c.turn([[-.023, 0], [-.023, R], [-.006, R], [-.006, 0]], M.steel, 0, 0, 48);
  const sh = new THREE.Shape(); for (let i = 0; i < 144; i++) { const t = i / 144 * 6.28319, f = ((t + .5236) % 1.0472) - .5236, D = .0262, q = .0078 ** 2 - (D * Math.sin(f)) ** 2; let r = R; if (q > 0) r = Math.min(R, D * Math.cos(f) - Math.sqrt(q)); const x = Math.sin(t + .5236) * r, y = Math.cos(t + .5236) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const fg = new THREE.ExtrudeGeometry(sh, { depth: .0275, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0012, bevelOffset: -.0012, bevelSegments: 2 }); fg.translate(0, 0, -.0215); c.put(fg, M.steel); // oluklu ön kısım
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; c.cyl(.0052, .0005, M.hole, Math.sin(a) * .0135, Math.cos(a) * .0135, -.0231, 'z', 16); }
  const cg = c.done(); cg.position.set(0, C, -.032); g.add(cg);
  return { g, drum: cg, muzzle: [0, B, -.262], sight: [0, .078, .01], at: { muz: [B, .252, .0105], opt: [.069, .05], grip: [.028, .175] } };
}

// ---------- Ağır makineli (şerit beslemeli) ----------
export function lmgBody() {
  const k = new Kit(), B = .046;
  k.side([[-.06, .004, .004], [-.06, .05, .006], [.24, .05], [.24, .008], [.1, -.012], [-.02, -.012]], .04, M.gun, { bv: .004, seg: 3 });
  k.side([[-.055, .05], [-.05, .072, .008], [.0, .08, .01], [.17, .08, .006], [.185, .066, .006], [.185, .05]], .044, M.gun, { bv: .005, seg: 4 }); for (let i = 0; i < 4; i++) k.box(.03, .002, .006, M.black, 0, .0805, -.03 - i * .014, .0006);
  rail(k, .075, .175, .0795);
  // namlu, soğutma gömleği, gaz borusu
  k.turn([[.22, 0], [.22, .0145], [.27, .0145], [.275, .0115], [.6, .0105], [.6, .013], [.605, .0145], [.655, .0145], [.66, .0125], [.66, .006], [.63, .005], [.63, 0]], M.black, 0, B, 30); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const g = new THREE.BoxGeometry(.004, .0012, .036); g.translate(0, .0142, 0); g.rotateZ(a); g.translate(0, B, -.63); k.put(g, M.hole); }
  const hs = []; for (let i = 0; i < 7; i++) hs.push(slot(.262 + i * .034, .286 + i * .034, .064, .008)); for (const s of [-1, 1]) k.side([[.245, .052], [.51, .052], [.51, .07, .004], [.245, .072, .004]], .004, M.black, { x: s * .017, bv: .0013, holes: hs }); k.side([[.245, .069], [.51, .067], [.51, .072], [.245, .074]], .034, M.black, { bv: .002 });
  k.turn([[.24, 0], [.24, .0085], [.545, .0085], [.55, .006], [.55, 0]], M.gun, 0, .015, 20); k.box(.012, .036, .018, M.black, 0, .03, -.545, .002);
  k.side([[.245, .03], [.25, -.006, .01], [.43, -.002, .012], [.44, .03]], .046, M.poly, { bv: .01, seg: 5, edge: .2 }); for (let i = 0; i < 8; i++) k.box(.0465, .012, .004, M.rubber, 0, .008, -.275 - i * .019, .001);
  k.side([[.575, .055], [.59, .055], [.588, .1, .002], [.58, .1, .002]], .005, M.black, { bv: .0008 }); k.side([[.565, .05], [.6, .05], [.6, .06], [.565, .06]], .02, M.black, { bv: .002 }); k.box(.026, .014, .016, M.black, 0, .087, .03, .002); k.box(.012, .02, .006, M.black, 0, .097, .034, .001);
  // taşıma kolu
  k.side([[.2, .06], [.215, .066], [.21, .115, .01], [.32, .122, .012], [.32, .11, .008], [.223, .103, .008], [.228, .062]], .011, M.black, { x: -.026, bv: .002 }); k.cyl(.0105, .085, M.poly, -.026, .116, -.268, 'z', 16);
  // katlı çatal ayak
  for (const s of [-1, 1]) { k.turn([[.3, 0], [.3, .007], [.325, .007], [.33, .0052], [.52, .0052], [.522, .008], [.535, .008], [.535, 0]], M.black, s * .026, -.012, 14); } k.box(.06, .014, .022, M.black, 0, -.002, -.53, .003);
  // dipçik, kabza
  k.side([[-.058, .048, .004], [-.058, .006, .004], [-.13, -.012, .02], [-.25, -.068, .012], [-.31, -.074, .006], [-.314, .05, .008], [-.2, .056, .03]], .036, M.poly, { bv: .009, seg: 5, holes: [{ pts: [[-.15, .024], [-.245, -.03], [-.262, -.03], [-.262, .024]], r: .01 }] }); k.side([[-.308, .054, .004], [-.308, -.078, .004], [-.324, -.076, .008], [-.33, .05, .008]], .039, M.rubber, { bv: .005, seg: 3 });
  grip(k); guard(k, .022, .09, -.045, -.011, M.gun, .011); trigger(k, .05, -.011); k.cyl(.004, .03, M.steel, .032, .03, -.12, 'x', 12); k.box(.012, .022, .014, M.black, .048, .03, -.12, .003); pins(k, [[.2, .02, .004], [-.045, .02, .004], [.06, .002, .003]], .0408);
  // fişek yolu
  k.box(.05, .008, .07, M.black, -.03, .046, -.125, .002);
  const g = k.done();
  // mermi kutusu + şerit
  const m = new Kit(); m.box(.085, .115, .125, M.od, -.012, -.072, -.135, .006); m.box(.088, .01, .128, M.black, -.012, -.013, -.135, .002); for (let i = 0; i < 4; i++) m.box(.0865, .08, .005, M.od, -.012, -.075, -.09 - i * .03, .002); m.box(.012, .03, .03, M.black, -.056, -.03, -.135, .002); m.box(.03, .0015, .05, M.mark, -.012, -.05, -.0715, 0);
  for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 2.1, x = -.052 - Math.sin(a) * .018 + t * .034, y = -.012 + t * .064 + Math.sin(t * 3.14) * .008; const br = new THREE.CylinderGeometry(.0046, .0046, .044, 12); br.rotateX(Math.PI / 2); br.translate(x, y, -.125); m.put(br, M.brass); const tp = new THREE.ConeGeometry(.0042, .017, 12); tp.rotateX(-Math.PI / 2); tp.translate(x, y, -.155); m.put(tp, M.steel); m.box(.011, .004, .008, M.black, x, y + .003, -.118, .0008); }
  const mg = m.done(); g.add(mg);
  return { g, mag: mg, muzzle: [0, B, -.665], sight: [0, .105, .03], at: { muz: [B, .66, .0145], opt: [.0885, .125], grip: [-.008, .37], box: 1 } };
}

// ---------- Roketatar ----------
export function rocketBody() {
  const k = new Kit(), Y = .06;
  k.turn([[-.5, .04], [-.5, .052], [-.49, .053], [-.4, .036], [-.36, .0265], [-.33, .026], [.36, .026], [.365, .029], [.385, .029], [.385, .021], [.3, .0205], [-.33, .0205], [-.4, .031], [-.5, .046]], M.od, 0, Y, 36);
  k.turn([[-.22, .0262], [-.22, .034], [-.21, .037], [.06, .037], [.07, .034], [.07, .0262]], M.wood, 0, Y, 32); for (const u of [-.225, -.07, .072]) k.turn([[u - .006, .036], [u - .006, .039], [u + .006, .039], [u + .006, .036]], M.black, 0, Y, 32);
  for (const u of [.12, .2, .3]) k.turn([[u - .005, .026], [u - .005, .0285], [u + .005, .0285], [u + .005, .026]], M.black, 0, Y, 32);
  k.side([[-.03, .036], [-.02, .012, .006], [.07, .012, .006], [.085, .036]], .024, M.gun, { bv: .003 }); grip(k, M.wood); guard(k, .02, .08, -.032, .013, M.gun, .011); trigger(k, .046, .013); k.side([[-.03, .03], [-.05, .04], [-.044, .046], [-.024, .038]], .008, M.steel, { bv: .001 });
  k.side([[.168, .034], [.172, -.05, .008], [.198, -.054, .008], [.21, .034]], .026, M.wood, { bv: .009, seg: 5, edge: 0 }); // ön kabza
  // demir nişangâh + optik kutu
  k.side([[.25, .086], [.262, .086], [.26, .13, .002], [.253, .13, .002]], .004, M.black, { bv: .0008 }); k.side([[.02, .086], [.034, .086], [.032, .122, .002], [.022, .122, .002]], .014, M.black, { bv: .001 });
  k.box(.03, .045, .07, M.black, -.045, .1, .01, .005); k.turn([[-.075, 0], [-.075, .013], [-.07, .016], [-.03, .016], [.05, .013], [.055, .0165], [.085, .0165], [.085, 0]], M.black, -.045, .13, 28); k.box(.018, .014, .03, M.black, -.034, .075, 0, .002);
  k.box(.002, .012, .075, M.mark, .0265, .063, -.13 - .11, 0); k.box(.0022, .004, .075, M.red, .0266, .054, -.13 - .11, 0);
  const g = k.done();
  const r = new Kit(); r.turn([[.36, 0], [.36, .0195], [.4, .0195], [.415, .032], [.44, .0425], [.5, .0425], [.56, .032], [.62, .012], [.64, .0055], [.655, .0055], [.66, 0]], M.od, 0, Y, 36); r.turn([[.452, .0424], [.452, .0432], [.462, .0432], [.462, .0424]], M.brass, 0, Y, 36); r.turn([[.62, .012], [.62, .0128], [.638, .0075], [.655, .0062], [.66, 0]], M.bright, 0, Y, 24); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; const f = new THREE.BoxGeometry(.0015, .018, .03); f.translate(0, .026, 0); f.rotateZ(a); f.translate(0, Y, -.385); r.put(f, M.steel); }
  const rg = r.done(); g.add(rg); const l = new THREE.Mesh(new THREE.CircleGeometry(.0125, 28), M.lens); l.position.set(-.045, .13, .0755); g.add(l);
  return { g, rocket: rg, muzzle: [0, Y, -.4], sight: [0, .125, 0], at: { magR: 1 } };
}

// ---------- Takılabilir parçalar ----------
export const AT = { // eski silahların bağlantı noktaları: muz [y,u,r], opt [y,u], grip [y,u], mag [üstY, u0, altY, genişlik]
  tabanca: { muz: [.036, .143, .008], optS: [.052, .005], grip: [.0, .108], mag: null, pmag: 1 },
  tufek: { muz: [.042, .623, .0112], opt: [.0715, .11], grip: [.0125, .36], mag: [-.04, .15, -.185, .026] },
  pompali: { muz: [.052, .735, .0108], opt: [.068, .09], tube: [.024, .552], grip: null, side: [.03, .06] },
  keskin: { muz: [.046, .806, .0125], grip: [-.006, .3], mag: [-.02, .117, -.071, .027] },
};
const TAPE = new THREE.MeshStandardMaterial({ color: 0xc8501c, roughness: .8, vertexColors: true });
const lensM = () => new THREE.MeshPhysicalMaterial({ color: 0x9fd0de, transparent: true, opacity: .2, roughness: .02, metalness: .3, depthWrite: false });
const dotM = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), greenM = new THREE.MeshBasicMaterial({ color: 0x35ff6a, transparent: true, opacity: .9 });
function suppressor(y, u, r, big) { const k = new Kit(), R = big ? .021 : .0165, L = big ? .2 : .155; k.turn([[u - .02, r * .9], [u - .02, r + .003], [u - .004, r + .003], [u, R * .92], [u + .004, R], [u + L - .004, R], [u + L, R * .92], [u + L, .0055], [u + L - .02, .005], [u + L - .02, 0]], M.black, 0, y, 32); for (let i = 0; i < 3; i++) k.turn([[u + .02 + i * .008, R], [u + .02 + i * .008, R + .0008], [u + .024 + i * .008, R + .0008], [u + .024 + i * .008, R]], M.gun, 0, y, 32); return [k.done(), L]; }
function comp(y, u, r) { const k = new Kit(), R = r + .005; k.turn([[u - .012, r * .9], [u - .012, R], [u + .05, R], [u + .055, R - .002], [u + .055, .0055], [u + .04, .005], [u + .04, 0]], M.gun, 0, y, 24, .4); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(.0012, R * .95, .008, M.hole, s * (R - .0003), y, -(u + .008 + i * .014), 0); for (let i = 0; i < 3; i++) k.box(.01, .0012, .006, M.hole, 0, y + R - .0003, -(u + .008 + i * .014), 0); return [k.done(), .055]; }
function longBarrel(y, u, r) { const k = new Kit(), L = .11; k.turn([[u - .02, 0], [u - .02, r + .0018], [u, r + .0018], [u + .004, r * .92], [u + L - .02, r * .86], [u + L - .018, r + .001], [u + L, r + .001], [u + L, .0052], [u + L - .015, .0048], [u + L - .015, 0]], M.steel, 0, y, 28); return [k.done(), L]; }
function redDot(y, u) { const k = new Kit(); k.box(.026, .008, .04, M.black, 0, y + .004, -u, .0015); k.side([[u - .018, y + .008], [u - .018, y + .016, .003], [u + .004, y + .02, .004], [u + .02, y + .018, .004], [u + .02, y + .008]], .028, M.black, { bv: .002 }); for (const s of [-1, 1]) k.side([[u + .004, y + .016], [u + .004, y + .044, .004], [u + .013, y + .044, .004], [u + .016, y + .016]], .003, M.black, { x: s * .0125, bv: .0006 }); k.side([[u + .004, y + .0425], [u + .013, y + .0425], [u + .013, y + .0455], [u + .004, y + .0455]], .028, M.black, { bv: .001 }); const g = k.done(); const l = new THREE.Mesh(new THREE.PlaneGeometry(.0225, .025), lensM()); l.position.set(0, y + .0305, -(u + .009)); l.material.side = 2; g.add(l); const d = new THREE.Mesh(new THREE.CircleGeometry(.0011, 14), dotM); d.position.set(0, y + .031, -(u + .0085)); g.add(d); return [g, y + .031]; }
function holo(y, u) { const k = new Kit(); k.box(.03, .009, .085, M.black, 0, y + .0045, -u, .002); k.side([[u - .042, y + .008], [u - .042, y + .024, .004], [u - .004, y + .024, .003], [u + .002, y + .016], [u + .042, y + .016], [u + .042, y + .008]], .033, M.gun, { bv: .003, seg: 3 }); for (const s of [-1, 1]) k.side([[u - .002, y + .014], [u - .002, y + .052, .006], [u + .034, y + .052, .008], [u + .042, y + .014]], .0036, M.black, { x: s * .0165, bv: .001, holes: [{ pts: [[u + .008, y + .024], [u + .008, y + .044], [u + .028, y + .044], [u + .032, y + .024]], r: .003 }] }); k.side([[u - .002, y + .05], [u + .034, y + .05], [u + .034, y + .0545], [u - .002, y + .0545]], .036, M.black, { bv: .0015 }); k.cyl(.005, .006, M.black, .018, y + .016, -(u - .03), 'x', 14); const g = k.done(); const l = new THREE.Mesh(new THREE.PlaneGeometry(.031, .034), lensM()); l.position.set(0, y + .034, -(u + .012)); l.material.side = 2; g.add(l); const r = new THREE.Mesh(new THREE.RingGeometry(.0058, .0066, 32), dotM), d = new THREE.Mesh(new THREE.CircleGeometry(.0009, 12), dotM); for (const m of [r, d]) { m.position.set(0, y + .035, -(u + .0115)); g.add(m); } return [g, y + .035]; }
function scope(y, u) { const k = new Kit(), S = y + .036; for (const q of [-.03, .03]) { k.box(.022, .018, .016, M.gun, 0, y + .01, -(u + q), .002); k.turn([[u + q - .008, .0125], [u + q - .008, .0165], [u + q + .008, .0165], [u + q + .008, .0125]], M.gun, 0, S, 28); } k.turn([[u - .085, 0], [u - .085, .0155], [u - .08, .018], [u - .05, .018], [u - .045, .0135], [u + .05, .0135], [u + .07, .0195], [u + .115, .0205], [u + .118, .0205], [u + .118, .018], [u + .108, .0175], [u + .108, 0]], M.black, 0, S, 36); k.cyl(.009, .014, M.black, 0, S + .018, -u, 'y', 20); k.cyl(.009, .014, M.black, .018, S, -u, 'x', 20); const g = k.done(); const a = new THREE.Mesh(new THREE.CircleGeometry(.0177, 28), M.lens); a.position.set(0, S, -(u + .109)); a.rotation.y = Math.PI; g.add(a); const b = new THREE.Mesh(new THREE.CircleGeometry(.0152, 28), M.lens); b.position.set(0, S, -(u - .0857)); g.add(b); return [g, S]; }
function vgrip(y, u) { const k = new Kit(); k.box(.03, .009, .05, M.black, 0, y - .0045, -u, .002); k.side([[u - .014, y - .008], [u - .013, y - .085, .008], [u + .013, y - .085, .008], [u + .015, y - .008]], .027, M.poly, { bv: .009, seg: 5 }); for (let i = 0; i < 7; i++) k.box(.0275, .0025, .02, M.rubber, 0, y - .024 - i * .008, -u, .0008); return k.done(); }
function laser(y, u, len = 7) { const k = new Kit(); k.box(.026, .018, .06, M.black, 0, y - .01, -u, .003); k.cyl(.006, .004, M.steel, 0, y - .01, -(u + .031), 'z', 18); k.cyl(.0035, .0042, M.hole, 0, y - .01, -(u + .0312), 'z', 14); k.box(.0264, .003, .02, TAPE, 0, y - .006, -(u - .01), .0005); const g = k.done(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.0011, .0011, len, 6), new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); b.rotation.x = Math.PI / 2; b.position.set(0, y - .01, -(u + .032 + len / 2)); b.name = 'isin'; g.add(b); const d = new THREE.Mesh(new THREE.CircleGeometry(.0034, 14), dotM); d.position.set(0, y - .01, -(u + .0335)); d.rotation.y = Math.PI; g.add(d); return g; }
// cfg: {mag,muz,opt,grip}; b: gövde kaydı. Namlu ucunu da ileri taşır.
export function attach(b, k, cfg) {
  const a = b.at || AT[k] || {}; b.muz0 = b.muz0 || b.muzzle; let mz = b.muz0;
  const add = (o, p = b.g) => { o.traverse(m => { m.userData.ek = 1; }); p.add(o); };
  if (cfg.muz && a.muz) { const [y, u, r] = a.muz; const [g, L] = cfg.muz === 'susturucu' ? suppressor(y, u, r, k === 'pompali' || k === 'keskin' || k === 'makineli') : cfg.muz === 'kompansator' ? comp(y, u, r) : longBarrel(y, u, r); add(g, b.slide && cfg.muz === 'uzun' ? b.slide : b.g); mz = [0, y, -(u + L)]; }
  if (cfg.opt) { const p = a.opt || a.optS; if (p) { const [g, S] = (cfg.opt === 'nokta' ? redDot : cfg.opt === 'holo' ? holo : scope)(...p); if (a.optS && cfg.opt === 'holo') g.scale.setScalar(1); add(g, a.optS && b.slide ? b.slide : b.g); b.sight = [0, S, -p[1] + .05]; } }
  if (cfg.grip && a.grip) { add(cfg.grip === 'kabza' ? vgrip(...a.grip) : laser(...a.grip)); }
  if (cfg.grip === 'lazer' && a.side) { const g = laser(0, 0); g.rotation.z = 1.5708; g.position.set(.018, a.side[0], -a.side[1] - .12); add(g); }
  if (cfg.mag) { const ext = cfg.mag !== 'hizli', q = cfg.mag !== 'uzun';
    if (a.mag && b.mag) { const [ty, u, by, w] = a.mag; if (ext) { b.mag.children.forEach(m => { m.scale.y = 1.38; m.position.y = -ty * .38; }); } const yb = ext ? ty + (by - ty) * 1.38 : by; if (q) { const K = new Kit(); K.side([[u - .032, yb + .012], [u - .03, yb - .012, .006], [u - .012, yb - .034, .01], [u + .012, yb - .034, .01], [u + .03, yb - .008, .006], [u + .032, yb + .016]], w * .9, TAPE, { bv: .003, holes: [{ pts: [[u - .014, yb - .009], [u - .008, yb - .026], [u + .008, yb - .026], [u + .014, yb - .007]], r: .005 }] }); add(K.done(), b.mag); } }
    else if (a.pmag && b.mag) { const K = new Kit(); if (ext) { K.side([[.007, -.1], [-.05, -.092], [-.064, -.152], [-.006, -.162]], .0215, M.gun, { bv: .002 }); K.side([[-.003, -.158], [-.066, -.148], [-.068, -.156], [-.005, -.167]], .029, M.black, { bv: .0025 }); } if (q) { const y = ext ? -.16 : -.1; K.side([[.004 + (ext ? -.012 : 0), y], [-.052 + (ext ? -.012 : 0), y + .01], [-.056 + (ext ? -.012 : 0), y - .012, .006], [-.01, y - .024, .008]], .031, TAPE, { bv: .003 }); } add(K.done(), b.mag); }
    else if (a.tube) { const [y, u] = a.tube, K = new Kit(); if (ext) { K.turn([[u - .01, 0], [u - .01, .0125], [u + .15, .0125], [u + .152, .014], [u + .168, .014], [u + .172, .009], [u + .172, 0]], M.black, 0, y, 28); K.side([[u + .14, y], [u + .155, y], [u + .155, .052], [u + .14, .052]], .008, M.black, { bv: .001 }); } if (q) { K.box(.012, .03, .15, M.black, -.024, .035, -.085, .002); for (let i = 0; i < 5; i++) { K.cyl(.0098, .05, i % 2 ? M.red : TAPE, -.034, .038, -.03 - i * .027, 'y', 16); K.cyl(.0102, .012, M.brass, -.034, .013, -.03 - i * .027, 'y', 16); } } add(K.done()); }
    else if (a.dr && b.mag) { const [y, u, R] = a.dr; if (ext) { const o = b.mag.children[0]; o.scale.set(1.16, 1.16, 1.35); o.position.y = y - R * .16; } if (q) { const K = new Kit(), rr = ext ? R * 1.16 : R, yy = ext ? y - R * .16 : y; K.turn([[u - .008, rr - .002], [u - .008, rr + .0045], [u + .008, rr + .0045], [u + .008, rr - .002]], TAPE, 0, yy, 40); K.side([[u - .012, yy - rr], [u - .01, yy - rr - .022, .006], [u + .01, yy - rr - .022, .006], [u + .012, yy - rr]], .022, TAPE, { bv: .002, holes: [{ pts: [[u - .005, yy - rr - .006], [u - .005, yy - rr - .016], [u + .005, yy - rr - .016], [u + .005, yy - rr - .006]], r: .003 }] }); add(K.done(), b.mag); } }
    else if (a.box && b.mag) { if (ext) { const K = new Kit(); K.box(.088, .05, .128, M.od, -.012, -.153, -.135, .006); K.box(.09, .006, .13, M.black, -.012, -.128, -.135, .002); add(K.done(), b.mag); } if (q) { const K = new Kit(); K.box(.014, .012, .09, TAPE, -.062, -.06, -.135, .003); K.box(.087, .006, .126, TAPE, -.012, -.1, -.135, .001); add(K.done(), b.mag); } }
    else if (b.drum && q) { const K = new Kit(); K.turn([[-.034, 0], [-.034, .012], [-.026, .0175], [-.024, .0175], [-.024, 0]], TAPE, 0, 0, 24); add(K.done(), b.drum); }
    else if (a.magR) { const K = new Kit(); if (ext) { K.turn([[-.18, 0], [-.18, .0195], [-.14, .0195], [-.125, .032], [-.1, .0425], [-.04, .0425], [.02, .032], [.08, .012], [.1, .0055], [.115, 0]], M.od, .068, .006, 28); K.box(.012, .05, .03, M.black, .04, .03, .06, .003); K.box(.012, .05, .03, M.black, .04, .03, -.04, .003); } if (q) K.turn([[.33, .0265], [.33, .0325], [.35, .0325], [.35, .0265]], TAPE, 0, .06, 32); add(K.done()); }
  }
  b.muzzle = new THREE.Vector3(...mz); return b;
}

// ---------- Kaplamalar ----------
function camo(cols, seed = 3, blobs = 60) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = cols[0]; x.fillRect(0, 0, n, n); for (let i = 0; i < blobs; i++) { x.fillStyle = cols[1 + i % (cols.length - 1)]; const px = R() * n, py = R() * n, r = 10 + R() * 24, ph = R() * 6; for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { x.beginPath(); for (let j = 0; j < 12; j++) { const t = j / 12 * 6.283, q = r * (.6 + .4 * Math.sin(t * 3 + ph)); x.lineTo(px + a + Math.cos(t) * q * 1.7, py + b + Math.sin(t) * q); } x.fill(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1.1, 1.1); return t; }
function digi(cols, seed = 5) { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = cols[0]; x.fillRect(0, 0, n, n); for (let i = 0; i < 240; i++) { x.fillStyle = cols[1 + (R() * (cols.length - 1) | 0)]; const w = 4 * (1 + (R() * 4 | 0)), h = 4 * (1 + (R() * 2 | 0)); x.fillRect((R() * 32 | 0) * 4, (R() * 32 | 0) * 4, w, h); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
function lava() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#160d0b'; x.fillRect(0, 0, n, n); let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [w, cl] of [[7, 'rgba(180,30,0,.35)'], [3, '#ff5a10'], [1.2, '#ffd070']]) { s = 9; x.strokeStyle = cl; x.lineWidth = w; for (let i = 0; i < 26; i++) { let px = R() * n, py = R() * n, a = R() * 6; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { a += (R() - .5) * 1.6; px += Math.cos(a) * 16; py += Math.sin(a) * 16; x.lineTo(px, py); } x.stroke(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
const SK = {
  col: { map: () => camo(['#b59a6c', '#8c6f45', '#cdb88b', '#6e5535']), rough: .75, metal: .05 }, orman: { map: () => camo(['#4b5a34', '#2c3520', '#7a7148', '#1d2017']), rough: .75, metal: .05 },
  kar: { map: () => camo(['#e4e8ea', '#b3bcc2', '#8b969e', '#f8fafb']), rough: .6, metal: .05 }, sehir: { map: () => digi(['#5a6168', '#2e3338', '#8b949c', '#1a1d20']), rough: .65, metal: .1 },
  kizil: { color: 0xa01414, rough: .3, metal: .75 }, altin: { color: 0xe0a326, rough: .2, metal: 1 }, lav: { map: lava, glow: 1, rough: .55, metal: .2 },
};
const skM = {};
export function paint(g, id) { if (!id || !SK[id]) return; const d = SK[id]; const tx = d.map ? (d.t || (d.t = d.map())) : null;
  g.traverse(m => { if (!m.isMesh || ![M.gun, M.poly, M.od, M.fde, M.wood, M.steel].includes(m.material)) return; if (m.material === M.steel && id !== 'altin') return; const key = id + m.material.uuid; if (!skM[key]) { const s = skM[key] = m.material.clone(); s.map = tx; s.color.setHex(d.color || 0xffffff); s.roughness = d.rough; s.metalness = d.metal; s.roughnessMap = null; if (d.glow) { s.emissive.setHex(0xffffff); s.emissiveMap = tx; s.emissiveIntensity = .7; } } m.material = skM[key]; }); }
