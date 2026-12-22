// Son Siper - kameradaki kişiyi görünüşünden tanıma. Tek ortalama renk yerine gövde üstü, gövde altı ve bacakların
// renk dağılımı karşılaştırılır; ikinci bir algılayıcı da görülenin gerçekten insan olup olmadığını denetler (askıdaki palto elenir).
const HB = 12, SB = 3, GB = 6, NB = HB * SB + GB; // renkli: ton x canlılık, renksiz: açıklık
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
const RW = 24, RH = 24;

// tek bölgenin yumuşak histogramı (karekökü alınmış, uzunluğu 1)
function hist(src, r, vw, vh, gain = 1) {
  const x0 = Math.max(0, r.x0), y0 = Math.max(0, r.y0), x1 = Math.min(vw, r.x1), y1 = Math.min(vh, r.y1);
  if (x1 - x0 < 5 || y1 - y0 < 5 || (x1 - x0) * (y1 - y0) < .45 * (r.x1 - r.x0) * (r.y1 - r.y0)) return null; // çoğu kadraj dışında
  if (cv.width !== RW) { cv.width = RW; cv.height = RH; }
  cx.drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, RW, RH);
  const d = cx.getImageData(0, 0, RW, RH).data, h = new Float32Array(NB);
  for (let i = 0; i < d.length; i += 4) {
    const R = Math.min(255, d[i] * gain), G = Math.min(255, d[i + 1] * gain), B = Math.min(255, d[i + 2] * gain), mx = Math.max(R, G, B), mn = Math.min(R, G, B), c = mx - mn, v = mx / 255, s = mx ? c / mx : 0;
    const col = Math.max(0, Math.min(1, (s - .14) / .16)) * Math.max(0, Math.min(1, (v - .1) / .12)); // ne kadar "renkli"
    if (col < 1) { const g = Math.min(GB - 1.001, Math.pow(v, .8) * (GB - 1)), a = g | 0, f = g - a; h[HB * SB + a] += (1 - col) * (1 - f); h[HB * SB + a + 1] += (1 - col) * f; }
    if (col > 0) {
      let u = mx === R ? ((G - B) / c) % 6 : mx === G ? (B - R) / c + 2 : (R - G) / c + 4; u = ((u + 6) % 6) / 6 * HB;
      const a = Math.floor(u) % HB, f = u - Math.floor(u), b = (a + 1) % HB, sg = Math.min(SB - 1.001, Math.max(0, (s - .2) / .3)), p = sg | 0, q = sg - p;
      h[a * SB + p] += col * (1 - f) * (1 - q); h[a * SB + p + 1] += col * (1 - f) * q; h[b * SB + p] += col * f * (1 - q); h[b * SB + p + 1] += col * f * q;
    }
  }
  let t = 0; for (const v of h) t += v; for (let i = 0; i < NB; i++) h[i] = Math.sqrt(h[i] / t); return h;
}
// bölgeler: poz noktalarından (omuz, kalça, diz)
export function regions(g) {
  const t = g.core; if (!t) return null; const w = t.x1 - t.x0, h = t.y1 - t.y0, m = w * .14;
  const o = [{ x0: t.x0 + m, x1: t.x1 - m, y0: t.y0 + h * .1, y1: t.y0 + h * .52 }, { x0: t.x0 + m, x1: t.x1 - m, y0: t.y0 + h * .52, y1: t.y0 + h * .95 }];
  if (g.legs) o.push(g.legs); return o;
}
// kişi tanımı: [üst, alt, bacak]; görünmeyen bölge null
export function desc(src, regs, vw, vh, gain) { if (!regs) return null; const d = [0, 1, 2].map(i => regs[i] ? hist(src, regs[i], vw, vh, gain) : null); return d[0] ? d : null; }
export const GAINS = [.58, .77, 1, 1.35]; // kayıtta aynı kare farklı ışıklarda da saklanır (loş oda, pencere önü)
const W = [1, .8, .8], dot = (a, b) => { let s = 0; for (let i = 0; i < NB; i++) s += a[i] * b[i]; return s; };
export function sim(a, b) { let s = 0, w = 0; for (let i = 0; i < 3; i++) if (a[i] && b[i]) { s += W[i] * dot(a[i], b[i]); w += W[i]; } return w ? s / w : 0; }
// kayıtlı örneklerin en benzer üçünün ortalaması
export function score(d, l) { if (!l || !l.length) return 0; const s = l.map(x => sim(d, x)).sort((a, b) => b - a).slice(0, 3); return s.reduce((a, b) => a + b, 0) / s.length; }
// ağdan göndermek için sıkıştırma (0-255)
export const pack = l => l.map(d => d.map(h => h ? btoa(String.fromCharCode(...Array.from(h, v => Math.round(v * 255)))) : 0));
export function unpack(l) {
  if (!Array.isArray(l) || l.length > 64) return null; const o = [];
  for (const d of l) { if (!Array.isArray(d) || d.length !== 3) return null; o.push(d.map(s => { if (typeof s !== 'string' || s.length > 80) return null; let b; try { b = atob(s); } catch (e) { return null; } if (b.length !== NB) return null; return Float32Array.from(b, c => c.charCodeAt(0) / 255); })); if (!o[o.length - 1][0]) return null; }
  return o;
}

