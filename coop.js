// Son Siper - aynı cephede 2-4 kişi: oda sahibi düşmanları yönetir ve herkesin durumunu dağıtır, misafirler aynısını görür
import * as His from './his.js';
import * as Ko from './konus.js';
import { WSPeer, PJ, USE_WS, PREFIX, peerOpts, netErr, esc, rutbe } from './mp.js';
let X, THREE, CO, G, DA, S, $;
const SITE = 'https://starnet25-afk.github.io/sonsiper', WEB = !window.Android, MAX = 4, PROTO = 4;
const N = { auto: 0, peers: [], conn: null, host: false, code: '', me: 0, mode: 'zombi', st: '', tok: 0, last: 0 };
// M: öteki oyuncular. Anahtar yerel numara: 0 her zaman "ben"; misafirde oda sahibi benim ağ numaramı alır (loc iki yönde de aynı işlem)
const M = new Map(), loc = i => i === N.me ? 0 : i === 0 ? N.me : i;
const mates = () => [...M.values()].filter(p => p.pl), alive = () => mates().filter(p => !p.dn);
const COLS = ['#8fd6ff', '#ffd54a', '#ff9ecb'], TINTS = [0xa9bf8c, 0xc9b078, 0x8fa6c0], SPOT = [[2.5, -3], [-2.5, -3], [-3.7, -6.2]];
// misafirde oynatma saati: anlık görüntüler oda sahibinin saatine göre, bağlantının dalgalanması kadar geriden oynatılır
const CK = { base: null, delay: 160, clk: null };
function ckIn(t) { const o = performance.now() - t; if (CK.base === null || Math.abs(o - CK.base) > 5000) { CK.base = o; CK.delay = 160; CK.clk = null; } CK.base = o < CK.base ? o : CK.base + (o - CK.base) * .004; const w = Math.max(140, Math.min(600, o - CK.base + 120)); CK.delay += (w - CK.delay) * (w > CK.delay ? .6 : .02); }
function ckStep(dt) { if (CK.base === null) return 0; const g = performance.now() - CK.base - CK.delay; if (CK.clk === null || Math.abs(g - CK.clk) > 700) CK.clk = g; else { CK.clk += dt * 1000; CK.clk += (g - CK.clk) * Math.min(1, dt * 4); } return CK.clk; }
const full = c => { const d = c && c.dataChannel, w = c && c._p && c._p.ws; return (d ? d.bufferedAmount : w ? w.bufferedAmount : 0) > 6000; }; // hat tıkandıysa yenisini yığma
const bodies = []; let uT = 0, sT = 0, hits = [], hitT = 0, shotT = 0, dead = new Set(), eid = 0, side = 1, rvT = 0, rvOn = false, rvP = null, pend = 0, here = true, tries = 0;
const TY = () => Object.keys(X.TYPES), r3 = v => Math.round(v * 1000) / 1000;
const name = () => (S.mpName || '').trim() || 'Oyuncu';

// ---------- Maç sonu tablosu: kim kaç vurdu. Sayımı oda sahibi tutar, herkese yollar ----------
let TB = {}, killer = 0; // anahtar: ağ numarası (oda sahibi 0)
const satir = i => TB[i] || (TB[i] = { n: i === N.me ? name() : (M.get(loc(i)) || {}).name || 'Oyuncu', k: 0, h: 0, sc: 0, co: 0, a: -1 });
function yaz(d, head) { if (!CO.on || CO.cl || d.type === 'can') return; const r = satir(killer); if (d.type !== 'altin') { r.k++; if (head) r.h++; } r.sc += d.T.score * (1 + Math.floor(G.wave / 5)) + (head ? 10 : 0); r.co += d.T.coin; }
const oran = (s, h) => s > 0 ? Math.min(100, Math.round(100 * h / s)) : -1;
function tablo() { if (!CO.cl) { satir(0).a = oran(G.shots, G.hits); for (const [i, p] of M) if (p.pl) { const r = satir(i); if (p.ac != null) r.a = p.ac; } } return TB; }
// oyun bitince gösterilen tablo; tek kişiyse boş döner
function sonuc(kat) {
  $('coDown').classList.remove('on');
  const l = Object.entries(tablo()).sort((a, b) => b[1].sc - a[1].sc || b[1].k - a[1].k); if (l.length < 2) return '';
  return `<table class="sb co"><tr><th></th><th>Oyuncu</th><th>Rütbe</th><th>Puan</th><th>💀 Kill</th><th>🎯 Kafadan</th><th>İsabet</th><th>🪙 Kazandırdı</th></tr>` +
    l.map(([i, r], n) => `<tr style="${+i === N.me ? 'color:#ffd54a' : ''}"><td>${['🥇', '🥈', '🥉'][n] || n + 1}</td><td>${esc(r.n)}</td><td>${rutbe(r.k)}</td><td>${r.sc}</td><td>${r.k}</td><td>${r.h}</td><td>${r.a < 0 ? '—' : '%' + r.a}</td><td>${Math.round(r.co * kat)}</td></tr>`).join('') + '</table>';
}

