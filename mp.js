// Dron Avcısı - Arkadaşlarla oyna (çok oyunculu, kamerada insan vurma)
import { PoseLandmarker, ObjectDetector } from './mp/vision_bundle.mjs';
import * as K from './kisi.js';
import * as AR from './ar.js';
const DA = window.DA;
const { S, save, W, SFX, vib, $ } = DA;
const video = DA.video;
// ---------- Bağlantı: kendi sunucumuz (Cloudflare, WebSocket aktarıcı). PeerJS'e benzeyen küçük arayüz ----------
const WSURL = (() => { const q = new URLSearchParams(location.search); return q.get('ws') || 'wss://dronavcisi.51bolge.workers.dev'; })();
class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } emit(e, ...a) { (this.h[e] || []).forEach(f => { try { f(...a); } catch (x) { console.error(x); } }); } }
class WConn extends Em { constructor(p, id) { super(); this._p = p; this.peer = id; this.open = false; } send(m) { this._p._send(this.peer, m); } close() { this._p._close(this.peer); } }
class WSPeer extends Em {
  constructor(id) {
    super(); this.conns = {};
    if (id) { this.id = id; this.role = 'host'; this.code = id.slice(PREFIX.length); this._ws(); }
    else { this.id = 'c' + Math.random().toString(36).slice(2, 10); this.role = 'client'; setTimeout(() => this.emit('open', this.id), 0); }
  }
  connect(pid) { this.code = pid.slice(PREFIX.length); const c = new WConn(this, pid); this.conns.host = c; this._ws(); return c; }
  _ws() {
    let ok = false; const ws = this.ws = new WebSocket(`${WSURL}/ws?room=${this.code}&role=${this.role}&id=${this.id}`);
    ws.onmessage = ev => {
      let o; try { o = JSON.parse(ev.data); } catch (e) { return; }
      if (o.k === 'open') { ok = true; if (this.role === 'host') this.emit('open', this.id); else { const c = this.conns.host; c.open = true; c.emit('open'); } }
      else if (o.k === 'err') { this.rejected = true; this.emit('error', { type: o.type }); }
      else if (o.k === 'conn') { const c = new WConn(this, o.id); c.open = true; this.conns[o.id] = c; this.emit('connection', c); setTimeout(() => c.emit('open'), 0); }
      else if (o.k === 'd') { const c = this.role === 'host' ? this.conns[o.from] : this.conns.host; if (c) c.emit('data', o.m); }
      else if (o.k === 'gone') { const c = this.conns[o.id]; if (c) { c.open = false; delete this.conns[o.id]; c.emit('close'); } }
    };
    ws.onclose = () => {
      clearInterval(this.pi); if (this.destroyed || this.rejected) return;
      if (!ok) { this.emit('error', { type: 'network' }); return; }
      if (this.role === 'host') this.emit('error', { type: 'socket-closed' });
      else { const c = this.conns.host; if (c) { c.open = false; c.emit('close'); } }
    };
    this.pi = setInterval(() => { if (ws.readyState === 1) ws.send('{"k":"ping"}'); }, 20000);
  }
  _send(to, m) { const ws = this.ws; if (!ws || ws.readyState !== 1) return; ws.send(JSON.stringify(this.role === 'host' ? { k: 'd', to, m } : { k: 'd', m })); }
  _close(id) { if (this.role === 'host') { const ws = this.ws; if (ws && ws.readyState === 1) ws.send(JSON.stringify({ k: 'kick', to: id })); delete this.conns[id]; } else this.destroy(); }
  destroy() { this.destroyed = true; clearInterval(this.pi); try { this.ws && this.ws.close(); } catch (e) { } }
  reconnect() { }
}
// Önce doğrudan (PeerJS, eşler arası), olmazsa kendi sunucumuz (WSPeer). ?ws=only → sadece sunucu, ?p2p=only → sadece doğrudan (test)
const QS = new URLSearchParams(location.search);
const PJ = QS.get('pj') === '0' ? null : (window.peerjs && window.peerjs.Peer);
const USE_WS = QS.get('p2p') !== 'only';
const P = PJ || WSPeer;
const PREFIX = 'dronavcisi-v1-';
const DUR = [180, 300, 600];
const PD = { agir: [40, 80], seri: [9, 17], bullpup: [12, 25], tamburlu: [24, 38], tabanca: [20, 40], tufek: [10, 22], pompali: [45, 65], keskin: [55, 100], altipatlar: [32, 65], hafif: [9, 18], makineli: [11, 22], roket: [90, 100] };
const TEAMC = { r: '#e53935', b: '#1e88e5' };
const TEAMN = { r: 'ASİ ÇETE', b: 'ÖZEL TİM' }, TEAMI = { r: '💀', b: '🛡️' };
const FFAC = ['#2e7d32', '#f9a825', '#6a1b9a', '#00838f', '#ef6c00', '#5d4037'];
const MAXP = 6;

// ---------- DOM ----------
const css = document.createElement('style');
css.textContent = `
input.tx{pointer-events:auto;user-select:text;-webkit-user-select:text;width:100%;padding:10px 14px;border-radius:12px;border:2px solid #3b5266;background:#13212d;color:#fff;font:700 20px 'Baloo 2';text-align:center}
.code{font-size:54px;font-weight:800;letter-spacing:10px;color:#ffd54a;line-height:1}
.pl{display:flex;align-items:center;gap:10px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,.08);font-size:18px}
.pl .sw{width:26px;height:26px;border-radius:8px;border:2px solid rgba(255,255,255,.6);flex:none}
.pl .nm{flex:1;text-align:left}
.pl .tm{pointer-events:auto;border:0;border-radius:10px;padding:2px 10px;font:700 14px 'Baloo 2';color:#fff}
.seg{display:flex;gap:6px;justify-content:center;margin:6px 0}
.seg button{pointer-events:auto;flex:1;border:0;border-radius:10px;padding:7px 6px;font:700 15px 'Baloo 2';background:#3b5266;color:#fff}
.seg button.on{background:#f2a516;color:#2a1a00}
html.xr,html.xr body{background:transparent!important}html.xr video{display:none!important}html.xr .scr.dim{background:rgba(8,16,24,.35)!important}html.xr .scr .card{background:rgba(10,20,30,.82)}html.xr .scr .muted{color:#fff;text-shadow:0 1px 3px #000}
#mpHud{position:fixed;inset:0;display:none;z-index:10;pointer-events:none}
#mpHud.on{display:block}
#mpFeed{position:absolute;right:calc(56px + env(safe-area-inset-right));top:calc(56px + env(safe-area-inset-top));text-align:right;font-size:15px;font-weight:700}
#mpFeed div{background:rgba(0,0,0,.45);border-radius:10px;padding:1px 10px;margin-bottom:4px;display:inline-block;clear:both;float:right}
#mpTag{position:absolute;left:50%;top:calc(50% + 48px);transform:translateX(-50%);font-weight:800;font-size:18px;text-shadow:0 2px 3px #000;white-space:nowrap}
#mpDead{position:fixed;inset:0;z-index:12;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(120,0,0,.55);gap:8px;pointer-events:none}
#mpDead.on{display:flex}
#mpDead .big{font-size:min(52px,10vh);line-height:1;font-weight:800;text-shadow:0 4px 0 #000}
#scanRow{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;width:100%}#scanSide{display:flex;flex-direction:column;gap:8px;align-items:center;width:min(300px,86vw)}
#scanWrap{position:relative;height:min(78vh,50vw);aspect-ratio:4/3;overflow:hidden;border-radius:16px}@media (orientation:portrait){#scanWrap{height:auto;width:86vw}}
#scanImg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#0b141b;display:none}#scanBar{position:absolute;left:12px;right:12px;bottom:12px;height:12px;border-radius:8px;background:rgba(0,0,0,.55);overflow:hidden;display:none}#scanBar i{display:block;height:100%;width:0;background:#41d36b}
#scanV{width:100%;height:100%;object-fit:cover;border-radius:16px;background:#000;display:block}
#scanBox{position:absolute;border:4px solid #ffd54a;border-radius:10px;display:none;transition:all .1s}
#scanChips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#scanChips button{pointer-events:auto;border:2px solid #fff;border-radius:14px;background:#263238;color:#fff;font:700 16px 'Baloo 2';padding:6px 12px;display:flex;align-items:center;gap:6px}
#scanChips button.ok{border-color:#41d36b}#scanChips button.sel{background:#f2a516;color:#2a1a00}
#scanChips .sw{width:18px;height:18px;border-radius:6px;border:2px solid #fff}
#mpBox{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:7}
table.sb{width:100%;border-collapse:collapse;font-size:16px}
table.sb td,table.sb th{padding:5px 4px;text-align:center;border-bottom:1px solid rgba(255,255,255,.08)}
table.sb th{color:#9fb3c4;font-size:13px}
table.sb td:nth-child(2){text-align:left}
`;
document.head.appendChild(css);

function scr(id, html) { const d = document.createElement('div'); d.id = id; d.className = 'scr dim'; d.innerHTML = html; document.body.appendChild(d); DA.screens.push(id); return d; }
{ const st = document.createElement('style'); st.textContent = `
#mpMenu,#coMenu{gap:8px}#mpMenu h2,#coMenu h2{margin:0}
.mpAd{display:flex;gap:10px;align-items:center;justify-content:center}.mpAd .tx{width:min(230px,56vw)}
.mpIki{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:stretch}
.mpIki .card{width:min(320px,90vw);display:flex;flex-direction:column;justify-content:center;align-items:center;gap:8px;padding:10px 12px}
.mpIki .card>b{font-size:17px;text-align:center}.mpIki .btn{margin:0}.mpIki .row{flex-wrap:nowrap;margin:0}
.mpAlt{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.mpAlt .btn{min-width:0;margin:0}`; document.head.appendChild(st); }
scr('mpMenu', `<h2>👥 Arkadaşlarla Oyna</h2>
 <div class="mpAd"><span class="muted">Adın</span><input class="tx" id="mpName" maxlength="12" placeholder="Adını yaz"></div>
 <div class="mpIki">
  <div class="card"><b>Odayı SEN açacaksan</b><button class="btn gold" id="mpCo">🏠 OYUN KUR</button></div>
  <div class="card"><b>Arkadaşın kod verdiyse</b><div class="row"><input class="tx" id="mpCode" inputmode="numeric" maxlength="5" placeholder="Kod" style="width:150px;font-size:26px;letter-spacing:5px"><button class="btn sm gold" id="mpJoin">KATIL</button></div></div>
 </div>
 <div class="muted" id="mpErr" style="color:#ff8a80;max-width:none"></div>
 <div class="mpAlt"><button class="btn sm" id="mpHelpB">❓ Nasıl oynanır</button><button class="btn sm" data-back>← Geri</button></div>`);
scr('coMenu', `<h2>🏠 Ne oynayacaksınız?</h2>
 <div class="mpIki">
  <div class="card"><b>🤝 Birlikte botlara karşı<br><small>2-4 kişi, uzaktan da olur</small></b>
   <button class="btn sm" id="coZ" style="background:#3f7a2a;width:100%">🧟 Zombi modu</button><button class="btn sm" id="coL" style="background:#1f5f8a;width:100%">🔫 Çete modu</button><button class="btn sm red" id="coD" style="width:100%">🛸 Dronlar</button></div>
  <div class="card"><b>📷 Birbirinizi kamerayla vurun<br><small>2-6 kişi, aynı yerde</small></b><button class="btn sm red" id="mpHost" style="width:100%">KAMERALI ODA KUR</button>
   <b style="margin-top:8px">🤖 Arkadaşın yoksa</b><button class="btn sm" id="mpBot" style="width:100%">TEK BAŞINA OYNA</button></div>
 </div>
 <div class="muted" id="coErr" style="color:#ffb39a;max-width:none"></div>
 <div class="mpAlt"><button class="btn sm" id="coBack">← Geri</button></div>`);
