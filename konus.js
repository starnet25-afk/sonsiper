// Son Siper - aynı cephede sesli konuşma. Önce telefondan telefona doğrudan (WebRTC); kurulamazsa ses, oyun bağlantısının içinden gider (Opus)
import * as His from './his.js';
let C = null, DA, N, M, loc, btn; // C: coop.js'in verdiği bağlantı
const E = new Map(); // ağ numarası → { pc, s, el, rel, t0, lvl, mic }
let mic = null, on = false, busy = false, codec = null, ctx2 = null, duck = 0, cfg = {};
const ids = () => [...M.keys()].map(loc), say = t => { const b = document.getElementById('coSes'); b.textContent = t; b.style.opacity = 1; clearTimeout(b._t); b._t = setTimeout(() => b.style.opacity = 0, 2600); };
const mk = i => { let e = E.get(i); if (!e) E.set(i, e = { pc: null, s: null, el: null, rel: false, t0: 0, lvl: 0, mic: false, ice: [], son: 0 }); return e; };
// a: alıcı, f: gönderen (ağ numaraları). Misafirler arası mesajları oda sahibi aktarır
function yolla(a, k, d) { const m = { t: 'vc', a, f: N.me, k, d }; if (N.host) { const p = M.get(loc(a)); if (p) C.put(p.conn, m); } else C.put(N.conn, m); }
const herkese = (k, d) => { for (const i of ids()) yolla(i, k, d); };

// ---------- Doğrudan bağlantı ----------
function kur(i) { const e = mk(i); if (e.pc || e.rel) return e; if (!window.RTCPeerConnection || cfg.rel) { yedek(i, true); return e; } const pc = e.pc = new RTCPeerConnection(cfg.rtc); e.t0 = Date.now();
  pc.onicecandidate = v => { if (v.candidate && e.pc === pc) yolla(i, 'ice', v.candidate.toJSON()); };
  pc.onconnectionstatechange = () => { if (e.pc !== pc) return; if (pc.connectionState === 'connected') { e.ok = true; } else if (pc.connectionState === 'failed') yedek(i, true); };
  pc.ontrack = v => { const a = e.el = e.el || new Audio(); a.autoplay = true; a.playsInline = true; a.srcObject = new MediaStream([v.track]); a.play().catch(() => { const f = () => { a.play().catch(() => { }); }; addEventListener('pointerdown', f, { once: true }); }); };
  setTimeout(() => { if (e.pc === pc && !e.ok) yedek(i, true); }, 9000); return e; }
const parca = () => (on && mic ? mic.getAudioTracks()[0] : null);
async function teklif(i) { const e = kur(i), pc = e.pc; if (!pc || e.s) return; const tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); e.s = tr.sender; try { await e.s.replaceTrack(parca()); await pc.setLocalDescription(await pc.createOffer()); yolla(i, 'tek', pc.localDescription.sdp); } catch (x) { yedek(i, true); } }
// küçük numara teklif eder, büyük numara ister
function bagla(i) { const e = mk(i); if (e.rel) return; if (e.s) { e.s.replaceTrack(parca()).catch(() => { }); return; } if (N.me < i) teklif(i); else yolla(i, 'iste'); }
function kapat(i) { const e = E.get(i); if (!e) return; if (e.pc) { const p = e.pc; e.pc = null; try { p.close(); } catch (x) { } } if (e.el) { e.el.srcObject = null; e.el = null; } if (e.dec) try { e.dec.close(); } catch (x) { } E.delete(i); }