// ---------- Ekranlar ----------
function ui() {
  const st = document.createElement('style'); st.textContent = `
#coMenu .two{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:stretch}#coMenu .card{width:min(330px,88vw)}
#coLobby{gap:5px}#coLobby .code{font-size:44px}#coLobby h2{font-size:24px}#coLobby .card{padding:6px 14px}
#coHud{position:fixed;inset:0;z-index:11;pointer-events:none;display:none}#coHud.on{display:block}
#coBoxes{position:absolute;left:calc(66px + env(safe-area-inset-left));top:48px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.coBox{background:rgba(0,0,0,.45);border-radius:9px;padding:1px 9px 5px;font:700 13px/1.35 'Baloo 2';min-width:104px;color:var(--c)}.coBox small{font-size:11px}.coBox.dn{background:rgba(170,20,10,.8);color:#fff}.coBar{height:5px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden}.coBar i{display:block;height:100%;width:100%;background:var(--c)}
.coTag{position:absolute;transform:translate(-50%,-100%);font:800 14px 'Baloo 2';text-shadow:0 1px 3px #000;white-space:nowrap}
#coDown{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(90,0,0,.35),rgba(60,0,0,.8));text-align:center}#coDown.on{display:flex}#coDown b{font-size:38px;line-height:1.1}#coDown span{font-size:17px}
#coRing{position:absolute;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;display:none;font:800 26px/62px 'Baloo 2';text-align:center;color:#fff;background:radial-gradient(circle,rgba(16,52,32,.85) 58%,transparent 60%),conic-gradient(#4be08a var(--k,0%),rgba(255,255,255,.35) 0)}
#coRv{pointer-events:auto;touch-action:none;position:absolute;left:50%;bottom:20px;transform:translateX(-50%);border:2px solid #fff;border-radius:14px;padding:9px 20px;font:800 17px 'Baloo 2';color:#fff;background:linear-gradient(90deg,#2e9e5b var(--k,0%),rgba(20,60,38,.85) var(--k,0%));display:none}#coRv.on{display:block}
#ores .sb.co{font-size:15px;margin-bottom:6px}#ores .sb.co td,#ores .sb.co th{padding:3px 5px;white-space:nowrap}#over .card.tab{width:min(640px,96vw);padding:8px 10px}#over.tab{flex-flow:row wrap;align-content:safe center;gap:8px 14px}#over.tab h2,#over.tab .card{flex:0 0 auto}#over.tab h2{width:100%;text-align:center;margin:0;font-size:26px}#over.tab .card{margin:0 8%}#over.tab .btn{width:auto;min-width:200px;margin:0}`; document.head.appendChild(st);
  const scr = (id, h) => { const d = document.createElement('div'); d.id = id; d.className = 'scr dim'; d.innerHTML = h; document.body.appendChild(d); DA.screens.push(id); };
  scr('coMenu', `<h2>🤝 Aynı Cephede Savaş</h2><div class="two">
 <div class="card"><div class="muted" style="max-width:none">Adın</div><input class="tx" id="coName" maxlength="12" placeholder="Adını yaz"><div class="muted" style="max-width:none;margin:8px 0 6px">Oda kur, kodu arkadaşlarına gönder (4 kişiye kadar)</div><div class="row" style="flex-wrap:nowrap"><button class="btn sm" id="coZ" style="background:#3f7a2a;padding-left:12px;padding-right:12px">🧟 Zombi</button><button class="btn sm" id="coL" style="background:#1f5f8a;padding-left:12px;padding-right:12px">⚓ Liman</button><button class="btn sm red" id="coD" style="padding-left:12px;padding-right:12px">🛸 Dron</button></div></div>
 <div class="card"><div class="muted" style="max-width:none;margin-bottom:6px">Arkadaşın kurduysa 5 haneli kodu yaz</div><input class="tx" id="coCode" inputmode="numeric" maxlength="5" placeholder="Kod" style="font-size:26px;letter-spacing:6px"><div class="row" style="margin-top:10px"><button class="btn sm gold" id="coJoin">KATIL</button></div></div></div>
 <div class="muted" id="coErr" style="color:#ffb39a;max-width:none"></div><button class="btn sm" id="coBack">← Geri</button>`);
  scr('coLobby', `<h2 id="coT"></h2><div class="muted" id="coCT" style="max-width:none">Oda kodu</div><div class="code" id="coC"></div><div class="card" id="coP" style="font-size:18px;text-align:center"></div><div class="muted" id="coI" style="max-width:none"></div><div class="row" id="coRow"><button class="btn sm" id="coSh" style="background:#1f9d57">📤 ARKADAŞLARINI DAVET ET</button><button class="btn sm red" id="coGo">BAŞLAT ▶</button><button class="btn sm" id="coX">✕ Odadan çık</button></div><a id="coApp" class="muted" style="pointer-events:auto;color:#8fd6ff;display:none">📱 Uygulama yüklüyse orada aç</a>`);
  const h = document.createElement('div'); h.id = 'coHud'; h.innerHTML = `<div id="coTags"></div><div id="coBoxes"></div><div id="coDown"><b>YERE DÜŞTÜN</b><span id="coDt"></span></div><div id="coRing">✚</div><button id="coRv"></button>`; document.body.appendChild(h);
  $('mpCo').onclick = () => { DA.ac(); err(''); $('coName').value = S.mpName || ''; DA.show('coMenu'); };
  $('coName').oninput = () => { S.mpName = $('coName').value.slice(0, 12); DA.save(); };
  $('coZ').onclick = () => host('zombi'); $('coD').onclick = () => host('dron'); $('coL').onclick = () => host('insan'); $('coJoin').onclick = join;
  $('coBack').onclick = () => { leave(); DA.show('mpMenu'); }; $('coX').onclick = () => { leave(); DA.show('coMenu'); }; $('coGo').onclick = go; $('coSh').onclick = share;
  const rv = $('coRv'); rv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rvOn = true; try { rv.setPointerCapture(e.pointerId); } catch (_) { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) rv.addEventListener(n, () => rvOn = false);
}
const err = t => { $('coErr').textContent = t; };
const MN = { zombi: '🧟 Zombi modu', insan: '⚓ Liman Savunması', dron: '🛸 Dron avı' };
const PC = WEB && matchMedia('(hover:hover) and (pointer:fine)').matches;
function lobby() {
  const l = [...M.entries()].sort((a, b) => loc(a[0]) - loc(b[0])).map(e => e[1]), n = l.length, busy = N.st === 'busy'; DA.show('coLobby'); $('coT').textContent = '🤝 ' + MN[N.mode] + ' · ' + (n + 1) + '/' + MAX; $('coC').textContent = N.code; $('coC').style.display = $('coCT').style.display = N.host ? '' : 'none';
  $('coP').innerHTML = `🪖 <b>${esc(name())}</b> (sen)` + l.map(p => `<br>🪖 <b>${esc(p.name)}</b> ${N.st === 'load' && N.host && !p.rd ? '<span style="color:#ffd54a">yükleniyor…</span>' : '✓'}`).join('') + (n < MAX - 1 ? `<br><span style="color:#9fb3c4">${n ? (MAX - 1 - n) + ' kişilik yer daha var' : 'Arkadaşların bekleniyor…'}</span>` : '');
  $('coI').textContent = N.st === 'load' ? 'Harita yükleniyor…' : N.host ? (n ? 'Hazırsınız, başlatabilir ya da başkasını bekleyebilirsin.' : 'Arkadaşların: Arkadaşlarla Oyna → Aynı Cephede Savaş → kodu yazıp KATIL') : busy ? 'Oyun sürüyor. Bir sonraki oyunda sen de gireceksin.' : 'Oda sahibi başlatınca oyun açılır.';
  const o = window.SONV && N.st !== 'load' && l.find(p => p.v !== undefined && p.v !== window.SONV); if (o) $('coI').innerHTML = `<b style="color:#ffd54a">⚠ ${esc(o.name)} ile sürümleriniz farklı (${esc(String(window.SONV))} / ${esc(String(o.v || 'eski'))}).</b> Tarayıcıda sayfayı yenileyin, uygulamada kapatıp açın.`;
  $('coSh').style.display = N.host && n < MAX - 1 ? '' : 'none';
  const app = WEB && !N.host && /Android/i.test(navigator.userAgent); $('coApp').style.display = app ? '' : 'none'; if (app) $('coApp').href = `intent://katil?k=${N.code}#Intent;scheme=sonsiper;package=com.dronavcisi.game;end`;
  $('coGo').style.display = N.host ? '' : 'none'; $('coGo').disabled = !n || N.st === 'load'; $('coGo').style.opacity = $('coGo').disabled ? .45 : 1;
}