scr('mpHelp', `<h2>👥 Nasıl oynanır</h2><div class="card help">
 <p>📶 Herkesin interneti açık olsun. En iyisi aynı Wi-Fi.</p>
 <p>🏠 Biri <b>OYUN KUR</b>'a basar, <b>Davet et</b> ile linki gönderir. Linke dokunan odaya girer; kodu elle yazmak da olur.</p>
 <p>📍 <b>Konum (AR)</b> yöntemi: Android Chrome'da starnet25-afk.github.io/sonsiper/ar adresinden girin. Herkes <b>AR'ı aç</b>, aynı noktadan aynı duvara bakıp <b>HİZALA</b>. Sonra ayrılın; kimse kamerada tanınmaz, telefonun olduğu yere ateş etmek yeter. Duvarlar mermiyi durdurmaz.</p>
 <p>👥 <b>İki kişiyseniz tanıtma yok</b>, direkt başlatın. Rakibin telefonunu sana doğrultunca oyun onu tanır ve kıyafetini öğrenir; sonra arkası dönükken de vurabilirsin.</p>
 <p>🎯 <b>Üç ve daha çok kişide</b> odada <b>Rakipleri kamerayla tanıt</b>'a bas, arkadaşını çerçeveye al, <b>KAYDET</b>'e bas. O yavaşça kendi etrafında dönsün; oyun önünü, yanını, arkasını öğrenir. Sonra fotoğrafa bakıp onayla.</p>
 <p>🏡 Evde oynamayan biri varsa onu da <b>Oyunda olmayan</b> olarak tanıt, yanlışlıkla vurulmasın.</p>
 <p>👕 Farklı renkte kıyafetler giyerseniz tanıma çok daha iyi olur. Kıyafet değişirse yeniden tanıtın.</p>
 <p>🎯 Maç başlayınca arkadaşını kamerada nişangâhın ortasına al ve <b>ATEŞ</b>'e bas. Kafaya gelen atış iki kat can götürür.</p>
 <p>🧱 Saklan! Kamera seni göremezse seni vuramaz.</p>
 <p>💀 Canın biterse 10 saniye sonra geri dönersin. Süre bitince en çok eleyen kazanır.</p>
 <p>⚠️ Koşarken etrafına dikkat et, eşyalara ve insanlara çarpma.</p></div>
 <button class="btn" id="mpHelpX">Anladım ✓</button>`);
scr('mpScan', `<div id="scanRow"><div id="scanWrap"><video id="scanV" autoplay playsinline muted></video><div id="scanBox"></div><div id="scanBar"><i></i></div><img id="scanImg"></div>
 <div id="scanSide"><h2 style="margin:0;font-size:24px">🎯 Oyuncuları tanıt</h2><div class="muted" style="max-width:none">Kimi tanıtıyorsun?</div><div id="scanChips"></div>
 <div id="scanSt" class="muted" style="font-weight:700;max-width:none;min-height:44px">Yapay zekâ yükleniyor…</div>
 <button class="btn red" id="scanRec">📸 KAYDET</button><div class="row" id="scanAsk" style="display:none;flex-wrap:nowrap"><button class="btn sm" id="scanYes" style="background:#1f9d57">✓ EVET</button><button class="btn sm" id="scanNo">↻ TEKRAR</button></div>
 <button class="btn sm" id="scanDone">← Odaya dön</button></div></div>`);
scr('mpLobby', `<h2>🏠 Oda</h2>
 <div class="muted">Oda kodu</div><div class="code" id="lbCode">----</div>
 <button class="btn sm" id="lbShare" style="background:#1f9d57">📤 LİNKLE DAVET ET</button>
 <div class="card"><div style="display:flex;justify-content:space-between;font-weight:700"><span>Oyuncular</span><span id="lbCnt">1/6</span></div><div id="lbList"></div></div>
 <div class="card" id="lbHostOpts">
  <div class="muted" style="max-width:none">Mod</div><div class="seg" id="lbMode"><button data-v="ffa">Herkes Birbirine</button><button data-v="team">🛡️ Özel Tim – 💀 Asi Çete</button></div>
  <div class="muted" style="max-width:none">Vuruş yöntemi</div><div class="seg" id="lbHit"><button data-v="cam">📷 Kamera tanıma</button><button data-v="xr">📍 Konum (AR)</button></div>
  <div id="lbRakW"><div class="muted" style="max-width:none">Rakip kim? (2 kişi)</div><div class="seg" id="lbRak"><button data-v="aim">📱 Telefonunu doğrultan</button><button data-v="all">👁️ Gördüğün herkes</button></div></div>
  <div class="muted" style="max-width:none">Oyuncu tanıma</div><div class="seg" id="lbTol"><button data-v="20">Sıkı</button><button data-v="30">Normal</button><button data-v="42">Gevşek</button></div>
  <div class="muted" style="max-width:none">Süre</div><div class="seg" id="lbDur"><button data-v="180">3 dk</button><button data-v="300">5 dk</button><button data-v="600">10 dk</button></div>
 </div>
 <div class="card" id="lbAr" style="display:none"><div id="lbArTxt" class="muted" style="max-width:none"></div><button class="btn" id="lbArGo" style="background:#1565c0">AR'ı aç</button></div>
 <button class="btn red" id="lbScan">🎯 Rakipleri kamerayla tanıt</button>
 <div class="muted" id="lbInfo"></div>
 <button class="btn red" id="lbStart">MAÇI BAŞLAT ▶</button>
 <button class="btn" id="lbLeave">← Odadan çık</button>`);
scr('mpEnd', `<h2 id="enT">MAÇ BİTTİ</h2><div class="card" id="enRes"></div>
 <button class="btn red" id="enAgain">RÖVANŞ ↻</button><div class="muted" id="enWait"></div>
 <button class="btn" id="enLeave">← Odadan çık</button>`);

const hud = document.createElement('div'); hud.id = 'mpHud';
hud.innerHTML = `<div class="tl"><button id="mPause" class="pbtn">❚❚</button><span class="tlt">⏱ <b id="mTime">5:00</b> · 💀 <b id="mK">0</b></span></div>
 <div class="pill" id="mTeam" style="position:absolute;left:50%;transform:translateX(-50%);top:10px;font-size:14px;background:rgba(0,0,0,.35)"></div><div id="mpFeed"></div>
 <div class="hpn"><span id="mHp">100</span></div><div class="hpv"><div id="mHpF"></div></div>
 <div id="mammo" class="amn">12</div><div class="amv"><div id="mamf" style="position:absolute;left:0;right:0;bottom:0;background:#fff"></div><div id="mamseg" class="seg2"></div></div><div id="mamr" class="amr"></div>
 <div id="center"><svg id="mXh" viewBox="0 0 52 52" style="position:absolute;left:-26px;top:-26px;width:52px;height:52px"><circle cx="26" cy="26" r="2.6" fill="#fff" stroke="rgba(0,0,0,.5)"/><g id="mHm" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0"><path d="M15 15l6 6M37 15l-6 6M15 37l6-6M37 37l-6-6"/></g></svg></div>
 <div id="mwarn" class="warn"></div>
 <div id="mpTag"></div>
 <div id="mRbar" style="position:absolute;left:50%;top:calc(50% + 50px);width:120px;height:6px;margin-left:-60px;border-radius:5px;background:rgba(0,0,0,.5);overflow:hidden;display:none"><div style="height:100%;width:0;background:#ffd54a"></div></div>
 <div id="mMsg" style="position:absolute;left:0;right:0;top:22%;text-align:center"></div>
 <svg id="mGun" viewBox="0 0 170 110" style="display:none"></svg>
 <button id="mSwap" class="chip sw"><svg viewBox="0 0 70 40"></svg></button>
 <button id="mZoom" class="ring aim">AIM</button>
 <button id="mreload" class="ring rel">⟳</button>
 <button id="mGren" class="ring gren">💣<b id="mgrn">2</b></button>
 <button id="mFire" class="ring fire">ATEŞ</button>`;
document.body.appendChild(hud);
const box = document.createElement('canvas'); box.id = 'mpBox'; document.body.appendChild(box);
const dead = document.createElement('div'); dead.id = 'mpDead';
dead.innerHTML = `<div class="big">ELENDİN!</div><img id="dImg" style="display:none;width:min(38vh,260px);height:min(38vh,260px);object-fit:cover;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 9999px rgba(120,0,0,.0)"><div id="dBy" style="font-size:20px"></div><div style="font-size:16px;color:#fff">Saklan · <b id="dT" style="font-size:26px">10</b> sn sonra geri dönüyorsun</div>`;
document.body.appendChild(dead);
const mPaused = scr('mpPause', `<h2>Menü</h2><button class="btn red" id="mpRes">▶ OYUNA DÖN</button><button class="btn" id="mpEndB">■ MAÇI BİTİR</button><button class="btn" id="mpQuit">✕ ODADAN ÇIK</button>`);

// menüye düğme
const mb = document.createElement('button'); mb.className = 'btn gold'; mb.id = 'bMP'; mb.textContent = '👥 ARKADAŞLARLA OYNA';
$('bSolo').after(mb);

// ---------- Yardımcılar ----------
const now = () => performance.now();
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function rgbCss(c) { return c ? `rgb(${c[0]},${c[1]},${c[2]})` : '#555'; }
function lab(c) {
  let [r, g, b] = c.map(v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; });
  let x = (r * .4124 + g * .3576 + b * .1805) / .95047, y = r * .2126 + g * .7152 + b * .0722, z = (r * .0193 + g * .1192 + b * .9505) / 1.08883;
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = f(x); y = f(y); z = f(z); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function cdist(a, b) { const A = lab(a), B = lab(b); return Math.hypot((A[0] - B[0]) * .5, A[1] - B[1], A[2] - B[2]); }
function colName(c) {
  if (!c) return 'Kayıtlı değil';
  const [r, g, b] = c, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx - mn < 28) return l < 60 ? 'Siyah' : l > 190 ? 'Beyaz' : 'Gri';
  let h; const d = mx - mn;
  if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 340) return l < 90 ? 'Bordo' : 'Kırmızı';
  if (h < 40) return l < 100 ? 'Kahverengi' : 'Turuncu';
  if (h < 70) return 'Sarı'; if (h < 165) return 'Yeşil'; if (h < 200) return 'Turkuaz'; if (h < 255) return l < 70 ? 'Lacivert' : 'Mavi';
  if (h < 290) return 'Mor'; return 'Pembe';
}

