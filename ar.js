// Konumla vuruş (WebXR, Chrome + ARCore): herkes aynı noktadan aynı duvara bakıp hizalanır, sonra her telefon kendi yerini yollar.
// Kimse kamerada tanınmaz: nişan hattında kimin telefonu varsa o vurulur.
let session = null, ref = null, gl = null, me = null, proj = null, viewInv = null, origin = null, queue = null;
const native = window.requestAnimationFrame.bind(window);
// AR açıkken tarayıcının kare döngüsü durabilir: oyunun döngülerini AR karelerinden sürüyoruz
window.requestAnimationFrame = cb => { if (queue) { queue.push(cb); return 0; } return native(cb); };
const flush = t => { const q = queue; if (!q) return; queue = []; for (const f of q) try { f(t); } catch (e) { console.error(e); } };
const release = () => { const q = queue || []; queue = null; for (const f of q) native(f); };

export const active = () => !!session;
export const aligned = () => !!(session && origin);
export async function supported() { try { return !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch (e) { return false; } }
export async function start(onFrame, onEnd) {
  if (session) return true;
  queue = [];
  try {
    const s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'dom-overlay'], domOverlay: { root: document.body } });
    const c = document.createElement('canvas'); gl = c.getContext('webgl', { xrCompatible: true }); if (gl.makeXRCompatible) await gl.makeXRCompatible();
    s.updateRenderState({ baseLayer: new XRWebGLLayer(s, gl) }); ref = await s.requestReferenceSpace('local-floor');
    session = s; origin = null; me = null; document.documentElement.classList.add('xr');
    s.addEventListener('end', () => { session = null; origin = null; me = null; document.documentElement.classList.remove('xr'); release(); onEnd && onEnd(); });
    const frame = (t, f) => {
      if (session !== s) return; s.requestAnimationFrame(frame);
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.renderState.baseLayer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const p = f.getViewerPose(ref);
      if (p) { const o = p.transform.position, q = p.transform.orientation; me = { x: o.x, y: o.y, z: o.z, // bakış yönü = -Z ekseni
          fx: -2 * (q.x * q.z + q.w * q.y), fy: -2 * (q.y * q.z - q.w * q.x), fz: -(1 - 2 * (q.x * q.x + q.y * q.y)) };
        proj = p.views[0].projectionMatrix; viewInv = p.views[0].transform.inverse.matrix; }
      flush(t); onFrame && onFrame();
    };
    s.requestAnimationFrame(frame); return true;
  } catch (e) { console.warn(e); release(); session = null; return false; }
}
export function stop() { if (session) session.end().catch(() => { }); }
// başlangıç noktası: durduğun yer ve baktığın yön
export function align() { if (!session || !me) return false; const l = Math.hypot(me.fx, me.fz); if (l < .3) return false; origin = { x: me.x, z: me.z, s: -me.fx / l, c: -me.fz / l }; return true; }
export const unalign = () => { origin = null; };
const toShared = (x, z) => [x * origin.c - z * origin.s, x * origin.s + z * origin.c];
const toLocal = (x, z) => [x * origin.c + z * origin.s + origin.x, -x * origin.s + z * origin.c + origin.z];
// ortak koordinatta telefonumun yeri ve baktığı yön (yatay)
export function pose() {
  if (!aligned() || !me) return null; const [x, z] = toShared(me.x - origin.x, me.z - origin.z), [fx, fz] = toShared(me.fx, me.fz);
  return { x: +x.toFixed(2), y: +me.y.toFixed(2), z: +z.toFixed(2), fx: +fx.toFixed(2), fz: +fz.toFixed(2) };
}
// oyuncunun gövdesi telefonun ~25 cm gerisinde, yerden başının üstüne uzanan bir silindir
function bodyOf(q) { const l = Math.hypot(q.fx, q.fz) || 1; return { x: q.x - q.fx / l * .25, z: q.z - q.fz / l * .25, top: Math.max(1.55, Math.min(2.05, q.y + .4)) }; }
// nişan hattı kime değiyor: {dist, head} ya da null. wide: pompalı gibi dağılan silahlar
export function hit(q, wide) {
  const m = pose(); if (!m) return null; const [fx, fz] = toShared(me.fx, me.fz), h2 = fx * fx + fz * fz; if (h2 < .1) return null;
  const b = bodyOf(q), t = ((b.x - m.x) * fx + (b.z - m.z) * fz) / h2; if (t < .4) return null;
  const off = Math.hypot(m.x + fx * t - b.x, m.z + fz * t - b.z), y = m.y + me.fy * t, dist = t * Math.sqrt(h2);
  const r = (.32 + Math.min(.45, dist * .025)) * (wide ? 1.6 : 1); // uzaklaştıkça konum kayması için biraz pay
  if (off > r || y < -.1 || y > b.top + .15 + dist * .02) return null;
  return { dist, off, head: y > b.top - .32 && off < .22 + dist * .01 };
}
// ortak koordinattaki oyuncu ekranda nerede: {x, top, bottom, dist}
export function screen(q) {
  if (!aligned() || !me || !proj) return null; const b = bodyOf(q), [x, z] = toLocal(b.x, b.z);
  const pt = y => { const v = viewInv, p = proj; const cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], cz = v[2] * x + v[6] * y + v[10] * z + v[14];
    const w = -cz; if (w <= .1) return null; return { x: ((p[0] * cx + p[8] * cz) / w * .5 + .5) * innerWidth, y: (.5 - (p[5] * cy + p[9] * cz) / w * .5) * innerHeight }; };
  const a = pt(b.top), c = pt(0); if (!a || !c) return null; return { x: (a.x + c.x) / 2, top: a.y, bottom: c.y, dist: Math.hypot(x - me.x, z - me.z) };
}