// ---------- Bağlantı ----------
function mate(name, v, conn) { return { name: String(name || 'Oyuncu').slice(0, 12), v, conn, rd: false, pl: false, rdy: 0, last: Date.now(), png: 0, y: 0, sy: 0, p: 0, hp: 100, dn: false, fallT: 0, up: 0 }; }
function leave() {
  Ko.cik(); N.mk = null; N.auto = 0; N.tok++; const cs = N.host ? [...M.values()].map(p => p.conn) : [N.conn]; let was = false; for (const c of cs) if (c) { was = true; try { c.send({ t: 'bye' }); } catch (e) { } }
  const ps = N.peers; N.peers = []; setTimeout(() => ps.forEach(p => { try { p.destroy(); } catch (e) { } }), was ? 250 : 0);
  off(); M.clear(); N.conn = null; N.me = 0; N.st = '';
}
function off() { CO.on = CO.cl = false; rvOn = false; rvP = null; $('coHud').classList.remove('on'); for (const p of M.values()) unseat(p); G.down = false; }
function need() { if (!name() || !S.mpName) { err('Önce adını yaz.'); $('coName').focus(); return true; } }
function host(mode) {
  if (need()) return; leave(); const tok = N.tok; N.mode = mode; N.host = true; N.code = String(10000 + Math.floor(Math.random() * 70000)); err('Oda kuruluyor…');
  const pid = PREFIX + N.code; let up = false, bad = 0; const n = (PJ ? 1 : 0) + (USE_WS ? 1 : 0);
  const open = () => { if (tok !== N.tok || up) return; up = true; tries = 0; err(''); lobby(); X.load(mode); };
  const fail = e => { if (tok !== N.tok || e.type === 'peer-unavailable') return; if (e.type === 'unavailable-id') { if (tries++ < 4) host(mode); return; } if (++bad >= n && !up) err(netErr(e)); };
  const onc = c => {
    c.on('data', m => { if (tok !== N.tok || !m) return;
      let p = [...M.values()].find(q => q.conn === c);
      if (m.t === 'co') {
        if (p) return; if (m.p !== PROTO) { c.send({ t: 'no', why: 'Sürümün eski. Tarayıcıda sayfayı yenile, uygulamada kapatıp aç.' }); return; }
        const nm = String(m.name || 'Oyuncu').slice(0, 12); for (const [i, q] of [...M]) if (q.name === nm && Date.now() - q.last > 5000) { const oc = q.conn; gone(q); try { oc.close(); } catch (e) { } } // kopup yeniden giren
        let id = 1; while (M.has(id)) id++; if (id >= MAX) { c.send({ t: 'no', why: 'Oda dolu (4 kişi).' }); return; }
        p = mate(nm, m.v, c); M.set(id, p); c.send({ t: 'ok', you: id, mode: N.mode, busy: CO.on ? 1 : 0 }); roster(); c.send({ t: 'go', mode: N.mode, pre: 1 }); DA.SFX.pick(); if (!CO.on && !G.on) lobby(); else if (CO.on) DA.msgSmall(p.name + ' odaya geldi, sonraki oyunda girecek'); return;
      }
      if (p) got(m, p); });
    c.on('close', () => { if (tok !== N.tok) return; const p = [...M.values()].find(q => q.conn === c); if (p) gone(p); });
  };
  const wire = P => { P.on('open', open); P.on('connection', onc); P.on('error', fail); return P; };
  const add = P => { N.peers.push(P); return wire(P); };
  N.mk = w => wire(w ? new WSPeer(pid) : new PJ(pid, peerOpts()));
  if (PJ) add(new PJ(pid, peerOpts())).on('disconnected', function () { try { if (tok === N.tok) N.peers[0].reconnect(); } catch (e) { } });
  if (USE_WS) add(new WSPeer(pid));
}
// davet: kod ve link birlikte paylaşılır
function share() {
  const text = `🎮 Son Siper'de aynı cephede savaşalım! Linke dokun, oyuna katıl:\n${SITE}/?k=${N.code}\n(Kod: ${N.code})`;
  if (window.Android && Android.share) { Android.share(text); return; }
  const copy = () => { try { navigator.clipboard.writeText(text); $('coI').textContent = 'Davet kopyalandı, istediğin yere yapıştır.'; } catch (e) { location.href = 'https://wa.me/?text=' + encodeURIComponent(text); } };
  if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
}
// linkten gelen: kod sorulmadan katılır; oda henüz hazır değilse bir süre dener
function linkJoin(code) {
  if (!/^\d{5}$/.test(code)) return; if (G.on) X.toMenu(); if (+code[0] >= 8) { leave(); window.mpJoinLink(code); return; } // kameralı oda
  if (!S.mpName) { S.mpName = 'Oyuncu' + (10 + Math.floor(Math.random() * 90)); DA.save(); }
  DA.show('coMenu'); $('coName').value = S.mpName; $('coCode').value = code; N.auto = 20; join();
}
// davet gönderirken uygulama arkaya gidince bağlantı düşerse aynı kodla yeniden aç
function keep() {
  if (!N.host || CO.on || !N.mk) return;
  N.peers = N.peers.map(p => { if (p instanceof WSPeer) { if (p.destroyed || (p.ws && p.ws.readyState > 1)) { p.destroy(); return N.mk(true); } } else if (p.destroyed) return N.mk(false); else if (p.disconnected) try { p.reconnect(); } catch (e) { } return p; });
}
function join() {
  if (need()) return; const code = ($('coCode').value || '').replace(/\D/g, ''); if (code.length !== 5) { err('5 haneli kodu yaz.'); return; } if (+code[0] >= 8) { linkJoin(code); return; }
  const auto = N.auto; leave(); N.auto = auto; const tok = N.tok; N.host = false; N.code = code; err('Bağlanılıyor…'); X.load(); let done = false, ws = false, to = 0;
  const use = c => {
    c.on('open', () => { if (tok !== N.tok) return; if (done) { try { c.close(); } catch (e) { } return; } done = true; clearTimeout(to); N.auto = 0; N.conn = c; N.last = Date.now(); c.send({ t: 'co', name: name(), v: window.SONV, p: PROTO }); });
    c.on('data', m => { if (tok === N.tok && N.conn === c && m) got(m, M.get(N.me)); }); c.on('close', () => { if (tok === N.tok && N.conn === c) gone(); });
  };
  const server = why => {
    if (tok !== N.tok || done || ws) return; if (!USE_WS) { err(why || 'Oda cevap vermedi.'); return; } ws = true; err('Sunucu üzerinden bağlanılıyor…');
    const p = new WSPeer(); N.peers.push(p); p.on('open', () => use(p.connect(PREFIX + code))); p.on('error', e => { if (done || tok !== N.tok) return; if (N.auto > 0) { N.auto--; err('Oda sahibi bekleniyor…'); setTimeout(() => { if (tok === N.tok && $('coMenu').classList.contains('on')) join(); }, 3000); } else err(netErr(e)); });
  };
  if (PJ) { to = setTimeout(server, 5000); const p = new PJ(undefined, peerOpts()); N.peers.push(p); p.on('open', () => { if (!done && !ws) use(p.connect(PREFIX + code, { reliable: true })); }); p.on('error', e => server(netErr(e))); } else server();
}
const put = (c, m) => { if (c && c.open !== false) try { c.send(m); } catch (e) { } };
// misafir → oda sahibi; oda sahibi → oyundaki herkese (skip hariç)
function send(m, skip) { if (!N.host) put(N.conn, m); else for (const p of M.values()) if (p !== skip && (p.pl || !CO.on)) put(p.conn, m); }
function roster() { const l = [[0, name(), CO.on ? 1 : 0, window.SONV], ...[...M].map(([i, p]) => [i, p.name, p.pl ? 1 : 0, p.v])]; for (const p of M.values()) put(p.conn, { t: 'ps', l }); }
function gone(p, bye) { // misafirde p yok: oda sahibi gitti
  const play = CO.on && G.on;
  if (!N.host) { const h = M.get(N.me), nm = h ? h.name : 'Arkadaşın', inGame = CO.on; N.conn = null; if (play) { X.hint(nm + ' ayrıldı, oyun bitti', 3000); X.gameOver(); } leave(); if (!inGame) { DA.show('coMenu'); err(bye ? nm + ' odayı kapattı.' : 'Bağlantı koptu.'); } return; }
  const k = [...M].find(e => e[1] === p); if (!k) return; const was = p.pl; unseat(p); M.delete(k[0]); roster(); if (!was || !CO.on) { if ($('coLobby').classList.contains('on')) lobby(); return; }
  if (mates().length) { if (play) { DA.msgSmall(p.name + ' ayrıldı'); if (G.paused) X.resume(); } return; } // çıkarken durdurduysa oyun kilitli kalmasın
  const dn = G.down; off(); N.st = ''; $('restart').style.display = ''; if (play) { if (G.paused) X.resume(true); if (dn) X.gameOver(); else X.msg(esc(p.name) + ' AYRILDI', 'Tek başına devam ediyorsun'); }
}