// ---------- Poz (insan) algılama ----------
let pose = null, poseLoading = null, lastRes = null, lastT = 0;
function loadPose() {
  if (pose) return Promise.resolve(pose);
  if (poseLoading) return poseLoading;
  const fs = { wasmLoaderPath: new URL('mp/vision_wasm_internal.js', location.href).href, wasmBinaryPath: new URL('mp/vision_wasm_internal.wasm', location.href).href };
  const mk = del => PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL('mp/pose_lite.task', location.href).href, delegate: del }, runningMode: 'VIDEO', numPoses: 3, minPoseDetectionConfidence: .45, minPosePresenceConfidence: .45, minTrackingConfidence: .4 });
  K.loadDet(ObjectDetector, fs);
  poseLoading = mk('GPU').catch(e => { console.warn('gpu', e); return mk('CPU'); }).then(p => (pose = p));
  return poseLoading;
}
function detect(v) {
  if (!pose || !v.videoWidth || v.readyState < 2) return null;
  let t = now(); if (t <= lastT) t = lastT + 1; lastT = t;
  try { return pose.detectForVideo(v, t); } catch (e) { console.warn(e); return null; }
}
const vis = p => p && (p.visibility == null || p.visibility > .35);
function poseGeom(lm, vw, vh) {
  const P = i => ({ x: lm[i].x * vw, y: lm[i].y * vh, ok: vis(lm[i]) });
  const ls = P(11), rs = P(12), lh = P(23), rh = P(24);
  const sw = Math.hypot(ls.x - rs.x, ls.y - rs.y) || vw * .12;
  const hd = [0, 2, 5, 7, 8].map(P).filter(p => p.ok);
  let head = null;
  if (hd.length) { const cx = hd.reduce((a, p) => a + p.x, 0) / hd.length, cy = hd.reduce((a, p) => a + p.y, 0) / hd.length; const e7 = P(7), e8 = P(8); const ew = (e7.ok && e8.ok) ? Math.hypot(e7.x - e8.x, e7.y - e8.y) : sw * .45; head = { x: cx, y: cy - ew * .15, r: Math.max(ew * .8, sw * .32) }; }
  const pts = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].map(P).filter(p => p.ok);
  if (pts.length < 2 && !head) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  if (pts.length < 2) { x0 = head.x - head.r; x1 = head.x + head.r; y0 = head.y + head.r; y1 = head.y + head.r * 3; }
  if (head) { x0 = Math.min(x0, head.x - head.r); x1 = Math.max(x1, head.x + head.r); }
  const padX = Math.max(sw * .25, (x1 - x0) * .08), padY = (y1 - y0) * .05;
  const body = { x0: x0 - padX, y0: Math.min(y0, head ? head.y - head.r * 1.15 : y0) - padY, x1: x1 + padX, y1: Math.max(y1 + padY, y0 + sw * 1.6) };
  const torso = (ls.ok && rs.ok) ? { x0: Math.min(ls.x, rs.x, lh.ok ? lh.x : 1e9, rh.ok ? rh.x : 1e9), x1: Math.max(ls.x, rs.x, lh.ok ? lh.x : -1e9, rh.ok ? rh.x : -1e9), y0: Math.min(ls.y, rs.y), y1: (lh.ok && rh.ok) ? Math.max(lh.y, rh.y) : Math.min(ls.y, rs.y) + sw * 1.1 } : null;
  const core = torso && { ...torso }, P2 = i => { const q = P(i); return q.ok && q.y < vh ? q : null; }, kn = [P2(25), P2(26)].filter(Boolean), legs = lh.ok && rh.ok && kn.length ? { x0: Math.min(lh.x, rh.x, ...kn.map(q => q.x)), x1: Math.max(lh.x, rh.x, ...kn.map(q => q.x)), y0: Math.max(lh.y, rh.y) + sw * .1, y1: Math.max(...kn.map(q => q.y)) } : null;
  if (torso) { const w = torso.x1 - torso.x0, h = torso.y1 - torso.y0; torso.x0 += w * .22; torso.x1 -= w * .22; torso.y0 += h * .18; torso.y1 -= h * .25; if (torso.x1 - torso.x0 < 4 || torso.y1 - torso.y0 < 4) { /* çok dar */ } }
  const top = head ? head.y - head.r : body.y0;
  // nişan duruşu: bu oyunda telefon yan ve İKİ ELLE tutulur. Yüzü bize dönük kişinin iki bileği göğüs/yüz hizasında, yan yana ve gövdesinden belirgin önde
  let aim = false;
  if (ls.ok && rs.ok && ls.x > rs.x) { const mx = (ls.x + rs.x) / 2, sy = (ls.y + rs.y) / 2, sz = (lm[11].z + lm[12].z) / 2, w = [15, 16].map(i => { const q = P(i); return { ok: q.ok, x: (q.x - mx) / sw, y: (q.y - sy) / sw, z: (sz - lm[i].z) * vw / sw }; });
    aim = w.every(q => q.ok && Math.abs(q.x) < .95 && q.y > -.7 && q.y < .52 && q.z > 1.5) && w[0].x * w[1].x < 0 && Math.abs(w[0].y - w[1].y) < .4; }
  return { head, body, torso, core, legs, aim, k: { ls, rs, lh, rh }, sw, h: (body.y1 - top) / vh, area: (body.x1 - body.x0) * (body.y1 - top) };
}
const sc = document.createElement('canvas'), sx = sc.getContext('2d', { willReadFrequently: true });
function sampleColor(v, t) {
  if (!t) return null; const vw = v.videoWidth, vh = v.videoHeight, k = .25;
  const cw = Math.max(1, Math.round(vw * k)), ch = Math.max(1, Math.round(vh * k)); if (sc.width !== cw || sc.height !== ch) { sc.width = cw; sc.height = ch; }
  sx.drawImage(v, 0, 0, sc.width, sc.height);
  const x0 = Math.max(0, Math.floor(t.x0 * k)), y0 = Math.max(0, Math.floor(t.y0 * k)), w = Math.max(1, Math.min(sc.width - x0, Math.ceil((t.x1 - t.x0) * k))), h = Math.max(1, Math.min(sc.height - y0, Math.ceil((t.y1 - t.y0) * k)));
  const d = sx.getImageData(x0, y0, w, h).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : null;
}

// algılayıcının bulduğu ama pozun kaçırdığı (uzaktaki) kişi: gövde oranlarından yaklaşık geometri
function boxGeom(b, vh) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, x = (b.x0 + b.x1) / 2, sw = Math.min(w * .62, h * .24), no = { ok: false }, p = (a, y) => ({ x: x + a * sw / 2, y: b.y0 + h * y, ok: true });
  const core = { x0: x - sw / 2, x1: x + sw / 2, y0: b.y0 + h * .18, y1: b.y0 + h * .5 };
  return { head: { x, y: b.y0 + h * .08, r: h * .075 }, body: b, torso: { x0: x - sw * .3, x1: x + sw * .3, y0: b.y0 + h * .22, y1: b.y0 + h * .44 }, core, legs: { x0: x - sw * .45, x1: x + sw * .45, y0: b.y0 + h * .54, y1: b.y0 + h * .74 }, k: { ls: p(-1, .19), rs: p(1, .19), lh: no, rh: no }, sw, h: h / vh, area: w * h, far: true };
}
const HUMAN = .64; // askıdaki palto en çok ~.6 alıyor, gerçek insan ~.85
const TOL = t => t <= 20 ? .88 : t >= 42 ? .75 : .82;

// ---------- Kişi kaydı ----------
const SIG = {}; let NEG = []; // oyuncu numarası -> görünüş örnekleri; NEG: oyunda olmayan kişiler

function avgCol(a) { if (!a.length) return null; const s = [0, 0, 0]; for (const c of a) for (let i = 0; i < 3; i++) s[i] += c[i]; return s.map(v => Math.round(v / a.length)); }
function backFromSelf() { if (room && room.state === 'lobby') openLobby(); else openMenu(); }
// ---------- Rakipleri arka kamerayla tanıma (lobide) ----------
let scanStream = null, scanRun = false, scanSel = null, scanG = null, scanRec = null, scanH = 0, scanHold = 0;
function scanOthers() { return room ? Object.values(room.players).filter(p => p.id !== net.myId) : []; }
const scanName = () => scanSel === 'neg' ? 'Oyunda olmayan kişi' : room && room.players[scanSel] ? room.players[scanSel].name : '';
function scanChips() {
  const el = $('scanChips'); if (!el) return; const l = scanOthers(); if (scanSel !== 'neg' && !l.some(p => p.id === scanSel)) scanSel = (l.find(p => !p.color) || l[0] || {}).id || null;
  el.innerHTML = l.map(p => `<button data-id="${esc(p.id)}" class="${p.color ? 'ok' : ''} ${scanSel === p.id ? 'sel' : ''}">${esc(p.name)}${p.color ? ' ✓' : ''}</button>`).join('') + `<button data-id="neg" class="${scanSel === 'neg' ? 'sel' : ''}">🚫 Oyunda olmayan${NEG.length ? ' (' + NEG.length + ')' : ''}</button>`;
  el.querySelectorAll('button').forEach(b => b.onclick = () => { if (scanRec) return; scanSel = b.dataset.id; scanChips(); });
  $('scanRec').textContent = '📸 KAYDET' + (scanSel && scanSel !== 'neg' ? ': ' + scanName() : '');
}
function scanMode(m) { // 'live' | 'rec' | 'ask'
  $('scanRec').style.display = m === 'live' ? '' : 'none'; $('scanAsk').style.display = m === 'ask' ? '' : 'none'; $('scanImg').style.display = m === 'ask' ? 'block' : 'none'; $('scanBar').style.display = m === 'rec' ? 'block' : 'none'; $('scanDone').style.display = m === 'live' ? '' : 'none';
}
$('scanRec').onclick = () => {
  if (!scanSel) return; if (!scanG || scanH < HUMAN) { $('scanSt').textContent = 'Önce kişiyi yeşil çerçeveye al.'; SFX.empty(); return; }
  const v = $('scanV'), g = scanG, b = g.body, m = (b.x1 - b.x0) * .12, x0 = Math.max(0, b.x0 - m), y0 = Math.max(0, b.y0 - m), w = Math.min(v.videoWidth, b.x1 + m) - x0, h = Math.min(v.videoHeight, b.y1 + m) - y0, c = document.createElement('canvas'), k = 420 / Math.max(w, h);
  c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(v, x0, y0, w, h, 0, 0, c.width, c.height); $('scanImg').src = c.toDataURL('image/jpeg', .8);
  scanRec = { l: [], cols: [], t0: now(), last: 0, box: b }; scanMode('rec'); SFX.pick(); vib(40);
};
$('scanNo').onclick = () => { scanRec = null; scanMode('live'); $('scanSt').textContent = 'Kişiyi yeniden çerçeveye al.'; };
$('scanYes').onclick = () => {
  const r = scanRec; if (!r) return; const p = room && room.players[scanSel]; if (scanSel !== 'neg' && !p) { $('scanNo').onclick(); return; }
  if (p) send({ t: 'col', id: scanSel, color: avgCol(r.cols), sig: K.pack(r.l) }); else send({ t: 'neg', sig: K.pack(r.l) });
  SFX.pick(); vib(60); const nm = scanName(); scanRec = null; scanMode('live'); scanSel = null; setTimeout(scanChips, 150); $('scanSt').textContent = '✓ ' + nm + ' kaydedildi'; scanHold = now() + 2000;
};
async function openScan() {
  DA.show('mpScan'); scanRec = null; scanSel = null; scanG = null; scanChips(); scanMode('live'); $('scanBox').style.display = 'none'; $('scanSt').textContent = 'Kamera açılıyor…';
  try { scanStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); }
  catch (e) { $('scanSt').textContent = 'Arka kamera açılamadı.'; return; }
  const v = $('scanV'); v.srcObject = scanStream; await v.play().catch(() => { });
  try { await loadPose(); } catch (e) { $('scanSt').textContent = 'Yapay zekâ yüklenemedi.'; return; }
  scanRun = true; $('scanSt').textContent = 'Kişiyi arıyorum…'; scanHold = 0;
  const loop = () => {
    if (!scanRun) return;
    const r = detect(v), vw = v.videoWidth, vh = v.videoHeight, ask = scanRec && scanRec.done;
    if (r && !ask) {
      const l = (r.landmarks || []).map(q => poseGeom(q, vw, vh)).filter(g => g && g.core), ref = scanRec ? scanRec.box : null, off = g => ref ? Math.abs(g.body.x0 + g.body.x1 - ref.x0 - ref.x1) : Math.abs((g.body.x0 + g.body.x1) / 2 - vw / 2) - (g.body.x1 - g.body.x0);
      let g = l.sort((a, b) => off(a) - off(b))[0] || null, h = g ? K.human(v, g.body, vw, vh) : 0; if (h === null) h = 1; scanH = h; scanG = g; const good = g && h >= HUMAN;
      if (g) { const vr = v.getBoundingClientRect(), s = Math.max(vr.width / vw, vr.height / vh), ox = (vr.width - vw * s) / 2, oy = (vr.height - vh * s) / 2, b = g.body; Object.assign($('scanBox').style, { display: 'block', borderColor: good ? '#41d36b' : '#ff8a65', left: (ox + b.x0 * s) + 'px', top: (oy + b.y0 * s) + 'px', width: ((b.x1 - b.x0) * s) + 'px', height: ((b.y1 - b.y0) * s) + 'px' }); } else $('scanBox').style.display = 'none';
      if (!scanRec) { if (now() > scanHold) $('scanSt').textContent = !g ? 'Kişiyi arıyorum… belden yukarısı görünsün.' : !good ? 'Bu insana benzemiyor. Kişiyi tam çerçeveye al.' : scanSel === 'neg' ? 'Bulundu. Oynamayan kişi buysa KAYDET.' : 'Bulundu. ' + scanName() + ' buysa KAYDET.'; }
      else {
        const R = scanRec; if (good) { R.box = g.body; if (now() - R.last > 330) { const ds = K.GAINS.map(q => K.desc(v, K.regions(g), vw, vh, q)).filter(Boolean); if (ds.length === K.GAINS.length) { R.last = now(); R.l.push(...ds); const c = sampleColor(v, g.torso); if (c) R.cols.push(c); } } }
        const n = R.l.length / K.GAINS.length; $('scanBar').firstElementChild.style.width = n / 12 * 100 + '%'; $('scanSt').textContent = (scanSel === 'neg' ? 'Kişi' : scanName()) + ' yavaşça kendi etrafında dönsün…';
        if (n >= 12 || (now() - R.t0 > 14000 && n >= 5)) { R.done = true; scanMode('ask'); $('scanBox').style.display = 'none'; $('scanSt').textContent = scanSel === 'neg' ? 'Oynamayan kişi bu, doğru mu?' : 'Fotoğraftaki kişi ' + scanName() + ', doğru mu?'; SFX.pick(); vib(60); }
        else if (now() - R.t0 > 14000) { scanRec = null; scanMode('live'); scanHold = now() + 2500; $('scanSt').textContent = 'Kişiyi yeterince göremedim, tekrar dene.'; }
      }
    }
    setTimeout(() => requestAnimationFrame(loop), 60);
  };
  loop();
}
function closeScan() { scanRun = false; scanRec = null; if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } $('scanV').srcObject = null; }
$('scanDone').onclick = () => { closeScan(); backFromSelf(); };

