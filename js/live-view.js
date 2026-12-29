// Trang cô xem các em làm bài trực tiếp (cô 29/12). Dữ liệu: xem đầu tệp js/live.js. Quyền xem: live/t/<uid> = true.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), esc = MT.esc, hms = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const SK = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' }, KEEP = 12 * 3600e3, DEAD = 45e3;
  let D, db, uid, off = 0, all = [], sel = null, subs = [], keys = {}, det = { log: [], msg: {}, ack: {} };
  const R = p => D.ref(db, p), now = () => Date.now() + off;
  const codeOf = u => { let h = 7; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % 9000 + 1000); };
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };

  /* ---- vào cửa: máy đã được cấp quyền chưa */
  async function boot() {
    try { ({ D, db, uid } = await LIVE.connect()); } catch (_) { $('#main').innerHTML = '<p class="hint">Không nối được mạng. Cô tải lại trang giúp em.</p>'; return; }
    D.onValue(R('.info/serverTimeOffset'), s => { off = s.val() || 0; });
    let open = false;
    D.onValue(R('live/t/' + uid), s => {
      if (s.val() === true) { if (!open) { open = true; D.remove(R('live/r/' + uid)).catch(() => {}); board(); } return; }
      if (open) { location.reload(); return; }
      const dev = /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone / iPad' : /Android/.test(navigator.userAgent) ? 'Điện thoại Android' : 'Máy tính';
      D.set(R('live/r/' + uid), { at: D.serverTimestamp(), dev }).catch(() => {});
      $('#main').innerHTML = `<div class="gate"><h2>Máy này chưa được phép xem</h2><p>Mã máy</p><b>${codeOf(uid)}</b><p>Mở trang này trên máy cô đã dùng rồi bấm <b>Cho phép</b> ở mã này.</p></div>`;
    });
  }
  function board() {
    D.onValue(R('live/s'), s => {
      const v = s.val() || {}, L = [], ids = Object.keys(v);
      ids.forEach(u => Object.keys(v[u] || {}).forEach(k => { const x = v[u][k]; if (x && x.n && x.at && now() - x.at < KEEP) L.push({ ...x, ...num(x), u, k, key: u + '/' + k, A: parse(x.a) || {}, H: parse(x.hc) || {}, F: String(x.fl || '').split(',').filter(Boolean).map(Number) }); }));
      L.sort((a, b) => (a.t0 || 0) - (b.t0 || 0)); all = L; L.forEach(loadKeys); draw();
    });
    D.onValue(R('live/r'), s => {
      const v = s.val() || {}, L = Object.keys(v).filter(u => u !== uid && now() - (v[u].at || 0) < 1800e3);
      $('#ask').innerHTML = L.map(u => `<div class="req"><span>${esc(v[u].dev || 'Máy lạ')} xin xem, mã <b>${codeOf(u)}</b></span><button type="button" class="b1" data-ok="${esc(u)}">Cho phép</button><button type="button" data-no="${esc(u)}">Bỏ</button></div>`).join('');
    });
    $('#ask').onclick = e => { const b = e.target.closest('button'); if (!b) return; const u = b.dataset.ok || b.dataset.no; if (b.dataset.ok) D.set(R('live/t/' + u), true); D.remove(R('live/r/' + u)); };
    setInterval(draw, 1000);
    const h = decodeURIComponent(location.hash.slice(1)); if (h) want = h;
  }
  const num = x => { const o = { w: String(x.w || '').replace(/[^\d/]/g, ''), s: /^[LRWS]$/.test(x.s) ? x.s : 'R', id: String(x.id || ''), m: String(x.m || 'full'), tt: String(x.tt || '') }; ['el', 'cur', 'q', 'la', 'aw', 'lv', 'nd', 'cf', 'at', 't0', 'act'].forEach(k => { o[k] = Number(x[k]) || 0; }); return o; }; // dữ liệu từ máy học sinh: ép về số trước khi ghép vào trang
  let want = '';
  const parse = t => { try { return JSON.parse(t); } catch (_) { return null; } };

  /* ---- đáp án của đề (để thấy đúng / sai ngay) */
  function loadKeys(x) {
    const k = x.id + '-' + x.s; if (keys[k] || !/^c\d+t\d$/.test(x.id) || !/^[LR]$/.test(x.s)) return; keys[k] = { q: [] };
    fetch(`data/${k}.json?v=${MT.V}`).then(r => r.json()).then(d => {
      const sec = MT.deobf(d.x, x.id + x.s), K = { q: [], parts: d.parts };
      d.parts.forEach((p, i) => { K.q.push({ n: p.n, qs: p.qs, keys: sec.parts[i].keys, title: p.title || '' }); });
      keys[k] = K; draw(); if (sel) drawLog();
    }).catch(() => {});
  }
  const partsOf = x => { const K = keys[x.id + '-' + x.s]; return K ? K.q.filter(p => x.m === 'full' || 'p' + p.n === x.m) : []; };
  function mark(p, n, A) { // '' chưa làm · 1 đúng · 0 sai (câu chọn 2 chữ: ô đầu giữ cả 2)
    const k = String(p.keys[n]);
    if (Array.isArray(A[n]) || Array.isArray(A[n - 1])) { const b = Array.isArray(A[n]) ? n : n - 1, a = A[b], K = String(p.keys[b]).split(/[,/ ]+/).filter(Boolean), good = a.filter(v => K.includes(v)).length, i = n - b; return a.length <= i ? '' : good > i ? 1 : 0; }
    const v = A[n]; if (v == null || !String(v).trim()) return ''; return MT.gapOk(v, k) || String(v) === k ? 1 : 0;
  }

  /* ---- tình trạng 1 em */
  function look(x) {
    const age = now() - x.at, fin = x.ph !== 'work' && x.ph !== 'retry', lost = !fin && (x.off || age > DEAD);
    const run = !fin && !lost && !x.aw && !(x.s === 'L' && String(x.au)[0] === '2' && x.m === 'full'), el = x.el + (run ? Math.min(age, 20e3) / 1000 : 0);
    const idle = x.act ? (now() - x.act) / 1000 : 0, same = el - (x.la || 0); let k = 'ok', t = 'Đang làm';
    if (fin) { k = 'fin'; t = x.sc ? `Đã nộp, ${x.sc}` : 'Đã nộp'; }
    else if (lost) { k = 'lost'; t = 'Đã đóng trang'; }
    else if (x.aw) { k = 'bad'; t = `Rời trang ${hms(age / 1000)}`; }
    else if (x.s === 'L' && String(x.au)[0] === '2' && idle > 45) { k = 'warn'; t = 'Đang dừng audio'; }
    else if (x.s !== 'S' && idle > 90 && x.s !== 'L') { k = 'warn'; t = `Ngồi yên ${hms(idle)}`; }
    else if (x.s === 'R' && Object.keys(x.A).length && same > 120) { k = 'warn'; t = `Kẹt ${hms(same)}${x.q ? ', câu ' + x.q : ''}`; }
    else if (x.ph === 'retry') t = 'Đang sửa câu sai';
    return { k, t, el, fin: fin || lost && now() - (x.off || x.at) > 600e3, sent: fin, lost };
  }
  function tally(x) { let done = 0, ok = 0, tot = 0; partsOf(x).forEach(p => p.qs.forEach(n => { tot++; const m = mark(p, n, x.A); if (m !== '') { done++; ok += m; } })); return { done, ok, tot }; }
  const title = x => x.s === 'W' ? 'Writing' + (/\d/.test(x.tt) ? ' ' + x.tt.replace(/^Real test · /, '') : '') : x.s === 'S' ? x.tt + (x.m === 'full' ? '' : ' P' + x.m[1]) : `Cam ${x.id.replace(/^c(\d+)t(\d)$/, '$1 T$2')} ${SK[x.s] || ''}${x.m === 'full' ? '' : ' P' + x.m[1]}`;
  const where = x => { if (x.s === 'W') { const w = String(x.w).split('/'); return `Task ${x.cur}, ${w[x.cur - 1] || 0} từ`; } if (x.s === 'S') return `Part ${x.cur}, câu ${String(x.w).replace('/', ' / ')}`; const c = tally(x), a = String(x.au); return `${x.s === 'L' ? 'Part' : 'Passage'} ${x.cur}${x.s === 'L' && a[0] === '1' && a.slice(2) !== String(x.cur) ? ` (audio Part ${esc(a.slice(2))})` : ''}, ${c.done}/${c.tot || '…'} câu, đúng ${c.ok}`; };
  const mode = x => x.md === 'real' ? 'Thi thật' : x.m === 'full' ? 'Có cô hỗ trợ' : 'Luyện từng phần';
  const grid = x => partsOf(x).map(p => `<div class="gr">${p.qs.map(n => { const m = mark(p, n, x.A); return `<i class="${m === '' ? '' : m ? 'g' : 'r'}${x.q === n ? ' now' : ''}${x.F.includes(n) ? ' fl' : ''}">${n}</i>`; }).join('')}</div>`).join('');

  let sig = '';
  function draw() {
    const live = all.filter(x => !look(x).fin), fin = all.filter(x => look(x).fin), need = live.filter(x => /warn|bad/.test(look(x).k)).length;
    $('#sum').textContent = live.length ? `${live.filter(x => !look(x).lost).length} em đang làm bài${need ? `, ${need} em cần để ý` : ''}` : ''; document.title = (need ? `(${need}) ` : '') + 'Theo dõi bài làm';
    if (want) { const x = all.find(y => y.key === want || y.u === want); if (x) { want = ''; open(x.key); } }
    const card = x => { const l = look(x); return `<button type="button" class="cd ${l.k}${sel === x.key ? ' on' : ''}" data-k="${esc(x.key)}"><span class="h"><b>${esc(x.n)}</b><small>${esc(x.c)}</small><time>${hms(l.el)}</time></span><span class="tt">${esc(title(x))}<small>${mode(x)}</small></span><span class="st">${esc(l.t)}</span><span class="wh">${where(x)}</span>${sel ? '' : grid(x)}</button>`; };
    const h = (live.length ? `<div class="cds">${live.map(card).join('')}</div>` : '<p class="hint">Chưa có em nào đang làm bài.<br>Em nào vào làm thì thẻ của em đó tự hiện ở đây.</p>') + (fin.length ? `<h2 class="fh">Vừa xong</h2><div class="cds small">${fin.slice(-6).reverse().map(card).join('')}</div>` : '');
    if (h !== sig) { sig = h; $('#main').innerHTML = h; }
    document.body.classList.toggle('two', !!sel); if (sel) side();
  }
  $('#main').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) sel === b.dataset.k ? close() : open(b.dataset.k); });

  /* ---- xem 1 em */
  function close() { subs.forEach(f => f()); subs = []; if (sel) { D.remove(R('live/m/' + sel + '/view')).catch(() => {}); D.onDisconnect(R('live/m/' + sel + '/view')).cancel(); } sel = null; mir = null; $('#view').hidden = true; $('#view').innerHTML = ''; draw(); }
  function open(key) {
    if (sel) close(); sel = key; det = { log: [], msg: {}, ack: {} }; mir = { b: 0, pc: null, wait: [], pos: { sc: {}, p: null } }; const v = R('live/m/' + key + '/view');
    $('#view').hidden = false; $('#view').innerHTML = `<div class="scr"><div class="fit"><iframe id="fr" sandbox="allow-same-origin" title="Màn hình của em" tabindex="-1"></iframe><i id="cur" hidden></i></div><p class="hint" id="wait">Đang lấy màn hình của em…</p></div>
      <aside><button type="button" class="x" id="x">Đóng</button><div id="info"></div><div id="say"></div><h3>Nhật ký</h3><ol id="log"></ol></aside>`;
    $('#x').onclick = close; sayBox();
    const beat = () => D.set(v, D.serverTimestamp()).catch(() => {}); beat(); D.onDisconnect(v).remove(); const t = setInterval(beat, 20e3); subs.push(() => clearInterval(t));
    const on = (q, f, k) => subs.push((k ? D.onChildAdded : D.onValue)(q, f, () => {}));
    on(D.query(R('live/d/' + key + '/log'), D.limitToLast(120)), s => { det.log = Object.values(s.val() || {}).sort((a, b) => a.at - b.at); drawLog(); });
    on(R('live/d/' + key + '/mir/base'), s => { const b = s.val(); if (!b) { $('#wait') && ($('#wait').hidden = false); return; } mir.b = b.b; mir.base = b; mir.pc = parse(b.j) || []; mir.wait.filter(p => p.b === b.b).forEach(patch); mir.wait = []; frame(); });
    on(R('live/d/' + key + '/mir/p'), s => { const p = s.val(); if (p.b !== mir.b) { if (p.b > mir.b) mir.wait.push(p); return; } patch(p); paint(); }, 1);
    on(R('live/d/' + key + '/mir/pos'), s => { const v = s.val(), p = v && parse(v.j); if (p) { mir.pos = p; place(); } });
    on(R('live/m/' + key + '/msg'), s => { det.msg = s.val() || {}; drawSent(); }); on(R('live/m/' + key + '/ack'), s => { det.ack = s.val() || {}; drawSent(); });
    draw(); history.replaceState(null, '', '#' + encodeURIComponent(key)); if (innerWidth < 900) $('#view').scrollIntoView({ behavior: 'smooth' });
  }

  /* màn hình của em: khung không chạy script, vẽ lại đúng cỡ máy em rồi thu nhỏ cho vừa */
  let mir = null;
  function patch(p) { const d = parse(p.j); if (!d) return; if (d.c) d.c.forEach(([i, s]) => { mir.pc[i] = s; }); else if (d.s) mir.pc.splice(d.s[0], d.s[1], ...d.s[2]); }
  function frame() {
    const f = $('#fr'), b = mir.base; if (!f) return; $('#wait').hidden = true; f.style.width = b.w + 'px'; f.style.height = b.h + 'px'; const css = String(b.css || '').split('|').filter(h => /^(css|\/)[\w./?=-]*$/.test(h));
    f.onload = () => { mir.ok = true; paint(); css.length && setTimeout(place, 400); }; mir.ok = false;
    f.srcdoc = `<!DOCTYPE html><html><head><base href="${location.origin}${location.pathname.replace(/[^/]*$/, '')}"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'none'">${css.map(h => `<link rel="stylesheet" href="${esc(h)}">`).join('')}<style>*{animation:none!important;transition:none!important}html,body{pointer-events:none}[data-lvf]{outline:3px solid #f2a02c!important;outline-offset:1px}</style></head><body></body></html>`; fit();
  }
  function paint() { const f = $('#fr'); if (!f || !mir.ok || !mir.pc) return; const d = f.contentDocument; if (!d || !d.body) return; d.body.className = mir.pc[0]; d.body.innerHTML = mir.pc.slice(1).join(''); const x = all.find(y => y.key === sel), t = d.querySelector('#timer'); if (x && t) t.textContent = '🕓 ' + hms(look(x).el); place(); }
  function place() {
    const f = $('#fr'); if (!f || !mir || !mir.ok) return; const d = f.contentDocument, P = mir.pos || {}; if (!d || !d.body) return;
    for (const k in P.sc || {}) { if (k === 'w') { f.contentWindow.scrollTo(0, P.sc[k]); continue; } const e = d.querySelector(`[data-lv="${CSS.escape(k)}"]`) || d.getElementById(k); if (e) e.scrollTop = P.sc[k]; }
    const c = $('#cur'), q = P.p; c.hidden = !q; if (q) { c.style.left = q[0] * mir.z + 'px'; c.style.top = q[1] * mir.z + 'px'; if (q[2] !== mir.cl) { mir.cl = q[2]; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } }
  }
  function fit() { const f = $('#fr'), b = mir && mir.base; if (!f || !b) return; const box = $('.scr'), z = Math.min(1, box.clientWidth / b.w, (innerWidth < 900 ? innerHeight * .75 : innerHeight - 235) / b.h); mir.z = z; f.style.transform = `scale(${z})`; const w = $('.fit'); w.style.width = b.w * z + 'px'; w.style.height = b.h * z + 'px'; place(); }
  addEventListener('resize', fit);

  function side() {
    const x = all.find(y => y.key === sel); if (!x) return; const l = look(x), hc = Object.values(x.H).reduce((a, b) => a + b, 0);
    const h = `<h2>${esc(x.n)} <small>${esc(x.c)}</small></h2><p>${esc(title(x))} · ${mode(x)}</p><p class="big"><time>${hms(l.el)}</time><span class="st ${l.k}">${esc(l.t)}</span></p><p>${where(x)}</p>${grid(x)}<p class="mini">${[x.lv ? `rời trang ${x.lv} lần` : '', hc ? `tô ${hc} cụm ở đề` : '', x.nd ? `máy đã nhắc ${x.nd} lần` : '', x.cf ? `bấm Ctrl F ${x.cf} lần` : '', x.dev === 'phone' ? 'làm bằng điện thoại' : ''].filter(Boolean).join(' · ')}</p>`;
    const i = $('#info'); if (i && i.dataset.h !== h) { i.dataset.h = h; i.innerHTML = h; }
    const f = $('#fr'), t = f && mir && mir.ok && f.contentDocument && f.contentDocument.querySelector('#timer'); if (t) t.textContent = '🕓 ' + hms(l.el);
    sayBox(l, x);
  }

  /* lời nhắc: câu sẵn của cô (js/coach.js) theo tình trạng + ô tự gõ */
  let boxKind = '';
  const QUICK = { R: ['stuck', 'chg', 'pace2'], L: ['gaps', 'pause', 'end'], W: ['w2', 'm30', 'm55'] };
  function sayBox(l, x) {
    const s = $('#say'); if (!s) return; x = x || all.find(y => y.key === sel); if (!x) return; l = l || look(x);
    const why = x.s === 'S' ? 'Speaking đang thu âm nên không nhắc.' : x.md === 'real' ? 'Em chọn Thi thật nên cô chỉ xem.' : l.sent ? 'Em đã nộp bài.' : l.lost ? 'Em đã đóng trang.' : '', k = sel + '|' + why; if (s.dataset.k === k) return; s.dataset.k = k;
    if (why) { s.innerHTML = `<p class="no">${why}</p>`; return; }
    const L = QUICK[x.s].flatMap(q => COACH.LINES[q].slice(0, 1));
    s.innerHTML = `<h3>Nhắc em</h3><form><input id="tx" maxlength="120" autocomplete="off" placeholder="Cô gõ lời nhắc…"><button class="b1">Gửi</button></form><div class="qk">${L.map(t => `<button type="button">${esc(t)}</button>`).join('')}</div><ul id="sent"></ul>`;
    $('form', s).onsubmit = e => { e.preventDefault(); const t = $('#tx').value.trim(); if (t) { send(t); $('#tx').value = ''; } }; $('.qk', s).onclick = e => { const b = e.target.closest('button'); if (b) { b.disabled = true; setTimeout(() => { b.disabled = false; }, 3000); send(b.textContent); } }; drawSent();
  }
  function send(t) { D.push(R('live/m/' + sel + '/msg'), { t, at: D.serverTimestamp() }).catch(() => alert('Chưa gửi được, cô thử lại giúp em.')); }
  function drawSent() { const u = $('#sent'); if (!u) return; const T = Object.entries(det.msg).filter(([, m]) => now() - m.at < 3 * 3600e3).slice(-3).reverse(); u.innerHTML = T.map(([k, m]) => `<li><span>${esc(m.t)}</span><b class="${det.ack[k] ? 'g' : ''}">${det.ack[k] ? '✓ Em đã thấy' : now() - m.at > 95e3 ? 'Em chưa thấy' : 'Đã gửi'}</b></li>`).join(''); }

  function say1(x, r0) {
    const r = { ...r0, q: Number(r0.q) || 0, e: Number(r0.e) || 0 }; if (/^(in|play|pause)$/.test(r.k)) r.v = Number(r.v) || 0; else if (r.v != null) r.v = String(r.v); if (r.f != null) r.f = String(r.f);
    const p = partsOf(x).find(p => p.qs.includes(r.q)), mk = v => { if (!p || !v) return ''; const m = MT.gapOk(v, p.keys[r.q]) || String(p.keys[r.q]).split(/[,/ ]+/).sort().join(', ') === v; return m ? ' <b class="g">✓</b>' : ' <b class="r">✗</b>'; }, e = esc;
    switch (r.k) {
      case 'start': return 'Bắt đầu làm'; case 'resume': return 'Mở lại bài đang làm dở'; case 'retry': return 'Bắt đầu sửa câu sai';
      case 'a': return !r.v ? `Xóa câu ${r.q} (${e(r.f)})` : r.f ? `Đổi câu ${r.q}: ${e(r.f)}${mk(r.f)} → ${e(r.v)}${mk(r.v)}` : `Câu ${r.q}: ${e(r.v)}${mk(r.v)}`;
      case 'flag': return `Gắn cờ câu ${r.q}`; case 'unflag': return `Gỡ cờ câu ${r.q}`; case 'part': return `Sang ${x.s === 'R' ? 'Passage' : x.s === 'W' ? 'Task' : 'Part'} ${e(r.v)}`;
      case 'out': return 'Rời trang'; case 'in': return `Quay lại sau ${hms(r.v)}`; case 'hl': return `Tô ở đề bài (cụm thứ ${e(r.v)})`;
      case 'tip': return `Máy nhắc: ${e(COACH.NAMES[r.v] || (r.v === 'focus' ? 'bật Focus' : /^m\d/.test(r.v) ? 'mốc giờ' : 'động viên'))}`; case 'msg': return `Cô nhắc: ${e(r.v)}`; case 'find': return 'Bấm Ctrl F (bị chặn)';
      case 'play': return `Chạy audio (${hms(r.v)})`; case 'pause': return `Dừng audio (${hms(r.v)})`; case 'sub': return `Nộp bài${r.v ? ', ' + e(r.v) : ''}`;
    } return '';
  }
  function drawLog() { const o = $('#log'), x = all.find(y => y.key === sel); if (o && x) o.innerHTML = det.log.slice().reverse().map(r => { const t = say1(x, r); return t ? `<li class="${/^(out|find)$/.test(r.k) ? 'w' : r.k === 'msg' ? 'm' : ''}"><time>${hms(r.e)}</time><span>${t}</span></li>` : ''; }).join(''); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && sel) close(); });
  boot();
})();