// ---------- Başlatma ----------
async function go() {
  if (!M.size || N.st === 'load') return; const tok = N.tok; N.st = 'load'; lobby(); for (const p of M.values()) { p.rd = false; put(p.conn, { t: 'go', mode: N.mode }); }
  const ok = await X.load(N.mode), t0 = Date.now(), n = () => [...M.values()].filter(p => p.rd).length; while (tok === N.tok && M.size && n() < M.size && Date.now() - t0 < (n() ? 20000 : 45000)) await new Promise(r => setTimeout(r, 100)); // biri çok yavaşsa ötekiler beklemesin
  if (tok !== N.tok) return; if (!ok || !n()) { N.st = ''; lobby(); if (M.size) $('coI').textContent = ok ? 'Arkadaşların yükleyemedi, tekrar dene.' : 'Harita yüklenemedi.'; return; }
  start();
}
function start() { N.st = 'play'; for (const p of M.values()) p.pl = p.rd; CO.on = true; CO.cl = false; roster(); send({ t: 'st', mode: N.mode }); X.begin(N.mode); }
function begin() { // newGame içinden
  TB = {}; killer = 0; for (const p of M.values()) p.ac = null;
  dead.clear(); hits = []; CK.base = null; warm(); N.last = Date.now(); rvT = 0; rvOn = false; rvP = null; pend = 0; here = true;
  $('coHud').classList.add('on'); $('coDown').classList.remove('on'); $('coRv').classList.remove('on');
  for (const p of M.values()) { unseat(p); Object.assign(p, { y: 0, sy: 0, p: 0, hp: 100, dn: false, fallT: 0, up: 0, rdy: 0, last: Date.now() }); } seat();
}
const warm = () => X.warm && X.warm();
// arkadaşların yerleri: çift/tek numaraya göre taraf seçilir ki iki kişide biri sağda biri solda görsün
function seat() { side = N.me % 2 ? -1 : 1; [...M].sort((a, b) => a[0] - b[0]).filter(e => e[1].pl).forEach(([, p], i) => {
  if (p.b) return; const k = [0, 1, 2].find(n => !bodies[n] || !bodies[n].used); if (k == null) return; let b = bodies[k]; if (!b) { b = bodies[k] = { g: X.Bm.build('bot'), w: X.siper() }; X.scene.add(b.g, b.w); b.g.traverse(o => { if (o.isSkinnedMesh && o.name === 'vanguard_Mesh') o.material.color.setHex(TINTS[k]); });
    b.tag = document.createElement('div'); b.tag.className = 'coTag'; b.tag.style.color = COLS[k]; $('coTags').appendChild(b.tag); b.box = document.createElement('div'); b.box.className = 'coBox'; b.box.style.setProperty('--c', COLS[k]); b.box.innerHTML = '<span></span> <small></small><div class="coBar"><i></i></div>'; $('coBoxes').appendChild(b.box); }
  b.used = true; b.k = k; b.g.visible = b.w.visible = true; b.box.style.display = ''; b.tag.textContent = p.name; p.b = b; place(p); }); }