// ---------- Ağ ----------
const net = { peer: null, isHost: false, conns: {}, conn: null, myId: null, code: null };
let room = null; // host'ta gerçek, istemcide kopya
let localEnd = 0;
function peerOpts() {
  const q = new URLSearchParams(location.search); const o = { debug: 0 };
  if (q.get('ph')) { o.host = q.get('ph'); o.port = +q.get('pp') || 9000; o.path = '/'; o.secure = false; }
  o.config = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
  return o;
}
function myName() { return (S.mpName || '').trim() || 'Oyuncu'; }
function errMsg(t) { $('mpErr').textContent = t; }
function closeNet() {
  try { if (net.peer) net.peer.destroy(); } catch (e) { } try { if (net.peer2) net.peer2.destroy(); } catch (e) { }
  Object.assign(net, { peer: null, peer2: null, isHost: false, conns: {}, conn: null, myId: null, code: null }); room = null; NEG = []; for (const k in SIG) delete SIG[k];
}
function host() {
  closeNet(); errMsg('Oda kuruluyor…');
  const code = String(80000 + Math.floor(Math.random() * 20000)), pid = PREFIX + code;
  let started = false, retried = false;
  const start = () => {
    if (started) return; started = true;
    net.isHost = true; net.myId = pid; net.code = code; errMsg('');
    room = { code, p: 2, mode: 'ffa', dur: 300, tol: 30, rk: 'aim', hit: 'cam', state: 'lobby', players: {}, remain: 0, seq: 0 };
    room.players[pid] = newPlayer(pid, myName(), null, 'r');
    openLobby(); pushRoom();
  };
  const retry = () => { if (retried) return; retried = true; host(); };
  const onConn = c => {
    c.on('open', () => {
      if (!room) return;
      if (Object.keys(room.players).length >= MAXP || room.state !== 'lobby') { c.send({ t: 'deny', why: Object.keys(room.players).length >= MAXP ? 'Oda dolu' : 'Maç başladı, bitmesini bekle' }); setTimeout(() => c.close(), 400); return; }
      net.conns[c.peer] = c;
    });
    c.on('data', m => hostHandle(m, c.peer));
    c.on('close', () => { if (net.conns[c.peer] !== c) return; delete net.conns[c.peer]; if (room && room.players[c.peer]) { feedAll(`${esc(room.players[c.peer].name)} ayrıldı`); delete room.players[c.peer]; pushRoom(); } });
  };
  let fails = 0; const failed = e => { fails++; if (fails >= (PJ && USE_WS ? 2 : 1) && !started) errMsg(netErr(e)); };
  if (PJ) {
    const peer = new PJ(pid, peerOpts()); net.peer = peer;
    peer.on('open', start); peer.on('connection', onConn);
    peer.on('error', e => { if (e.type === 'unavailable-id') { retry(); return; } if (e.type === 'peer-unavailable') return; failed(e); });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  }
  if (USE_WS) {
    const p2 = new WSPeer(pid); net.peer2 = p2;
    p2.on('open', start); p2.on('connection', onConn);
    p2.on('error', e => { if (e.type === 'unavailable-id') { retry(); return; } failed(e); });
  }
}
function netErr(e) {
  if (e.type === 'peer-unavailable') return 'Bu kodla oda bulunamadı. Kodu kontrol et.';
  if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') return 'İnternete bağlanılamadı. İnterneti kontrol et.';
  if (e.type === 'browser-incompatible') return 'Bu cihaz bağlantıyı desteklemiyor.';
  return 'Bağlantı hatası: ' + e.type;
}
// davet linki: kod 8 ya da 9 ile başlıyorsa kameralı oda; oda henüz hazır değilse bir süre dener
let auto = 0;
window.mpJoinLink = code => { if (M || room) leave(true); if (!S.mpName) { S.mpName = 'Oyuncu' + (10 + Math.floor(Math.random() * 90)); save(); } openMenu(); $('mpCode').value = code; auto = 20; join(); };
function join() {
  const code = ($('mpCode').value || '').replace(/\D/g, '');
  if (code.length !== 5) { errMsg('5 haneli oda kodunu yaz.'); return; } if (+code[0] < 8 && window.coJoin) { window.coJoin(); return; } // ortak savaş kodu
  closeNet(); errMsg('Bağlanılıyor…'); net.code = code;
  let opened = false, viaWs = false;
  const use = (peer, c, id) => {
    c.on('open', () => { if (opened) { try { c.close(); } catch (e) { } return; } opened = true; clearTimeout(to); net.myId = id; net.conn = c; errMsg(''); sendMe(); });
    c.on('data', m => { if (net.conn === c) clientHandle(m); });
    c.on('close', () => { if (net.conn === c) lostHost(); });
  };
  const viaServer = why => {
    if (opened || viaWs || !USE_WS) { if (!opened && !USE_WS) errMsg(why || 'Oda cevap vermedi. İnternetini kontrol et.'); return; } viaWs = true;
    try { if (net.peer) net.peer.destroy(); } catch (e) { } net.peer = null;
    errMsg('Sunucu üzerinden bağlanılıyor…');
    const p2 = new WSPeer(); net.peer2 = p2;
    p2.on('open', id => use(p2, p2.connect(PREFIX + code), id));
    p2.on('error', e => { if (opened) return; if (auto > 0 && e.type === 'peer-unavailable') { auto--; errMsg('Oda sahibi bekleniyor…'); setTimeout(() => { if (auto >= 0 && $('mpMenu').classList.contains('on') && !room) join(); }, 3000); } else errMsg(netErr(e)); });
  };
  const to = setTimeout(() => viaServer(), PJ ? 5000 : 12000);
  if (PJ) {
    const peer = new PJ(undefined, peerOpts()); net.peer = peer;
    peer.on('open', id => { if (!opened && !viaWs) use(peer, peer.connect(PREFIX + code, { reliable: true }), id); });
    peer.on('error', e => { if (opened) return; viaServer(netErr(e)); });
  } else viaServer();
}
function lostHost() { const wasIn = !!room; leave(true); if (wasIn) { openMenu(); errMsg('Odayla bağlantı koptu.'); } }
function sendMe() { const m = { t: 'hello', name: myName(), v: 2, weapon: S.weapon }; if (net.isHost) hostHandle(m, net.myId); else if (net.conn) net.conn.send(m); }
function send(m) { if (net.isHost) hostHandle(m, net.myId); else if (net.conn && net.conn.open) net.conn.send(m); }
function broadcast(m) { for (const id in net.conns) { const c = net.conns[id]; if (c.open) try { c.send(m); } catch (e) { } } clientHandle(m, true); }
function pushRoom() { room.seq++; const snap = JSON.parse(JSON.stringify(room)); broadcast({ t: 'room', room: snap }); }
function feedAll(text) { broadcast({ t: 'feed', text }); }
function newPlayer(id, name, color, team) { return { id, name, color, team, hp: 100, kills: 0, deaths: 0, hits: 0, shots: 0, heads: 0, dead: false, respawn: 0, by: '' }; }

// ---------- Host mantığı ----------
function hostHandle(m, from) {
  if (!room) return;
  const p = room.players[from];
  if (m.t === 'hello') {
    if (!p && from !== net.myId && m.v !== 2) { const c = net.conns[from]; if (c) { c.send({ t: 'deny', why: 'Oyunun eski sürüm. Sayfayı yenile ya da uygulamayı kapatıp aç.' }); setTimeout(() => c.close(), 400); } return; }
    if (!p) { const teams = Object.values(room.players).map(x => x.team); const team = teams.filter(t => t === 'r').length > teams.filter(t => t === 'b').length ? 'b' : 'r'; room.players[from] = newPlayer(from, String(m.name).slice(0, 12), null, team); { const c = net.conns[from]; if (c) { for (const id in SIG) if (room.players[id]) c.send({ t: 'sig', id, sig: K.pack(SIG[id]) }); for (const l of NEG) c.send({ t: 'sig', sig: K.pack(l) }); } } feedAll(`${esc(String(m.name).slice(0, 12))} katıldı`); }
    else { p.name = String(m.name).slice(0, 12); }
    pushRoom(); return;
  }
  if (!p) return;
  if (m.t === 'al') { p.al = !!m.on; pushRoom(); return; }
  if (m.t === 'p') { if (room.state === 'end' || room.hit !== 'xr' || ![m.x, m.y, m.z, m.fx, m.fz].every(Number.isFinite)) return; broadcast({ t: 'p', id: from, x: m.x, y: m.y, z: m.z, fx: m.fx, fz: m.fz }); return; }
  if (m.t === 'col') { const q = room.players[m.id]; if (!q || room.state !== 'lobby' || !Array.isArray(m.color) || m.color.length !== 3 || m.color.some(v => typeof v !== 'number' || v < 0 || v > 255)) return; if (!K.unpack(m.sig)) return; q.color = m.color.map(Math.round); broadcast({ t: 'sig', id: m.id, sig: m.sig }); feedAll(`${esc(p.name)}, ${esc(q.name)} adlı oyuncuyu tanıttı`); pushRoom(); return; }
  if (m.t === 'neg') { if (room.state !== 'lobby' || NEG.length >= 8 || !K.unpack(m.sig)) return; broadcast({ t: 'sig', sig: m.sig }); return; }
  if (m.t === 'shot') {
    if (room.state !== 'play' || p.dead) return;
    p.shots += m.n === 0 ? 0 : (m.n || 1);
    const tg = room.players[m.target];
    if (!tg || tg.dead || tg.id === from) return;
    if (room.mode === 'team' && tg.team === p.team) return;
    const dmg = Math.max(1, Math.min(120, m.dmg | 0));
    p.hits++; if (m.part === 'head') p.heads++;
    tg.hp -= dmg;
    let kill = false;
    if (tg.hp <= 0) { tg.hp = 0; tg.dead = true; tg.respawn = 10; tg.by = p.name; tg.deaths++; p.kills++; kill = true; }
    broadcast({ t: 'hit', from, to: tg.id, dmg, part: m.part, kill, fromName: p.name, toName: tg.name, hp: tg.hp });
    pushRoom(); return;
  }
  if (m.t === 'kc') { const msg = { t: 'kc', to: m.to, img: String(m.img).slice(0, 60000), fromName: p.name }; if (m.to === net.myId) clientHandle(msg); else { const c = net.conns[m.to]; if (c && c.open) c.send(msg); } return; }
  if (from !== net.myId) return; // aşağısı yalnız oda sahibi
  if (m.t === 'cfg') { if (room.state !== 'lobby') return; if (m.mode) room.mode = m.mode; if (m.dur) room.dur = m.dur; if (m.tol) room.tol = m.tol; if (m.rk === 'aim' || m.rk === 'all') room.rk = m.rk; if (m.hit === 'cam' || m.hit === 'xr') { room.hit = m.hit; for (const x of Object.values(room.players)) x.al = false; } if (m.team && room.players[m.team]) { const x = room.players[m.team]; x.team = x.team === 'r' ? 'b' : 'r'; } pushRoom(); return; }
  if (m.t === 'start') {
    const n = Object.keys(room.players).length; if (n < 2 || (room.hit === 'xr' ? Object.values(room.players).some(x => !x.al) : n > 2 && Object.values(room.players).some(x => !x.color))) return;
    for (const x of Object.values(room.players)) Object.assign(x, { hp: 100, kills: 0, deaths: 0, hits: 0, shots: 0, heads: 0, dead: false, respawn: 0, by: '' });
    room.state = 'play'; room.remain = room.dur; pushRoom(); return;
  }
  if (m.t === 'end') { endMatch(); return; }
  if (m.t === 'lobby') { room.state = 'lobby'; pushRoom(); return; }
}
function endMatch() { if (!room || room.state !== 'play') return; room.state = 'end'; room.remain = 0; pushRoom(); }
let hostTick = 0;
setInterval(() => {
  if (!net.isHost || !room || room.state !== 'play') return;
  room.remain = Math.max(0, room.remain - .25); let ch = false;
  for (const x of Object.values(room.players)) if (x.dead) { x.respawn -= .25; if (x.respawn <= 0) { x.dead = false; x.hp = 100; x.respawn = 0; ch = true; } }
  if (room.remain <= 0) { endMatch(); return; }
  hostTick++; if (ch || hostTick % 4 === 0) pushRoom();
}, 250);