// ---------- Yedek: ses paketleri oyun bağlantısından ----------
const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, un64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function yedek(i, tell) { const e = mk(i); if (e.rel) return; e.rel = true; e.s = null; if (e.pc) { const p = e.pc; e.pc = null; try { p.close(); } catch (x) { } } if (tell) yolla(i, 'yed'); if (on) kodla(); }
async function kodla() { if (codec || !on || !mic) return; if (!window.AudioEncoder) { say('Bu tarayıcı yedek ses yolunu desteklemiyor'); return; } codec = {};
  try { const cx = ctx2 = ctx2 || new AudioContext({ sampleRate: 48000 }); await cx.resume(); if (!on || !mic) { codec = null; return; } const enc = new AudioEncoder({ output: c => { const u = new Uint8Array(c.byteLength); c.copyTo(u); const l = ids().filter(i => E.get(i) && E.get(i).rel); if (!l.length) return; const m = { t: 'vs', f: N.me, l, d: b64(u) }; if (N.host) C.vs(m); else C.put(N.conn, m); }, error: () => { } });
    enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 20000, opus: { frameDuration: 60000 } }); const src = cx.createMediaStreamSource(mic), pr = cx.createScriptProcessor(4096, 1, 1), z = cx.createGain(); z.gain.value = 0; let ts = 0, acik = 0;
    pr.onaudioprocess = v => { const x = v.inputBuffer.getChannelData(0); let q = 0; for (let i = 0; i < x.length; i += 4) q += x[i] * x[i]; if (Math.sqrt(q * 4 / x.length) > .006) acik = 8; if (acik-- <= 0 || !on || ![...E.values()].some(e => e.rel)) return; const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: x.length, numberOfChannels: 1, timestamp: ts, data: x.slice() }); ts += x.length / .048; if (enc.state === 'configured' && enc.encodeQueueSize < 6) enc.encode(a); a.close(); };
    src.connect(pr); pr.connect(z); z.connect(cx.destination); codec = { enc, src, pr }; } catch (x) { console.warn('ses yedek', x); codec = null; } }
function kodBitir() { if (codec && codec.pr) { codec.pr.onaudioprocess = null; codec.src.disconnect(); codec.pr.disconnect(); try { codec.enc.close(); } catch (x) { } } codec = null; }
function duy(i, s) { const e = mk(i), a = DA.ac(); if (!a || !window.AudioDecoder) return; if (!e.dec || e.dec.state === 'closed') { e.at = 0; e.dec = new AudioDecoder({ output: d => { const n = d.numberOfFrames, b = a.createBuffer(1, n, d.sampleRate); d.copyTo(b.getChannelData(0), { planeIndex: 0, format: 'f32-planar' }); d.close(); const t = a.currentTime; if (e.at < t + .02) e.at = t + .14; if (e.at > t + .7) return; const q = a.createBufferSource(), g = a.createGain(); g.gain.value = 1.3; q.buffer = b; q.connect(g); g.connect(a.destination); q.start(e.at); e.at += b.duration; e.duyulan = (e.duyulan || 0) + n; }, error: () => { } }); e.dec.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 }); }
  e.son = Date.now(); e.ts = (e.ts || 0) + 60000; try { e.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: e.ts, data: un64(s) })); } catch (x) { } }

// ---------- Mesajlar ----------
export function gelen(m, p) { // p: oda sahibinde gönderen oyuncu
  if (N.host) { m = { ...m, f: C.idOf(p) }; if (!m.f) return; if (m.a !== 0) { const q = M.get(loc(m.a | 0)); if (q) C.put(q.conn, m); return; } } else if (m.a !== N.me) return;
  const i = m.f | 0; if (!M.has(loc(i))) return; const e = mk(i), pc = e.pc;
  if (m.k === 'iste') teklif(i); else if (m.k === 'yed') yedek(i); else if (m.k === 'mic') { e.mic = !!m.d; if (e.mic) say('🎤 ' + ((M.get(loc(i)) || {}).name || 'Arkadaşın') + ' mikrofonunu açtı'); }
  else if (m.k === 'tek') { if (e.rel) { yolla(i, 'yed'); return; } const q = kur(i).pc; if (!q) return; (async () => { try { await q.setRemoteDescription({ type: 'offer', sdp: m.d }); const tr = q.getTransceivers()[0]; tr.direction = 'sendrecv'; e.s = tr.sender; await e.s.replaceTrack(parca()); await q.setLocalDescription(await q.createAnswer()); yolla(i, 'cev', q.localDescription.sdp); for (const c of e.ice.splice(0)) q.addIceCandidate(c).catch(() => { }); } catch (x) { yedek(i, true); } })(); }
  else if (m.k === 'cev' && pc) pc.setRemoteDescription({ type: 'answer', sdp: m.d }).then(() => { for (const c of e.ice.splice(0)) pc.addIceCandidate(c).catch(() => { }); }).catch(() => yedek(i, true));
  else if (m.k === 'ice') { if (pc && pc.remoteDescription) pc.addIceCandidate(m.d).catch(() => { }); else e.ice.push(m.d); } }
export function sesGel(m, p) { if (N.host) { m = { ...m, f: C.idOf(p) }; if (!m.f || typeof m.d !== 'string' || m.d.length > 4000) return; C.vs(m, true); if ((m.l || []).includes(0)) duy(m.f, m.d); } else if ((m.l || []).includes(N.me)) duy(m.f, m.d); }