function unseat(p) { const b = p.b; if (!b) return; p.b = null; b.used = false; b.g.visible = b.w.visible = false; b.box.style.display = b.tag.style.display = 'none'; }
function place(p) { const g = p.b.g, s = g.userData.z.sc, x = SPOT[p.b.k][0] * side, z = SPOT[p.b.k][1]; g.position.set(x, X.FLOOR + 1.05 * s + X.floorY(x), z); const w = p.b.w, m = X.map(); w.position.set(x, X.floorY(x), z); w.rotation.y = -Math.sign(x) * .25; w.userData.snow.visible = !!m && m.region === 3; g.lookAt(x - Math.sin(p.sy), g.position.y, z - Math.cos(p.sy)); }
const matePos = i => { const p = M.get(i); return p && p.b ? p.b.g.position.clone().add(new THREE.Vector3(0, .35, 0)) : X.camera.position.clone(); };

// ---------- Oda sahibi: hedef seçimi ve hasar ----------
const ok = i => i ? M.has(i) && M.get(i).pl && !M.get(i).dn : !G.down;
function pick(d) { let m = d.tg; d.tg = null; if (m == null || !ok(m)) { const l = [0, ...M.keys()].filter(ok); m = l.length ? l[Math.random() * l.length | 0] : 0; } return m; }
function hitMate(d, dmg, k) { // düşman kime vuruyor? 0: bana, değilse arkadaşın numarası
  const m = pick(d), n = Math.round(dmg * X.Ex.diff().dmg); send({ t: 'h', id: d.id || 0, k, m, n }); return m;
}
function snap() {
  const to = mates().filter(p => !full(p.conn)); if (!to.length) return;
  const T = TY(), l = X.drones.filter(d => !d.dead).map(d => { d.id = d.id || ++eid; const w = d.path && d.path[0]; const near = d.z && d.near; return [d.id, T.indexOf(d.type), r3(d.yaw), r3(d.elev), r3(d.dist), Math.round(d.hp * 10) / 10, Math.round(d.maxHp * 10) / 10, Math.round((d.charge || 0) * 100) / 100, near ? 1 : 0, w ? r3(w[0]) : 0, w ? r3(w[1]) : 0, ...(d.hu ? [X.In.code(d), d.up || 0] : [])]; });
  const m = { t: 's', T: Math.round(performance.now()), l, q: G.queue.length, sc: G.score, co: G.coinsRun, tb: tablo() }; for (const p of to) put(p.conn, m);
}
function applySnap(m) {
  if (!G.on || G.state === 'travel') return; const T = TY(), seen = new Set(), ts = m.T || performance.now(); ckIn(ts); G.queue = new Array(Math.min(200, m.q | 0)); G.score = m.sc; G.coinsRun = m.co; if (m.tb) TB = m.tb; G.state = G.state === 'pre' ? 'fight' : G.state;
  for (const a of m.l) { const id = a[0]; if (dead.has(id)) continue; seen.add(id); let d = X.drones.find(q => q.id === id && !q.dead);
    if (!d) { if (!X.TYPES[T[a[1]]]) continue; X.spawn(T[a[1]]); d = X.drones[X.drones.length - 1]; d.id = id; d.path = null; d.entry = false; d.yaw = a[2]; d.elev = a[3]; d.dist = a[4]; d.hp = a[5]; d.buf = []; if (d.hu) d.bub = null; }
    d.buf.push([ts, a[2], a[3], a[4]]); if (d.buf.length > 14) d.buf.shift(); d.hp = Math.min(d.hp, a[5]); d.maxHp = a[6]; if (a[7] > 0 && !(d.charge > 0) && !d.z) DA.SFX.charge(); d.charge = a[7]; d.near = !!a[8]; if (d.z) d.path = a[9] || a[10] ? [[a[9], a[10]]] : null; if (d.hu) { X.In.fromCode(d, a[11] | 0); d.up = a[12] || 0; } }
  for (const d of X.drones) if (d.id && !d.dead && !seen.has(d.id)) { if (d.type === 'kamikaze') X.explodeAt(d, true); else { d.dead = true; X.scene.remove(d.g); if (d.hu) X.In.gone(d); } }
  X.hud();
}