// ---------- İstemci (herkes) ----------
let prevState = null;
function clientHandle(m, local) {
  if (m.t === 'deny') { leave(true); openMenu(); errMsg(m.why); return; }
  if (m.t === 'room') {
    room = net.isHost ? room : m.room; const r = m.room;
    if (!net.isHost) room = r;
    if (r.p !== 2) { leave(true); openMenu(); errMsg('Oda sahibinin oyunu eski sürüm, güncellemesi gerekiyor.'); return; }
    if ($('mpScan').classList.contains('on')) scanChips();
    localEnd = now() + r.remain * 1000;
    if (r.state !== prevState) { onState(r.state, prevState); prevState = r.state; }
    if (r.state === 'lobby') renderLobby(r);
    if (r.state === 'play') updHud(r);
    if (r.state === 'end') renderEnd(r);
    return;
  }
  if (m.t === 'p') { if (m.id !== net.myId) POS[m.id] = { ...m, t0: now() }; return; }
  if (m.t === 'sig') { const l = K.unpack(m.sig); if (l) { if (m.id) SIG[m.id] = l; else NEG.push(l); if ($('mpScan').classList.contains('on')) scanChips(); } return; }
  if (m.t === 'feed') { feed(m.text); return; }
  if (m.t === 'kc') { if (m.img && /^data:image\/jpeg;base64,/.test(m.img)) { const im = $('dImg'); im.src = m.img; im.style.display = 'block'; } return; }
  if (m.t === 'hit') {
    const me = net.myId;
    const part = m.part === 'head' ? 'KAFADAN' : '';
    if (m.to === me) { SFX.hurt(); vib(m.kill ? 400 : 160); const h = $('hurt'); h.style.opacity = 1; setTimeout(() => h.style.opacity = 0, 250); tag(`${esc(m.fromName)} seni vurdu ${part ? '(KAFA!)' : ''}`, '#ff8a80'); }
    if (m.from === me) { if (!M || !M.popT || now() - M.popT > 1200) dmgPop(m.dmg, m.part === 'head'); if (m.kill) sendKillCam(m.to); if (!M || !M.popT || now() - M.popT > 1200) SFX.hit(); tag((m.kill ? '💀 ' : '') + (m.part === 'head' ? 'KAFA! ' : '') + '-' + m.dmg + ' ' + esc(m.toName), m.kill ? '#ffd54a' : '#fff'); }
    if (m.kill) { feed(`${esc(m.fromName)} 🔫 ${esc(m.toName)}${m.part === 'head' ? ' 🎯' : ''}`); if (m.from === me) { SFX.boom(); } }
  }
}
function onState(st, prev) {
  if (st === 'lobby') { stopMatch(); openLobby(); }
  else if (st === 'play') startMatch();
  else if (st === 'end') { stopMatch(); DA.show('mpEnd'); }
}

// ---------- Ekranlar ----------
function openMenu() {
  DA.show('mpMenu'); $('mpName').value = S.mpName || '';
}
$('bMP').onclick = () => { DA.ac(); errMsg(''); openMenu(); };
$('mpName').oninput = () => { S.mpName = $('mpName').value.slice(0, 12); save(); };
$('mpBot').onclick = () => { DA.ac(); DA.playBot(); };
// ad yazılmadıysa hazır bir ad ver; oyuna girmek ada takılmasın
function adVer() { if (!(S.mpName || '').trim()) { S.mpName = 'Oyuncu' + (10 + Math.floor(Math.random() * 90)); save(); $('mpName').value = S.mpName; } }
$('mpHost').onclick = () => { adVer(); errMsg(''); openMenu(); host(); };
$('mpJoin').onclick = () => { auto = 0; adVer(); join(); };
$('mpHelpB').onclick = () => DA.show('mpHelp');
$('mpHelpX').onclick = openMenu;
function openLobby() { DA.show('mpLobby'); if (room) renderLobby(room); }
// ---------- konumla vuruş (AR) ----------
const POS = {}; let arOk = null, lastPos = 0;
AR.supported().then(v => { arOk = v; if (room && room.state === 'lobby') renderLobby(room); });
function arCard(r) {
  const on = r.hit === 'xr'; $('lbAr').style.display = on ? '' : 'none'; if (!on) { if (AR.active()) AR.stop(); return; }
  const inApp = !!window.Android;
  $('lbArTxt').innerHTML = !arOk ? (inApp ? 'Bu yöntem uygulamada çalışmaz. <b>Chrome</b>\'u aç, adrese <b>starnet25-afk.github.io/sonsiper/ar?k=' + r.code + '</b> yaz.' : 'Bu telefon ya da tarayıcı AR desteklemiyor (Android Chrome + ARCore gerekir).')
    : AR.aligned() ? '✓ Hizalandın. Arkadaşının adı onun üstünde görünüyor mu bak. Kaymışsa tekrar hizalan.' : AR.active() ? 'Herkes <b>aynı noktada</b> dursun, <b>aynı duvara</b> baksın ve <b>HİZALA</b>\'ya bassın (sırayla olur).' : 'Önce AR\'ı aç.';
  $('lbArGo').style.display = arOk ? '' : 'none'; $('lbArGo').textContent = !AR.active() ? 'AR\'ı aç' : AR.aligned() ? '↻ Tekrar hizala' : '📍 HİZALA';
}
$('lbArGo').onclick = async () => {
  if (!AR.active()) { if (!await AR.start(arFrame, arEnded)) { tag('AR açılamadı', '#ff8a80'); $('lbArTxt').textContent = 'AR açılamadı. Chrome\'da Google Play Services for AR yüklü olmalı.'; return; } }
  else if (AR.align()) { send({ t: 'al', on: true }); SFX.pick(); vib(60); }
  else $('lbArTxt').textContent = 'Telefonu dik tutup karşıya bak, sonra tekrar bas.';
  if (room) arCard(room);
};
function arEnded() { if (!room) return; send({ t: 'al', on: false }); if (room.state === 'lobby') arCard(room); else if (room.state === 'play') tag('AR kapandı: odaya dönüp yeniden hizalan', '#ff8a80'); }
// her AR karesinde: yerimi yolla, diğerlerini işaretle
function arFrame() {
  if (!room || room.hit !== 'xr') return; const t = now();
  if (t - lastPos > 90) { const p = AR.pose(); if (p) { lastPos = t; const m = { t: 'p', ...p }; send(m); } }
  if (box.width !== innerWidth || box.height !== innerHeight) { box.width = innerWidth; box.height = innerHeight; }
  const g = box.getContext('2d'); g.clearRect(0, 0, box.width, box.height); g.textAlign = 'center'; g.font = '700 18px Baloo 2, sans-serif';
  for (const x of Object.values(room.players)) {
    const q = POS[x.id]; if (x.id === net.myId || !q || t - q.t0 > 1500) continue;
    // maçta adı yalnız nişan üstündeyken göster (duvar arkasını ele vermesin); odada hep göster (hizalama kontrolü)
    if (room.state === 'play' && !AR.hit(q, true)) continue;
    const s = AR.screen(q); if (!s) continue; const w = (s.bottom - s.top) * .32, col = gearCol(x);
    g.lineWidth = 3; g.strokeStyle = col; g.strokeRect(s.x - w / 2, s.top, w, s.bottom - s.top); g.fillStyle = col; g.fillText(x.name + ' · ' + s.dist.toFixed(1) + ' m', s.x, s.top - 8);
  }
}
// nişan hattındaki en yakın rakip
function arTarget() {
  let best = null; for (const x of Object.values(room.players)) { const q = POS[x.id]; if (x.id === net.myId || x.dead || !q || now() - q.t0 > 1500) continue; if (room.mode === 'team' && x.team === me().team) continue;
    const h = AR.hit(q, !!(W[M.wpn].spread || W[M.wpn].blast)); if (h && (!best || h.dist < best.h.dist)) best = { x, h }; }
  return best;
}
function renderLobby(r) {
  if (!$('mpLobby').classList.contains('on')) return;
  $('lbCode').textContent = r.code; const ps = Object.values(r.players);
  $('lbCnt').textContent = ps.length + '/' + MAXP;
  $('lbList').innerHTML = ps.map(p => `<div class="pl"><div class="sw" style="background:${rgbCss(p.color)}"></div><div class="nm">${esc(p.name)}${p.id === net.myId ? ' (sen)' : ''}${p.id === PREFIX + r.code ? ' 👑' : ''}<div class="muted" style="text-align:left;font-size:13px">${r.hit === 'xr' ? (p.al ? 'hizalandı ✓' : 'henüz hizalanmadı') : p.color ? 'tanıtıldı ✓' : ps.length > 2 ? 'henüz tanıtılmadı' : 'tanıtmak gerekmez'}</div></div>${r.mode === 'team' ? `<button class="tm" data-tm="${esc(p.id)}" style="background:${TEAMC[p.team]}">${TEAMI[p.team]} ${TEAMN[p.team]}</button>` : ''}</div>`).join('');
  const isH = net.isHost;
  $('lbHostOpts').style.display = isH ? 'block' : 'none';
  $('lbStart').style.display = isH ? 'block' : 'none';
  document.querySelectorAll('#lbMode button').forEach(b => { b.classList.toggle('on', b.dataset.v === r.mode); b.onclick = () => send({ t: 'cfg', mode: b.dataset.v }); });
  document.querySelectorAll('#lbTol button').forEach(b => { b.classList.toggle('on', +b.dataset.v === (r.tol || 30)); b.onclick = () => send({ t: 'cfg', tol: +b.dataset.v }); });
  $('lbRakW').style.display = ps.length === 2 ? '' : 'none'; document.querySelectorAll('#lbRak button').forEach(b => { b.classList.toggle('on', b.dataset.v === (r.rk || 'aim')); b.onclick = () => send({ t: 'cfg', rk: b.dataset.v }); });
  document.querySelectorAll('#lbHit button').forEach(b => { b.classList.toggle('on', b.dataset.v === (r.hit || 'cam')); b.onclick = () => send({ t: 'cfg', hit: b.dataset.v }); });
  { const x = r.hit === 'xr'; if (x) $('lbRakW').style.display = 'none'; $('lbTol').style.display = $('lbTol').previousElementSibling.style.display = x ? 'none' : ''; $('lbScan').style.display = x ? 'none' : ''; arCard(r); }
  document.querySelectorAll('#lbDur button').forEach(b => { b.classList.toggle('on', +b.dataset.v === r.dur); b.onclick = () => send({ t: 'cfg', dur: +b.dataset.v }); });
  if (isH) $('lbList').querySelectorAll('[data-tm]').forEach(b => b.onclick = () => send({ t: 'cfg', team: b.dataset.tm }));
  const noCol = ps.filter(p => !p.color).length;
  const xr = r.hit === 'xr', miss = xr ? ps.filter(p => !p.al).map(p => p.name) : ps.length > 2 ? ps.filter(p => !p.color).map(p => p.name) : [];
  $('lbScan').style.opacity = ps.length >= 2 ? 1 : .55;
  $('lbInfo').textContent = ps.length < 2 ? 'Arkadaşlarının katılmasını bekle…' : xr && miss.length ? `Hizalanmayan: ${miss.join(', ')}. Herkes aynı noktadan hizalanınca maç başlar.` : miss.length ? `Tanıtılmayan: ${miss.join(', ')}. "Rakipleri kamerayla tanıt" ile birbirinizi çekin, herkes tanıtılınca maç başlar.` : (!isH ? 'Oda sahibi maçı başlatacak…' : xr ? 'Herkes hizalandı, başlatın! Sonra ayrılın.' : ps.length === 2 ? (r.rk === 'all' ? 'Hazır, başlatın! Kamerada gördüğün kişi rakibindir.' : 'Hazır, başlatın! Telefonunu sana doğrultan kişi rakibindir.') : 'Hazırsanız başlatın! Herkes farklı renk giyerse daha iyi olur.');
  const can = ps.length >= 2 && !miss.length; $('lbStart').disabled = !can; $('lbStart').style.opacity = can ? 1 : .5;
}
$('lbShare').onclick = () => {
  const t = `🎮 Son Siper'de kamerayla karşı karşıya gel! ${room && room.hit === 'xr' ? `Linke dokun, odaya gir:\nhttps://starnet25-afk.github.io/sonsiper/ar?k=${net.code}` : `Uygulaman varsa bu linke dokun:\nhttps://sonsiper.51bolge.workers.dev/?k=${net.code}\n\nUygulaman yoksa ya da açılmazsa bunu:\nhttps://starnet25-afk.github.io/sonsiper/?k=${net.code}`}\n(Kod: ${net.code})`;
  if (window.Android && Android.share) { Android.share(t); return; }
  const copy = () => { try { navigator.clipboard.writeText(t); $('lbShare').textContent = 'Kopyalandı ✓'; } catch (e) { location.href = 'https://wa.me/?text=' + encodeURIComponent(t); } };
  if (navigator.share) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
};
$('lbStart').onclick = () => send({ t: 'start' });
$('lbScan').onclick = () => { if (!room || Object.keys(room.players).length < 2) { $('lbInfo').textContent = 'Önce arkadaşın odaya katılsın, sonra onu kameraya tut.'; SFX.empty(); return; } openScan(); };
$('lbLeave').onclick = () => { leave(); openMenu(); };
$('enAgain').onclick = () => { if (net.isHost) send({ t: 'lobby' }); };
$('enLeave').onclick = () => { leave(); openMenu(); };
function leave(silent) { stopMatch(); AR.stop(); AR.unalign(); for (const k in POS) delete POS[k]; closeNet(); prevState = null; }
// rütbe: maçta vurulan sayısına göre
const RUT = ['Er', 'Onbaşı', 'Çavuş', 'Teğmen', 'Üsteğmen', 'Yüzbaşı', 'Binbaşı', 'Yarbay', 'Albay', 'General'];
function rutbe(k, sinir = [0, 5, 12, 20, 30, 45, 65, 90, 120, 160]) { let i = sinir.length - 1; while (i && k < sinir[i]) i--; return RUT[i]; }
function renderEnd(r) {
  const ps = Object.values(r.players).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || b.hits - a.hits);
  const score = p => p.kills * 100 + p.hits * 5 + p.heads * 10;
  let title = 'MAÇ BİTTİ';
  if (r.mode === 'team') {
    const k = t => ps.filter(p => p.team === t).reduce((a, p) => a + p.kills, 0); const R = k('r'), B = k('b');
    title = R === B ? 'BERABERE!' : (R > B ? '💀 ASİ ÇETE KAZANDI' : '🛡️ ÖZEL TİM KAZANDI') + ` (${R}-${B})`;
  } else if (ps[0]) title = (ps[0].id === net.myId ? '🏆 KAZANDIN!' : '🏆 ' + esc(ps[0].name) + ' KAZANDI');
  $('enT').innerHTML = title;
  $('enRes').innerHTML = `<table class="sb"><tr><th>#</th><th>Oyuncu</th><th>Rütbe</th><th>💀 Eleme</th><th>☠ Ölüm</th><th>🎯 İsabet</th><th>Kafa</th><th>Puan</th><th>🪙</th></tr>` +
    ps.map((p, i) => `<tr style="${p.id === net.myId ? 'color:#ffd54a' : ''}"><td>${i + 1}</td><td>${r.mode === 'team' ? (TEAMI[p.team] + ' ') : ''}${esc(p.name)}</td><td>${rutbe(p.kills, [0, 1, 3, 5, 7, 9, 12, 15, 18, 22])}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${p.shots ? Math.round(100 * p.hits / p.shots) : 0}%</td><td>${p.heads}</td><td>${score(p)}</td><td>${p.kills * 25 + p.hits * 2}</td></tr>`).join('') + '</table>';
  $('enAgain').style.display = net.isHost ? 'block' : 'none';
  $('enWait').textContent = net.isHost ? '' : 'Oda sahibi rövanş başlatabilir…';
  const me = r.players[net.myId];
  if (me && !paid) { S.coins += me.kills * 25 + me.hits * 2; save(); paid = true; }
}