// ---------- Düğme ----------
async function ac_() { if (busy) return; if (on) { sus(); return; } if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('Bu cihazda mikrofon açılamıyor'); return; }
  if (window.Android && !Android.mic) { say('Konuşmak için yeni APK kurulmalı (starnet25-afk.github.io/sonsiper)'); return; } busy = true; const tok = N.tok; ciz();
  // echoCancellation açık olursa Android "arama" moduna geçip bütün sesi kısıyor (Chromium audio_manager_android). Kapalı kalmalı.
  try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); if (tok !== N.tok || !M.size) { s.getTracks().forEach(t => t.stop()); busy = false; ciz(); return; } mic = s; on = true; sesNormal(); setTimeout(sesNormal, 400); setTimeout(sesNormal, 1500); for (const i of ids()) { yolla(i, 'mic', 1); bagla(i); } if ([...E.values()].some(e => e.rel)) kodla(); say('🎤 Mikrofon açık, konuşabilirsin'); }
  catch (x) { say(x && x.name === 'NotAllowedError' ? 'Mikrofona izin verilmedi' : 'Mikrofon açılamadı'); } busy = false; ciz(); }
const sesNormal = () => { if (on && window.Android && Android.sesNormal) Android.sesNormal(); };
function sus() { on = false; for (const e of E.values()) if (e.s) e.s.replaceTrack(null).catch(() => { }); kodBitir(); if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; herkese('mic', 0); ciz(); }
function ciz() { btn.textContent = busy ? '…' : on ? '🎤' : '🔇'; btn.classList.toggle('on', on); btn.setAttribute('aria-label', on ? 'Mikrofonu kapat' : 'Mikrofonu aç'); }
export function cik() { if (!C) return; if (on) { on = false; kodBitir(); if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; } for (const i of [...E.keys()]) kapat(i); btn.style.display = 'none'; His.kis(false); ciz(); }
export function init(c) { C = c; ({ DA, N, M, loc } = c); const q = new URLSearchParams(location.search); cfg = { rtc: c.rtc, rel: q.get('ses') === 'yedek' };
  const st = document.createElement('style'); st.textContent = `#coMic{position:fixed;z-index:40;left:calc(208px + env(safe-area-inset-left));top:8px;width:46px;height:46px;border-radius:50%;border:2px solid rgba(255,255,255,.6);background:rgba(0,0,0,.5);color:#fff;font-size:21px;line-height:1;display:none;padding:0;touch-action:manipulation}#coMic.on{background:#1f9d57;border-color:#fff}#coSes{position:fixed;z-index:40;left:calc(262px + env(safe-area-inset-left));top:15px;padding:3px 12px;border-radius:10px;background:rgba(0,0,0,.72);color:#ffd54a;font:700 15px 'Baloo 2';opacity:0;transition:opacity .25s;pointer-events:none}.coBox.kon span:after{content:' 🔊'}`; document.head.appendChild(st);
  btn = document.createElement('button'); btn.id = 'coMic'; document.body.appendChild(btn); { const b = document.createElement('div'); b.id = 'coSes'; document.body.appendChild(b); } ciz(); btn.addEventListener('pointerdown', e => e.stopPropagation()); btn.addEventListener('click', e => { e.stopPropagation(); ac_(); });
  document.addEventListener('visibilitychange', () => { if (mic) mic.getAudioTracks().forEach(t => t.enabled = !document.hidden); });
  setInterval(() => { const sh = M.size > 0; if ((btn.style.display === 'block') !== sh) btn.style.display = sh ? 'block' : 'none'; if (!sh) { if (E.size || on) cik(); return; }
    sesNormal(); const l = new Set(ids()); for (const i of [...E.keys()]) if (!l.has(i)) kapat(i); if (on) for (const i of l) if (!E.has(i)) { yolla(i, 'mic', 1); bagla(i); } // sonradan gelen
    let kon = false; for (const [i, e] of E) { let v = Date.now() - e.son < 350; if (e.pc && e.mic) { const r = e.pc.getReceivers()[0], s = r && r.getSynchronizationSources ? r.getSynchronizationSources()[0] : null; e.lvl = s && s.audioLevel || 0; if (e.lvl > .02) e.kt = Date.now(); v = Date.now() - (e.kt || 0) < 500; } const p = M.get(loc(i)); if (p && p.b) p.b.box.classList.toggle('kon', v); if (v) kon = true; } duck = kon ? 1 : Math.max(0, duck - .34); His.kis(duck > 0); }, 250);
  window.__ses = { E, get on() { return on; }, get codec() { return !!codec; }, ac_ }; }