// ---------- Mesajlar ----------
function got(m, p) {
  N.last = Date.now(); if (p) p.last = N.last; const f = H[m.t]; if (f && (!N.host || FROM.has(m.t))) f(m, p);
}
const FROM = new Set(['px', 'bye', 'gd', 'hb', 'hr', 'again', 'u', 'd', 'f', 'x', 'rv', 'rdy', 'pz', 'vc', 'vs', 'sr']); // misafirden kabul edilenler
const relay = (m, p) => { if (N.host) send(m, p); }, who = i => M.get(loc(i | 0));
function stat(p, y, pi, hp, dn) { p.y = +y || 0; p.p = +pi || 0; if (dn && performance.now() < p.up) return; p.hp = Math.max(0, Math.min(100, +hp || 0)); if (dn && !p.dn) X.msg('🆘 ' + esc(p.name) + ' DÜŞTÜ', 'Kaldırmak için ona bak'); p.dn = !!dn; }
const idOf = p => { for (const [i, q] of M) if (q === p) return i; return 0; };
const lift = p => { p.dn = false; p.hp = 50; p.up = performance.now() + 1500; };
const byId = id => X.drones.find(d => d.id === id && !d.dead);
const v3 = a => new THREE.Vector3(+a[0] || 0, +a[1] || 0, +a[2] || 0);
const H = {
  sr(m, p) { relay(m, p); X.unvan(Math.max(1, Math.min(99, m.n | 0)), String(m.ad || '').slice(0, 12)); }, // arkadaşın kafadan unvanı
  vc(m, p) { Ko.gelen(m, p); }, vs(m, p) { Ko.sesGel(m, p); },
  pj(m) { if (CO.cl && G.on) X.In.net.pj(m); }, px(m, p) { if (G.on) X.In.net.px(m); relay(m, p); }, vo(m) { if (CO.cl && G.on) X.In.net.vo(m); },
  ok(m) { if (!m.you) { leave(); DA.show('coMenu'); err('Oda sahibinin sürümü eski, oyununu güncellemesi gerekiyor.'); return; } N.me = m.you; N.mode = MN[m.mode] ? m.mode : 'zombi'; N.st = m.busy ? 'busy' : ''; err(''); DA.SFX.pick(); },
  ps(m) { const keep = new Set(); for (const [i, nm, pl, v] of m.l) { if (i === N.me) continue; const k = loc(i); keep.add(k); let p = M.get(k); if (!p) M.set(k, p = mate(nm, v)); p.v = v; if (p.pl && !pl) unseat(p); p.pl = !!pl; }
    for (const [k, p] of [...M]) if (!keep.has(k)) { const was = p.pl; unseat(p); M.delete(k); if (CO.on && was && G.on) DA.msgSmall(p.name + ' ayrıldı'); } if (!CO.on) lobby(); },
  no(m) { const w = m.why; leave(); DA.show('coMenu'); err(w); }, deny(m) { H.no(m); },
  bye(m, p) { gone(p, true); },
  async go(m) { if (N.host) return; N.mode = MN[m.mode] ? m.mode : 'zombi'; if (!m.pre) { N.st = 'load'; lobby(); } const tok = N.tok; if (await X.load(N.mode)) { if (tok === N.tok) send({ t: 'gd' }); } },
  gd(m, p) { p.rd = true; if (N.st === 'load') lobby(); },
  hb(m, p) { if (m.a) put(N.host ? p.conn : N.conn, { t: 'hr', a: m.a }); }, hr(m, q) { const p = Math.round(performance.now() - m.a); if (q && p >= 0 && p < 20000) q.png = q.png ? Math.round(q.png * .6 + p * .4) : p; },
  st(m) { if (N.host) return; N.mode = MN[m.mode] ? m.mode : 'zombi'; N.st = 'play'; CO.on = CO.cl = true; X.begin(N.mode); },
  again() { if (N.host && !G.on) start(); },
  u(m, p) { if (p.pl) { stat(p, m.y, m.p, m.hp, m.dn); if (m.ac != null) p.ac = m.ac; } },
  us(m) { for (const [i, y, p, hp, dn] of m.l) { const q = i !== N.me && who(i); if (q) stat(q, y, p, hp, dn); } },
  s(m) { if (CO.cl) applySnap(m); },
  w(m) { if (!CO.cl || !G.on) return; if (G.state === 'travel' && !here) { pend = m.n; return; } if (m.n !== G.wave) { G.wave = m.n - 1; X.nextWave(); } },
  cl() { if (CO.cl && G.on) { G.state = 'clear'; X.msg('TEMİZLENDİ!', '+' + 50 * G.wave + ' puan'); } },
  tr(m) { if (CO.cl && G.on) { here = false; pend = 0; G.wave = m.w - 1; X.travel(); } },
  rdy(m, p) { p.rdy = m.w; },
  k(m) { const d = byId(m.id); if (d && m.b && CO.cl) { dead.add(m.id); X.explodeAt(d); } else if (d && CO.cl) X.kill(d, true); else if (CO.cl) dead.add(m.id); },
  d(m, p) { if (N.host && G.on) for (const [id, n, h] of m.l) { const d = byId(id); if (d && n > 0 && n < 2000) { killer = idOf(p); X.damage(d, n, h === 1 || h === true, null, true, h === 2); killer = 0; } } X.hud(); },
  za(m) { const d = byId(m.id); if (!d || !d.z || !CO.cl) return; if (d.hu) { X.In.strike(d); return; } if (d.type === 'ztukur') { d.g.userData.z.spit = .75; return; } X.Zm.attack(d.g); d.type === 'zkopek' ? DA.SFX.kopek(1) : DA.SFX.groan(1); },
  h(m) { if (!CO.cl || !G.on) return; const d = byId(m.id), all = m.m < 0, to = all ? 0 : loc(m.m | 0), me = !to;
    if (d && m.k === 'l') { const a = d.g.position.clone(), b = me ? X.camera.position.clone().add(new THREE.Vector3(0, -.35, 0)) : matePos(to); d.charge = 0; X.beam(a, b, 0xff3020, .25); X.beam(a, b, 0xffb0a0, .12); X.flash(a, 0xff3020, d.T.size * 2.5, .25); DA.SFX.laser(); }
    if (d && m.k === 'b') { const a = X.In.muzzle(d.g), o = m.n ? .12 : .9, b = (me ? X.camera.position.clone() : matePos(to)).add(new THREE.Vector3((Math.random() - .5) * 2 * o, m.n ? -.25 : Math.random() - .3, (Math.random() - .5) * 2 * o)); X.beam(a, b, 0xffd27a, .09); X.flash(a, 0xffb347, .6, .08); X.Bm.kick(d.g); d.type === 'ikeskin' ? DA.SFX.keskin() : DA.SFX.bot(); }
    if (me && m.n > 0) { if (m.k === 'z') { d && d.type === 'zkopek' ? DA.SFX.isir() : DA.SFX.claw(); X.clawMark(); DA.shake(9); } His.kim(d ? d.g.position : null); X.hurt(m.n, true); } },
  f(m, p) { if (N.host) { m = { ...m, i: idOf(p) }; send(m, p); } const q = N.host ? p : who(m.i); if (!q || !q.b || q.dn) return; const g = q.b.g, a = X.Bm.muzzle(g); X.beam(a, v3(m.e), 0xffe9a0, .07); X.flash(a, 0xffb347, .5, .07); X.Bm.kick(g); His.at(a, DA.SFX.bot); },
  x(m, p) { relay(m, p); X.boomFx(v3(m.p), m.b); },
  rv(m) { if (N.host && m.i) { const q = M.get(m.i | 0); if (q && q.pl && q.dn) { lift(q); put(q.conn, { t: 'rv', i: m.i }); } return; } if (G.on && G.down) up(50); },
  pz(m, p) { relay(m, p); if (m.on) X.pause(true); else X.resume(true); },
  over(m) { if (CO.cl && G.on) { if (m.tb) TB = m.tb; X.gameOver(); } },
};