// ---------- Maç ----------
let M = null; // yerel maç durumu
let paid = false;
function startMatch() {
  DA.show(null); hud.classList.add('on'); $('hud').classList.remove('on');
  paid = false;
  M = { gren: 2, am: {}, seen: now(), wpn: null, ammo: 0, cool: 0, reload: 0, firing: false, zoom: false, recoil: 0, raf: 0, last: now(), detT: 0, res: null, tagT: 0, auto: [] };
  setW(S.owned.includes(S.weapon) ? S.weapon : 'tabanca'); window.__gunOn = true;
  DA.SC.hpFn = () => { const p = me(); return p ? p.hp : 100; }; DA.SC.distFn = mpDist;
  DA.pkStart(() => { M.am[M.wpn].mags++; ammoUI(); }); window.__needAmmo = () => !!(M && M.ammo === 0 && M.am[M.wpn] && M.am[M.wpn].mags === 0);
  const xr = room.hit === 'xr'; $('mGren').style.display = xr ? 'none' : ''; // el bombası henüz yalnız kamera yönteminde
  if (xr) { DA.stopCam(); if (!AR.aligned()) tag('AR kapalı: odaya dönüp hizalan', '#ff8a80'); }
  else DA.startCam(true).then(ok => { if (!ok) tag('Kamera açılamadı!', '#ff8a80'); });
  const mine = me(), tm = room && room.mode === 'team' && mine;
  $('mMsg').innerHTML = '<span class="ban">' + (tm ? `${TEAMI[mine.team]} ${TEAMN[mine.team]}` : 'HERKES BİRBİRİNE') + '</span>' + (tm ? '<div style="font:700 15px Baloo 2;color:#ffd54a;margin-top:6px">Karşı takımı vur!</div>' : ''); setTimeout(() => { $('mMsg').innerHTML = ''; }, 2500);
  SFX.wave();
  if (!xr) loadPose().then(() => { }).catch(() => tag('Yapay zekâ yüklenemedi', '#ff8a80'));
  const loop = () => { if (!M) return; M.raf = requestAnimationFrame(loop); step(); };
  loop();
}
function stopMatch() {
  if (!M) return; cancelAnimationFrame(M.raf); M = null; window.__gunOn = false; window.__needAmmo = null; DA.pkStop(); DA.Gun3D.setVisible(true); DA.Gun3D.setAim(false);
  hud.classList.remove('on'); dead.classList.remove('on'); DA.scSet(false); DA.SC.hpFn = () => DA.S && window.__G ? window.__G.hp : 100; DA.SC.distFn = DA.SC.droneDist; video.style.transform = '';
  DA.stopCam(); const bx = box.getContext('2d'); bx.clearRect(0, 0, box.width, box.height);
  $('mpPause').classList.remove('on');
}
const START_MAGS = { agir: 4, seri: 4, bullpup: 3, tamburlu: 2, tabanca: 4, tufek: 3, pompali: 3, keskin: 3, altipatlar: 5, hafif: 4, makineli: 1, roket: 3 };
function setW(k) {
  if (M.wpn && M.am[M.wpn]) M.am[M.wpn].ammo = M.ammo;
  M.wpn = k; if (!M.am[k]) M.am[k] = { ammo: W[k].mag, mags: START_MAGS[k] }; M.ammo = M.am[k].ammo; M.reload = 0; setZoom(false);
  DA.Gun3D.setGun(k);
  const o = DA.WK, nx = o[(o.indexOf(k) + 1) % o.length]; $('mSwap').style.display = o.length > 1 ? 'flex' : 'none'; $('mSwap').querySelector('svg').innerHTML = DA.gunSVG(nx, false); ammoUI();
}
function zfM() { return 1; }
function zHit() { return zfM() * (DA.SC.on ? DA.SC.z : 1); }
function setZoom(on) { if (!M) return; M.zoom = !!on; const sc = M.zoom; DA.SC.lv = W[M.wpn].zoom ? [3, 6] : [2, 4]; if (DA.SC.i >= DA.SC.lv.length) DA.SC.i = 0; DA.Gun3D.setVisible(!sc); DA.Gun3D.setAim(M.zoom && !sc); $('mXh').style.opacity = M.zoom ? 0 : 1; $('mZoom').classList.toggle('on', M.zoom); DA.scSet(sc); video.style.transform = M.zoom ? `scale(${zfM()})` : ''; }
function ammoUI() { if (!M || !M.am[M.wpn]) return; DA.ammoUI({ ammo: M.ammo, mag: W[M.wpn].mag, mags: M.am[M.wpn].mags, reloading: M.reload > 0, pre: 'm' }); }
function reload() { if (!M || M.reload > 0 || M.ammo === W[M.wpn].mag) return; if (M.am[M.wpn].mags <= 0) { ammoUI(); return; } M.reload = W[M.wpn].reload; setZoom(false); DA.Gun3D.reload(W[M.wpn].reload); SFX.reload(); $('mRbar').style.display = 'block'; }
function me() { return room && room.players[net.myId]; }
function tag(t, c) { const e = $('mpTag'); e.innerHTML = t; e.style.color = c || '#fff'; if (M) M.tagT = 1.6; else setTimeout(() => e.innerHTML = '', 1600); }
function feed(t) { const f = $('mpFeed'); const d = document.createElement('div'); d.innerHTML = t; f.prepend(d); setTimeout(() => d.remove(), 5000); while (f.children.length > 4) f.lastChild.remove(); }
function updHud(r) {
  const p = r.players[net.myId]; if (!p) return;
  $('mHp').textContent = p.hp; $('mHpF').style.height = p.hp + '%'; $('mHpF').style.background = p.hp > 30 ? '#fff' : '#ff5a4a';
  $('mK').textContent = p.kills;
  $('mTeam').style.display = r.mode === 'team' ? 'inline-block' : 'none';
  if (r.mode === 'team') { const k = t => Object.values(r.players).filter(x => x.team === t).reduce((a, x) => a + x.kills, 0); $('mTeam').innerHTML = `<span style="color:${TEAMC[p.team]}">${TEAMI[p.team]} ${TEAMN[p.team]}</span> &nbsp;🛡️${k('b')}–${k('r')}💀`; }
  if (M) { if (M.wasDead && !p.dead) M.gren = 2; M.wasDead = p.dead; grUIM(); }
  dead.classList.toggle('on', p.dead); if (!p.dead) { $('dImg').style.display = 'none'; } if (p.dead) { $('dBy').textContent = (p.by ? p.by + ' seni eledi' : ''); $('dT').textContent = Math.ceil(p.respawn); M && setZoom(false); }
}
// Her kişi kareler boyunca izlenir; ağır denetimler (insan mı, kim) sırayla yapılıp ortalanır
function track(g) {
  const b = g.body, x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, h = b.y1 - b.y0, t = now(); let r = null, m = .4; M.tr = (M.tr || []).filter(q => t - q.t < 1000);
  for (const q of M.tr) { if (q.f === M.fr) continue; const d = Math.hypot(q.x - x, q.y - y) / Math.max(h, q.h) + Math.abs(Math.log(h / q.h)) * .25; if (d < m) { m = d; r = q; } }
  if (!r) M.tr.push(r = { aim0: 0, aimN: 0, aimL: -1e9, as: 0, n: 0, hum: 0, sc: {}, neg: 0, next: 0, who: null, id: 0 }); Object.assign(r, { x, y, h, t, f: M.fr }); g.tr = r;
  if (g.aim) { if (t - r.aimL > 1500) { r.aim0 = t; r.aimN = 0; } r.aimL = t; r.aimN++; } r.aimed = !!g.aim && r.aimN >= 3 && t - r.aim0 > 900; // en az 3 karede, yaklaşık 1 sn doğrultmuş olmalı
}
// uzaktaki küçük ve bulanık kişi daha düşük puan alır; kıyafeti çok iyi tutan için de eşik biraz iner
const isHuman = g => !!g.tr && g.tr.n > 0 && g.tr.hum >= (g.body.y1 - g.body.y0 < 90 ? .54 : g.tr.who && g.tr.bs >= .9 ? .56 : HUMAN);
// tek rakip varsa döner: kamerada gördüğün her insan odur
function solo() { const o = Object.values(room.players).filter(p => p.id !== net.myId); return o.length === 1 ? o[0] : null; }
// telefonunu bize doğrultan kişi rakiptir: kıyafeti sessizce öğrenilir, sonra arkadan ve uzaktan da tanınır (her maç sıfırdan)
function learn(g, d) {
  const r = g.tr, L = M.auto, vw = video.videoWidth, vh = video.videoHeight;
  const sc = L.length ? K.score(d, L) : 0; r.as = r.as ? r.as * .55 + sc * .45 : sc;
  const mine = r.aimed && r.hum >= HUMAN && (L.length < 16 || sc >= .6); // başka biri doğrultursa (kıyafeti çok farklı) karışmasın
  if (mine) { const set = K.GAINS.map(q => K.desc(video, K.regions(g), vw, vh, q)).filter(Boolean); if (set.length === K.GAINS.length) { L.push(...set); if (L.length > 48) L.splice(16, set.length); } }
  return mine || (L.length >= 8 && r.as >= TOL(room.tol || 30) - (r.who ? .03 : 0));
}
function check(g) { // ağır denetim
  const r = g.tr, vw = video.videoWidth, vh = video.videoHeight; let h = K.human(video, g.body, vw, vh); if (h === null) h = 1; r.hum = r.n ? r.hum * .6 + h * .4 : h; r.n++;
  if (r.hum >= HUMAN - .1) { const d = K.desc(video, K.regions(g), vw, vh); if (d) { const e = (a, v) => r.id ? a * .55 + v * .45 : v; let bs = 0, best = null;
    for (const p of Object.values(room.players)) { if (p.id === net.myId || !SIG[p.id]) continue; const s = r.sc[p.id] = e(r.sc[p.id] || 0, K.score(d, SIG[p.id])); if (s > bs) { bs = s; best = p.id; } }
    r.neg = NEG.length ? e(r.neg, Math.max(...NEG.map(l => K.score(d, l)))) : 0; r.id++; r.bs = bs; r.who = bs >= TOL(room.tol || 30) - (r.who === best ? .03 : 0) && bs > r.neg ? best : null;
    const o = solo(); if (o && !SIG[o.id]) r.who = r.neg < TOL(room.tol || 30) && (room.rk === 'all' || learn(g, d)) ? o.id : null; } } // iki kişilik maçta tanıtma gerekmez
  r.next = now() + (r.n < 3 ? 120 : r.aimed && M.auto.length < 16 ? 300 : r.who ? 700 : 400);
}
function identify(g) { if (!g || !g.tr || !room) return null; if (!g.tr.n) check(g); return isHuman(g) && g.tr.who && room.players[g.tr.who] || null; }
function gearCol(p) { if (!room || !p) return '#777'; if (room.mode === 'team') return TEAMC[p.team]; const ids = Object.keys(room.players); return FFAC[Math.max(0, ids.indexOf(p.id)) % FFAC.length]; }
function drawGear(c, g, who, X, Y, s, d, hot) {
  const col = gearCol(who), k = g.k, line = hot ? '#ff3b2f' : 'rgba(0,0,0,.65)', lw = (hot ? 4 : 2) * d;
  if (k.ls.ok && k.rs.ok) {
    const noHip = !(k.lh.ok && k.rh.ok);
    const L = k.ls.x < k.rs.x ? [k.ls, k.rs, k.rh, k.lh] : [k.rs, k.ls, k.lh, k.rh];
    const ex = g.sw * .12;
    const p0 = [L[0].x - ex, L[0].y - g.sw * .06], p1 = [L[1].x + ex, L[1].y - g.sw * .06];
    const p2 = noHip ? [L[1].x, L[1].y + g.sw * 1.25] : [L[2].x + ex * .6, L[2].y], p3 = noHip ? [L[0].x, L[0].y + g.sw * 1.25] : [L[3].x - ex * .6, L[3].y];
    c.beginPath(); c.moveTo(X(p0[0]), Y(p0[1])); c.lineTo(X(p1[0]), Y(p1[1])); c.lineTo(X(p2[0]), Y(p2[1])); c.lineTo(X(p3[0]), Y(p3[1])); c.closePath();
    c.globalAlpha = .72; c.fillStyle = col; c.fill(); c.globalAlpha = 1; c.strokeStyle = line; c.lineWidth = lw; c.stroke();
    const mx = (p0[0] + p1[0]) / 2, h = Math.abs(p3[1] - p0[1]), w = Math.abs(p1[0] - p0[0]), my = p0[1] + h / 2;
    c.fillStyle = 'rgba(0,0,0,.35)';
    for (const fx of [-.3, 0, .3]) c.fillRect(X(mx + fx * w - w * .1), Y(my + h * .1), w * .2 * s * d, h * .22 * s * d);
    c.beginPath(); c.moveTo(X(mx - w * .2), Y(p0[1])); c.lineTo(X(mx), Y(p0[1] + h * .18)); c.lineTo(X(mx + w * .2), Y(p0[1])); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2 * d; c.stroke();
    if (room && room.mode === 'team') { c.font = `${Math.max(12, w * .3 * s) * d}px sans-serif`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(TEAMI[who.team], X(mx), Y(my)); }
  }
  if (g.head) {
    const hx = g.head.x, hy = g.head.y, r = g.head.r;
    c.beginPath(); c.ellipse(X(hx), Y(hy - r * .02), r * 1.25 * s * d, r * 1.15 * s * d, 0, Math.PI, 0); c.closePath();
    c.fillStyle = col; c.globalAlpha = .92; c.fill(); c.globalAlpha = 1; c.strokeStyle = line; c.lineWidth = lw; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(X(hx - r * 1.35), Y(hy - r * .08), r * 2.7 * s * d, r * .2 * s * d);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(X(hx - r * .4), Y(hy - r * .75), r * .35 * s * d, r * .14 * s * d, -.4, 0, Math.PI * 2); c.fill();
  }
}
function opponents() { const r = room, m = me(); if (!r || !m) return []; return Object.values(r.players).filter(p => p.id !== m.id && !p.dead && !(r.mode === 'team' && p.team === m.team)); }
function step() {
  const t = now(), dt = Math.min(.05, (t - M.last) / 1000); M.last = t;
  if (M.cool > 0) M.cool -= dt;
  if (M.reload > 0) { M.reload -= dt; $('mRbar').firstElementChild.style.width = (100 * (1 - M.reload / W[M.wpn].reload)) + '%'; if (M.reload <= 0) { M.reload = 0; M.ammo = W[M.wpn].mag; M.am[M.wpn].mags--; $('mRbar').style.display = 'none'; SFX.reload(); } ammoUI(); }
  if (M.firing && W[M.wpn].auto) fire();
  M.recoil = Math.max(0, M.recoil - dt * 8); $('mGun').style.transform = `translate(${M.recoil * 6}px,${M.recoil * 14}px) rotate(${-M.recoil * 8}deg)`;
  if (M.tagT > 0) { M.tagT -= dt; if (M.tagT <= 0) $('mpTag').innerHTML = ''; }
  const rem = Math.max(0, (localEnd - t) / 1000); $('mTime').textContent = Math.floor(rem / 60) + ':' + String(Math.floor(rem % 60)).padStart(2, '0');
  // poz algılama ~12 fps
  const cam = pose && !(room && room.hit === 'xr');
  if (cam && t - M.detT > 80) { M.detT = t; const r = detect(video); if (r) setRes(r); heavy(t); drawBoxes(); if ((M.geo || []).some(isHuman)) M.seen = t; }
  const mm = me(); if (cam && mm && !mm.dead && t - M.seen > 7000 && !(M.tagT > 0)) { tag('OYUNCUYU GÖRÜŞTE TUT', '#9fd3ff'); M.seen = t - 3000; }
}
// kare başına en çok bir ağır iş: sırası gelen kişiyi denetle ya da pozun kaçırdığı uzaktaki kişiyi ara
function heavy(t) {
  if (t < (M.hvy || 0)) return; heavy1(t); const c = now() - t; if (c > 8) M.hvy = now() + Math.min(600, c * 3); // yavaş telefonda oyunu kasmasın
}
function heavy1(t) {
  const l = (M.geo || []).filter(g => g.tr && g.tr.next <= t).sort((a, b) => a.tr.next - b.tr.next); if (l.length) { check(l[0]); return; }
  if (t - (M.farT || 0) > ((M.geo || []).some(isHuman) ? 1100 : 450)) { M.farT = t; const vw = video.videoWidth, vh = video.videoHeight, b = vw && K.find(video, vw, vh); M.far = b ? { b, t } : null; }
}
function setRes(x) {
  M.res = x; M.resT = now(); M.fr = (M.fr || 0) + 1; const vw = video.videoWidth, vh = video.videoHeight; M.geo = (x.landmarks || []).map(l => poseGeom(l, vw, vh)).filter(Boolean);
  const f = M.far; if (f && now() - f.t < 1200) { const c = (f.b.x0 + f.b.x1) / 2, y = (f.b.y0 + f.b.y1) / 2; if (!M.geo.some(g => c > g.body.x0 && c < g.body.x1 && y > g.body.y0 && y < g.body.y1)) M.geo.push(boxGeom(f.b, vh)); }
  M.geo.forEach(track); M.ids = M.geo.map(g => g.tr.n ? identify(g) : null);
}
function persons() {
  if (M && pose && now() - (M.resT || 0) > 200) { const x = detect(video); if (x) setRes(x); }
  if (!M || !M.res || now() - M.resT > 700) return [];
  return M.geo || [];
}
function mpDist() { // kameradaki kişiye yaklaşık mesafe (gövde boyundan)
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null; const h = hitTest(); let g = h && h.g;
  if (!g) { let bd = 1e9; for (const x of persons()) { const b = x.body, dd = Math.hypot((b.x0 + b.x1) / 2 - vw / 2, (b.y0 + b.y1) / 2 - vh / 2); if (dd < bd) { bd = dd; g = x; } } }
  if (!g || !g.torso) return null; const th = g.torso.y1 - g.torso.y0; if (th < 4) return null;
  return .5 * Math.max(vw, vh) * .77 / th;
}
function drawBoxes() {
  const d = Math.min(devicePixelRatio, 2); if (box.width !== innerWidth * d) { box.width = innerWidth * d; box.height = innerHeight * d; }
  const c = box.getContext('2d'); c.clearRect(0, 0, box.width, box.height);
  if (!M || !video.videoWidth) return;
  const vw = video.videoWidth, vh = video.videoHeight;
  const aim = hitTest();
  const ids = M.ids || [];
  const pass = z => { const s = Math.max(innerWidth / vw, innerHeight / vh) * z;
  const X = x => (innerWidth / 2 + (x - vw / 2) * s) * d, Y = y => (innerHeight / 2 + (y - vh / 2) * s) * d;
  persons().forEach((g, i) => {
    if (!isHuman(g)) return; const on = aim && aim.g === g, who = ids[i], b = g.body;
    const mate = who && room && room.mode === 'team' && me() && who.team === me().team;
    if (who && S.gear !== false) drawGear(c, g, who, X, Y, s, d, on && !mate);
    else { const bx0 = X(b.x0), by0 = Y(b.y0), bx1 = X(b.x1), by1 = Y(b.y1), L = Math.min(bx1 - bx0, by1 - by0) * .18; c.strokeStyle = on ? 'rgba(255,90,60,.95)' : 'rgba(255,255,255,.55)'; c.lineWidth = 3 * d; c.beginPath(); for (const [x, y, sx, sy] of [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]]) { c.moveTo(x + sx * L, y); c.lineTo(x, y); c.lineTo(x, y + sy * L); } c.stroke(); }
    c.font = `800 ${15 * d}px "Baloo 2",sans-serif`; c.textAlign = 'center';
    const lx = (X(b.x0) + X(b.x1)) / 2, ly = (g.head ? Y(g.head.y - g.head.r * 1.15) : Y(b.y0)) - 8 * d;
    const lbl = who ? (who.dead ? '💀 ' : '') + who.name : g.tr.id < 2 ? '…' : solo() && room.rk !== 'all' && M.auto.length < 8 && !SIG[solo().id] ? '?' : 'Oyunda değil';
    c.fillStyle = 'rgba(0,0,0,.6)'; const tw = c.measureText(lbl).width; c.fillRect(lx - tw / 2 - 6 * d, ly - 16 * d, tw + 12 * d, 21 * d);
    c.fillStyle = !who ? '#bbb' : mate ? '#8cc8ff' : '#fff'; c.textAlign = 'center'; c.fillText(lbl, lx, ly);
  }); };
  pass(zfM());
  const SC = DA.SC; if (SC.on && SC.geo) { c.save(); c.beginPath(); SC.geo.pts.forEach((p, i) => i ? c.lineTo(p[0] * d, p[1] * d) : c.moveTo(p[0] * d, p[1] * d)); c.closePath(); c.clip(); c.clearRect(0, 0, box.width, box.height); pass(SC.z); c.restore(); }
  c.setLineDash([]);
  $('mXh').querySelector('circle').setAttribute('stroke', aim ? '#ff3b2f' : '#fff');
}
function dmgPop(n, head) { if (DA.SC.on) { DA.scDmg(n, false, head); return; } const p = (M && M.lastHit) || { x: innerWidth / 2 + 50, y: innerHeight / 2 - 30 }; const e = document.createElement('div'); e.className = 'dmg' + (head ? ' head' : ''); e.textContent = n; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 950); }
function sendKillCam(to) {
  try { const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return; const c = document.createElement('canvas'), k = 260 / Math.min(vw, vh); c.width = Math.round(vw * k); c.height = Math.round(vh * k);
    const x = c.getContext('2d'); x.drawImage(video, 0, 0, c.width, c.height); const sw = c.height; const c2 = document.createElement('canvas'); c2.width = c2.height = sw; c2.getContext('2d').drawImage(c, (c.width - sw) / 2, 0, sw, sw, 0, 0, sw, sw);
    send({ t: 'kc', to, img: c2.toDataURL('image/jpeg', .55) }); } catch (e) { }
}
function hitTest() {
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null;
  const z = zHit(), s = Math.max(innerWidth / vw, innerHeight / vh) * z, tol = 10 / s;
  const cx = vw / 2, cy = vh / 2; let best = null;
  for (const g of persons()) {
    let part = null;
    if (g.head && Math.hypot(cx - g.head.x, cy - g.head.y) < g.head.r + tol) part = 'head';
    else if (cx > g.body.x0 - tol && cx < g.body.x1 + tol && cy > g.body.y0 - tol && cy < g.body.y1 + tol) part = 'body';
    if (!part) continue; if (g.tr && !g.tr.n) check(g); if (!isHuman(g)) continue; const w = !!g.tr.who; // palto gibi eşyalar mermiyi tutmaz
    if (!best || w > best.w || (w === best.w && g.area > best.g.area)) best = { g, part, w };
  }
  if ((W[M.wpn].spread || W[M.wpn].blast) && !best) { // pompalı: yakına biraz tolerans
    for (const g of persons()) { if (!isHuman(g)) continue; const b = g.body, m = (b.x1 - b.x0) * .35; if (cx > b.x0 - m && cx < b.x1 + m && cy > b.y0 - m && cy < b.y1 + m) best = { g, part: 'body' }; }
  }
  return best;
}
function fire() {
  if (!M || M.reload > 0 || M.cool > 0) return;
  const p = me(); if (!p || p.dead || !room || room.state !== 'play') return;
  if (M.ammo <= 0) { SFX.empty(); reload(); ammoUI(); return; }
  const w = W[M.wpn]; M.ammo--; M.cool = w.rate; M.recoil = 1; DA.Gun3D.fire(); DA.shake(DA.SHK[M.wpn] || 3); SFX[M.wpn](); vib(w.auto ? 18 : 40); ammoUI();
  if (M.ammo === 0) setTimeout(() => { if (M && M.ammo === 0 && M.reload <= 0) reload(); }, 250);
  if (room.hit === 'xr') { // konumla vuruş
    const a = arTarget(); if (!a) { send({ t: 'shot', target: null }); return; }
    let [bd, hd] = PD[M.wpn], dmg = a.h.head ? hd : bd; if (w.spread) dmg = Math.round(dmg * Math.max(.3, Math.min(1, 1.3 - a.h.dist / 15)));
    const hm = $('mHm'); hm.setAttribute('opacity', 1); setTimeout(() => hm.setAttribute('opacity', 0), 160); M.lastHit = { x: innerWidth / 2 + 40, y: innerHeight / 2 };
    M.popT = now(); dmgPop(Math.min(dmg, a.x.hp || dmg), a.h.head); SFX.hit(); send({ t: 'shot', target: a.x.id, part: a.h.head ? 'head' : 'body', dmg }); return;
  }
  const h = hitTest(); if (w.blast) DA.launch(null, null, .32);
  if (!h) { send({ t: 'shot', target: null }); return; }
  const target = identify(h.g);
  if (!target) { tag(solo() && room.rk !== 'all' && M.auto.length < 8 && !SIG[solo().id] ? '❓ Sana telefon doğrultunca tanırım' : '🚫 Oyunda değil', '#ffb74d'); send({ t: 'shot', target: null }); return; }
  if (target.dead) { tag(esc(target.name) + ' zaten elendi', '#bbb'); send({ t: 'shot', target: null }); return; }
  if (room.mode === 'team' && target.team === p.team) { tag('Takım arkadaşın!', '#9fd3ff'); send({ t: 'shot', target: null }); return; }
  let [bd, hd] = PD[M.wpn]; let dmg = h.part === 'head' ? hd : bd;
  if (w.spread) dmg = Math.round(dmg * Math.max(.3, Math.min(1, h.g.h / .7)));
  const hm = $('mHm'); hm.setAttribute('opacity', 1); setTimeout(() => hm.setAttribute('opacity', 0), 160);
  { const vw = video.videoWidth, vh = video.videoHeight, sc = Math.max(innerWidth / vw, innerHeight / vh) * zfM(), pt = h.part === 'head' && h.g.head ? h.g.head : { x: (h.g.body.x0 + h.g.body.x1) / 2, y: h.g.body.y0 + (h.g.body.y1 - h.g.body.y0) * .3 };
    M.lastHit = { x: innerWidth / 2 + (pt.x - vw / 2) * sc + 40, y: innerHeight / 2 + (pt.y - vh / 2) * sc }; }
  const go = () => { if (!M || !room) return; M.popT = now(); dmgPop(Math.min(dmg, target.hp || dmg), h.part === 'head'); SFX.hit(); send({ t: 'shot', target: target.id, part: h.part, dmg }); };
  w.blast ? setTimeout(go, 330) : go(); // roketin varış süresi
}
const fb = $('mFire');
fb.addEventListener('pointerdown', e => { e.preventDefault(); if (!M) return; M.firing = true; fire(); });
const fu = () => { if (M) M.firing = false; };
fb.addEventListener('pointerup', fu); fb.addEventListener('pointerleave', fu); fb.addEventListener('pointercancel', fu);
$('mreload').onclick = reload;
function grUIM() { if (!M) return; $('mgrn').textContent = M.gren; $('mGren').classList.toggle('off', !(M.gren > 0)); }
function grenadeM() {
  const p = me(); if (!M || !p || p.dead || !room || room.state !== 'play' || !(M.gren > 0) || now() - (M.grT || 0) < 1200) return;
  M.gren--; M.grT = now(); grUIM(); setZoom(false); DA.Gun3D.throwG(); SFX.reload();
  setTimeout(() => DA.throwGren(pos => {
    if (!M || !room) return; const sp = DA.projScreen(pos); if (!sp.on) return;
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return; const s = Math.max(innerWidth / vw, innerHeight / vh) * zfM();
    const vx = vw / 2 + (sp.x - innerWidth / 2) / s, vy = vh / 2 + (sp.y - innerHeight / 2) / s;
    const me_ = me(); let any = false;
    persons().forEach(g => {
      const b = g.body, mx = (b.x1 - b.x0) * .45, my = (b.y1 - b.y0) * .3; if (vx < b.x0 - mx || vx > b.x1 + mx || vy < b.y0 - my || vy > b.y1 + my) return;
      const tg = identify(g); if (!tg || tg.dead || (room.mode === 'team' && me_ && tg.team === me_.team)) return;
      const cxp = (b.x0 + b.x1) / 2, dn = Math.min(1, Math.abs(vx - cxp) / ((b.x1 - b.x0) / 2 + mx)); const dmg = Math.round(70 - 40 * dn);
      any = true; M.lastHit = { x: sp.x + 30, y: sp.y - 40 }; M.popT = now(); dmgPop(Math.min(dmg, tg.hp || dmg), false);
      send({ t: 'shot', target: tg.id, part: 'body', dmg, n: 0 });
    });
    if (any) { const hm = $('mHm'); hm.setAttribute('opacity', 1); setTimeout(() => hm.setAttribute('opacity', 0), 200); }
  }), 230);
}
$('mGren').onclick = e => { e.stopPropagation(); grenadeM(); };
$('mSwap').onclick = () => { if (!M) return; DA.pickW(DA.WK, M.wpn, k => { if (!M) return; setW(k); SFX.reload(); }); };
$('mZoom').onclick = () => setZoom(!(M && M.zoom));
$('mPause').onclick = () => { DA.show('mpPause'); $('mpEndB').style.display = net.isHost ? 'block' : 'none'; };
$('mpRes').onclick = () => DA.show(null);
$('mpEndB').onclick = () => { DA.show(null); send({ t: 'end' }); };
$('mpQuit').onclick = () => { leave(); openMenu(); };
let lastShake = 0;
addEventListener('devicemotion', e => { const a = e.acceleration; if (!M || !a || a.x == null) return; const m = Math.hypot(a.x, a.y, a.z), t = now(); if (m > 17 && t - lastShake > 900) { lastShake = t; reload(); } });

// geri tuşu
const oldBack = window.androidBack;
window.androidBack = () => {
  const on = id => $(id).classList.contains('on');
  if (M) { if (on('mpPause')) DA.show(null); else { DA.show('mpPause'); $('mpEndB').style.display = net.isHost ? 'block' : 'none'; } return 1; }
  if (on('mpScan')) { closeScan(); backFromSelf(); return 1; }
  if (on('mpHelp')) { openMenu(); return 1; }
  if (on('mpLobby') || on('mpEnd')) { leave(); openMenu(); return 1; }
  if (on('mpMenu')) { DA.show('menu'); return 1; }
  if (on('coMenu')) { openMenu(); return 1; }
  if (on('coLobby')) { $('coX').click(); return 1; }
  return oldBack();
};
window.__mp = { net, get room() { return room; }, get M() { return M; }, loadPose, detect, poseGeom, sampleColor, hitTest: () => M && hitTest(), persons: () => M ? persons() : [], fire, colName, SIG, get NEG() { return NEG; }, K };
export { WSPeer, PJ, USE_WS, PREFIX, peerOpts, netErr, esc, rutbe };