// ---------- İnsan mı? ----------
let det = null, detP = null; const dc = document.createElement('canvas'), dx = dc.getContext('2d');
export function loadDet(OD, fs) {
  if (det) return Promise.resolve(det); if (detP) return detP;
  const mk = d => OD.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL('mp/insan.tflite', location.href).href, delegate: d }, runningMode: 'IMAGE', scoreThreshold: .1, maxResults: 5, categoryAllowlist: ['person'] });
  return detP = mk('CPU').then(d => det = d).catch(e => { console.warn('insan', e); detP = null; return null; });
}
export const hasDet = () => !!det;
// kişinin çevresini büyütüp sorar: 0..1 (algılayıcı yoksa null)
export function human(src, b, vw, vh) {
  if (!det) return null; const w = b.x1 - b.x0, h = b.y1 - b.y0, s = Math.min(Math.max(w, h) * 1.35, Math.max(vw, vh)), x = (b.x0 + b.x1) / 2 - s / 2, y = (b.y0 + b.y1) / 2 - s / 2;
  if (dc.width !== 320) dc.width = dc.height = 320; dx.fillStyle = '#777'; dx.fillRect(0, 0, 320, 320); const X0 = Math.max(0, x), Y0 = Math.max(0, y), X1 = Math.min(vw, x + s), Y1 = Math.min(vh, y + s), k = 320 / s;
  dx.drawImage(src, X0, Y0, X1 - X0, Y1 - Y0, (X0 - x) * k, (Y0 - y) * k, (X1 - X0) * k, (Y1 - Y0) * k);
  let r; try { r = det.detect(dc); } catch (e) { return null; }
  const B = { x0: (b.x0 - x) * k, y0: (b.y0 - y) * k, x1: (b.x1 - x) * k, y1: (b.y1 - y) * k }; let m = 0;
  for (const o of r.detections) { const q = o.boundingBox, ix = Math.min(B.x1, q.originX + q.width) - Math.max(B.x0, q.originX), iy = Math.min(B.y1, q.originY + q.height) - Math.max(B.y0, q.originY); if (ix <= 0 || iy <= 0) continue; const i = ix * iy, u = (B.x1 - B.x0) * (B.y1 - B.y0) + q.width * q.height - i; if (i / u > .3) m = Math.max(m, o.categories[0].score); }
  return m;
}
// görüntünün ortasında tek başına duran, pozun kaçırdığı kişiyi arar
export function find(src, vw, vh) {
  if (!det) return null; const s = Math.min(vw, vh), x = (vw - s) / 2, y = (vh - s) / 2, k = 320 / s; if (dc.width !== 320) dc.width = dc.height = 320; dx.drawImage(src, x, y, s, s, 0, 0, 320, 320);
  let r; try { r = det.detect(dc); } catch (e) { return null; } let m = null, best = .5;
  for (const o of r.detections) { const q = o.boundingBox, c = o.categories[0].score; if (c > best && q.height > q.width * 1.35 && q.height > 26) { best = c; m = { x0: x + q.originX / k, y0: y + q.originY / k, x1: x + (q.originX + q.width) / k, y1: y + (q.originY + q.height) / k }; } }
  return m;
}