// ---------- Düşme / kaldırma ----------
function fall() { if (G.down) return; G.down = true; G.hp = 0; X.fire0(); X.setZoom(false); $('coDown').classList.add('on'); DA.vib(400); state(); if (N.host && !alive().length) over(); }
function up(hp) { G.down = false; G.hp = hp; $('coDown').classList.remove('on'); DA.SFX.pick(); X.msg('AYAĞA KALKTIN', '+' + hp + ' can'); X.hud(); state(); }
function over() { send({ t: 'over', tb: tablo() }); X.gameOver(); }
function state() {
  const q = new THREE.Vector3(0, 0, -1).applyQuaternion(X.camera.quaternion), y = r3(Math.atan2(-q.x, -q.z)), p = r3(Math.asin(Math.max(-1, Math.min(1, q.y)))), hp = Math.round(G.hp), dn = G.down ? 1 : 0;
  if (!N.host) send({ t: 'u', y, p, hp, dn, ac: oran(G.shots, G.hits) }); else send({ t: 'us', l: [[0, y, p, hp, dn], ...[...M].filter(e => e[1].pl).map(([i, o]) => [i, r3(o.y), r3(o.p), o.hp, o.dn ? 1 : 0])] });
}

const RV = 1.6; // kaldırma süresi (sn)
function look(l) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(X.camera.quaternion), v = new THREE.Vector3(); let r = null, m = .27; for (const e of l) { if (!e[1].b) continue; const g = e[1].b.g.position; for (const y of [.3, 1.1]) { const a = f.angleTo(v.set(g.x, X.FLOOR + y, g.z).sub(X.camera.position)); if (a < m) { m = a; r = e; } } } return r; }
function tick(dt) { // her karede
  if ((uT -= dt) <= 0) { uT = .12; state(); }
  if (!CO.cl && G.state !== 'travel' && (sT -= dt) <= 0) { sT = .1; snap(); }
  if (hits.length && (hitT -= dt) <= 0) flush(); shotT -= dt;
  if (N.host && G.down && !alive().length) { over(); return; }
  // arkadaşlar
  for (const p of M.values()) { const b = p.b; if (!b) continue; const da = Math.atan2(Math.sin(p.y - p.sy), Math.cos(p.y - p.sy)); p.sy += da * Math.min(1, dt * 12);
    place(p); p.fallT = p.dn ? Math.min(1, p.fallT + dt * 1.6) : Math.max(0, p.fallT - dt * 2.5); const z = b.g.userData.z; X.Bm.anim(b.g, dt, 'Idle', !p.dn); z.body.rotation.x = -p.fallT * 1.5; z.body.position.y = -1.05 * z.sc + p.fallT * .14;
    const [nm, pg, bar] = b.box.children, t = (p.dn ? '🆘 ' : '🪖 ') + p.name, pt = p.png ? p.png + ' ms' : '', w = p.hp + '%'; if (nm.textContent !== t) { nm.textContent = t; b.box.classList.toggle('dn', p.dn); } if (pg.textContent !== pt) { pg.textContent = pt; pg.style.color = p.png > 300 ? '#ff8a80' : p.png > 160 ? '#ffd54a' : '#9be8b0'; } if (b.pw !== w) bar.firstElementChild.style.width = b.pw = w;
    const h = X.projScreen(new THREE.Vector3(b.g.position.x, X.FLOOR + (p.dn ? .7 : 1.98), b.g.position.z)); b.tag.style.display = h.on ? '' : 'none'; if (h.on) { b.tag.style.left = h.x + 'px'; b.tag.style.top = h.y + 'px'; } }
  const dn = [...M].filter(e => e[1].pl && e[1].dn), can = dn.length && !G.down, seen = can ? look(dn) : null; let c = can ? seen || dn.find(e => e[1] === rvP) || dn[0] : null; if ((c && c[1]) !== rvP) { rvP = c ? c[1] : null; rvT = 0; if (!c) rvOn = false; else $('coRv').textContent = '✚ KALDIR: ' + rvP.name + (PC ? ' (ona bak ya da E)' : ' (ona bak)'); $('coRv').classList.toggle('on', !!c); }
  if (c) { rvT = rvOn || seen ? rvT + dt : Math.max(0, rvT - dt * 1.5); const k = Math.min(100, rvT / RV * 100); $('coRv').style.setProperty('--k', k + '%'); const o = $('coRing'), h = X.projScreen(new THREE.Vector3(c[1].b.g.position.x, X.FLOOR + .4, c[1].b.g.position.z)); o.style.display = h.on ? 'block' : 'none'; if (h.on) { o.style.left = h.x + 'px'; o.style.top = h.y + 'px'; o.style.setProperty('--k', k + '%'); } if (rvT >= RV) { rvT = 0; rvOn = false; lift(rvP); if (N.host) put(rvP.conn, { t: 'rv', i: c[0] }); else send({ t: 'rv', i: loc(c[0]) }); DA.SFX.pick(); DA.msgSmall(rvP.name + ' ayağa kalktı'); } }
  else $('coRing').style.display = 'none';
  if (G.down) { const a = alive(); $('coDt').textContent = a.length ? (a.length > 1 ? 'Arkadaşların' : a[0].name) + ' seni kaldırabilir. Dalga bitince de kalkarsın.' : ''; }
}
function flush() { if (hits.length) { send({ t: 'd', l: hits }); hits = []; } hitT = .06; }

export function init(x) {
  X = x; ({ THREE, CO, G, DA } = x); ({ S, $ } = DA); ui();
  Object.assign(CO, {
    yaz, sonuc, seri(n) { send({ t: 'sr', n, ad: name() }); }, sifirla() { TB = {}; }, pick, clk: ckStep, rv(on) { rvOn = !!on; }, begin, tick, send, leave, hitMate, fall, loc, matePos, n: () => CO.on ? mates().length + 1 : 1, wait: () => N.host && !CO.on && [...M.values()].some(p => p.rd),
    wave() { if (!CO.cl) send({ t: 'w', n: G.wave }); if (G.down) up(50); },
    hit(d, n, head) { if (d.id) { hits.push([d.id, Math.round(n * 100) / 100, +head || 0]); if (hitT < 0) hitT = .03; if (d.hp - n <= 0) flush(); } },
    killed(d) { if (d.id) { if (CO.cl) dead.add(d.id); else send({ t: 'k', id: d.id }); } if (d.type === 'boss' && CO.cl) for (const o of X.drones) if (o.id && o.type !== 'can' && o.type !== 'altin') dead.add(o.id); },
    shot(e) { if (shotT <= 0) { shotT = .11; send({ t: 'f', e: [r3(e.x), r3(e.y), r3(e.z)] }); } },
    boom(p, b) { send({ t: 'x', p: [r3(p.x), r3(p.y), r3(p.z)], b }); },
    arrived(w) { here = true; if (G.down) up(50); send({ t: 'rdy', w }); if (pend) { const n = pend; pend = 0; H.w({ n }); } },
    async waitReady(w) { const t = Date.now(); while (CO.on && mates().some(p => p.rdy !== w) && Date.now() - t < 9000) await new Promise(r => setTimeout(r, 80)); },
    again() { if (N.host) start(); else { send({ t: 'again' }); X.hint('Yeniden başlatılıyor…', 2500); $('ores').innerHTML += '<br>Oda sahibine istek gitti…'; } },
  });
  setInterval(() => {
    const t = Date.now(), lim = CO.on && G.on ? (G.paused ? 120000 : 12000) : 0, hb = { t: 'hb', a: Math.round(performance.now()) };
    if (N.host) { for (const p of [...M.values()]) { put(p.conn, hb); if (lim && p.pl && t - p.last > lim) { const c = p.conn; gone(p); try { c.close(); } catch (e) { } } } }
    else if (N.conn) { put(N.conn, hb); if (lim && t - N.last > lim) { const c = N.conn; gone(); try { c.close(); } catch (e) { } } }
  }, 2000);
  setInterval(keep, 3000); document.addEventListener('visibilitychange', () => { if (!document.hidden) keep(); });
  window.coJoinLink = linkJoin; const k = new URLSearchParams(location.search).get('k'); if (k) linkJoin(k);
  Ko.init({ DA, N, M, loc, put, idOf, rtc: peerOpts().config, vs: (m, fw) => { for (const i of m.l || []) { if (i === 0 || i === m.f) continue; const q = M.get(i | 0); if (q && !full(q.conn)) put(q.conn, { ...m, l: [i] }); } } });
  window.__co = { N, M, host, join, H, get U() { return mates()[0]; } };
}
