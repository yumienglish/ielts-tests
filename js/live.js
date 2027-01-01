// Cô theo dõi trực tiếp (cô 29/12) – phần chạy ngầm ở máy học sinh. Trang cô xem: live.html + js/live-view.js.
// Firebase pet-unit8, ngăn live/ có khóa: chỉ máy cô đã được cấp quyền mới đọc được (kiểm: _src/live-rules-test.py).
//   live/s/<uid>/<sid>   tình trạng (đổi là gửi, tối thiểu 1,2 giây/lần; đứng yên 12 giây/lần)
//   live/d/<uid>/<sid>   log = nhật ký thao tác · mir = màn hình (CHỈ gửi khi cô đang mở xem em này)
//   live/d/<uid>/<sid>-nop/<giờ nộp>   bài Writing vừa nộp (cô 1/1/2027): máy cô lấy về chấm rồi xóa (.claude/scripts/live_zalo.py); live/s/…/nop = đang có bài chờ lấy
//   live/m/<uid>/<sid>   view = cô đang xem (cô 29/12: không nhắc qua web)
// Mọi lỗi mạng đều bỏ qua: không bao giờ được ảnh hưởng tới bài làm.
window.LIVE = (function () {
  'use strict';
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/', NAME = 'live';
  const CFG = { apiKey: 'AIzaSyDj7hOR6R-0go471lh2lB9MEkwVwO2eA08', authDomain: 'pet-unit8.firebaseapp.com', databaseURL: 'https://pet-unit8-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'pet-unit8', appId: '1:813660725270:web:0817d82abf03570b9ad537' };
  async function connect() { // dùng chung cho máy học sinh và trang cô xem
    const [a, u, d] = await Promise.all(['app', 'auth', 'database'].map(x => import(`${FB}firebase-${x}.js`)));
    const app = a.initializeApp(CFG, NAME), auth = u.initializeAuth(app, { persistence: [u.indexedDBLocalPersistence, u.browserLocalPersistence] });
    await auth.authStateReady(); const user = auth.currentUser || (await u.signInAnonymously(auth)).user;
    return { D: d, db: d.getDatabase(app), uid: user.uid };
  }
  let con = null; const link = () => con || (con = connect().catch(e => { con = null; throw e; })); // nối 1 lần, dùng chung
  let o, D, db, uid, sid, busy = 0, off = 0, state = 0; // state: 0 chưa nối · 1 đang nối · 2 đã nối
  const R = p => D.ref(db, p), now = () => Date.now() + off, quiet = p => { if (p && p.catch) p.catch(() => {}); };
  const put = (p, v) => quiet(D.set(R(p), v)), S = () => `live/s/${uid}/${sid}`, L = () => `live/d/${uid}/${sid}`, M = () => `live/m/${uid}/${sid}`;

  /* ---- vòng 1 giây: lấy tình trạng, so với lần trước, gửi phần đổi */
  let sentTxt = '', sentAt = 0, gone = 0, failAt = -1e9;
  function tick() {
    try {
      const x = o.get(), on = x && (x.ph === 'work' && x.el > 0 || x.ph === 'retry');
      if (state === 0) { if (on && performance.now() - failAt > 60000) begin(x); return; }
      if (state !== 2) return;
      if (!on && gone) return;
      if (on && gone) { gone = 0; D.goOnline(db); fresh(x); }
      diff(x); push(x, !on);
      if (!on) { gone = 1; stopMirror(); setTimeout(() => { if (gone && !busy) D.goOffline(db); }, 4000); }
    } catch (_) {}
  }
  function push(x, force) {
    const st = { el: x.el, act: x.act ? x.act + off : 0, a: JSON.stringify(x.a || {}), fl: Object.keys(x.fl || {}).join(), ph: x.ph, md: x.md || '', cur: x.cur || 0, q: x.q || 0, la: x.la || 0, aw: x.aw ? 1 : 0, lv: x.lv || 0,
      hc: JSON.stringify(x.hc || {}), nd: (x.nd || []).length, cf: x.cf || 0, au: x.au ? (x.au.p ? 1 : 2) + ':' + x.au.i : '', sc: x.sc || '', w: x.w || '' };
    const txt = JSON.stringify([st.a, st.fl, st.ph, st.md, st.cur, st.q, st.la, st.aw, st.hc, st.nd, st.cf, st.au, st.sc, st.w]), t = Date.now();
    if (!force && t - sentAt < (txt !== sentTxt ? 1200 : 12000)) return;
    sentTxt = txt; sentAt = t; if (x.au) st.at1 = Math.round(x.au.t || 0);
    quiet(D.update(R(S()), { ...st, at: D.serverTimestamp(), off: null }));
  }
  async function begin(x) {
    if ((o.me() || {}).user === 'kittest') return; // các bài thử tự động khác: không lên bảng của cô
    state = 1;
    try {
      ({ D, db, uid } = await link()); sid = `${o.id}-${o.s}-${o.m}`; D.goOnline(db);
      D.onValue(R('.info/serverTimeOffset'), s => { off = s.val() || 0; });
      D.onValue(R('.info/connected'), s => { if (s.val()) { quiet(D.onDisconnect(R(S() + '/off')).set(D.serverTimestamp())); sentAt = 0; } });
      state = 2; fresh(x); listen(); setTimeout(tick, 50);
    } catch (_) { state = 0; failAt = performance.now(); }
  }
  function fresh(x) { // vào phòng: thẻ tên + mở nhật ký. Bài mới tinh thì xóa nhật ký lần trước
    const m = o.me() || {}, anew = x.ph === 'work' && x.el < 40; if (anew) put(L(), null);
    quiet(D.update(R(S()), { n: String(m.name || 'Học sinh').slice(0, 40), c: String(m.cls || '').slice(0, 20), id: o.id, s: o.s, m: o.m, tt: String(o.title || '').slice(0, 80), dev: Math.min(screen.width, screen.height) < 600 ? 'phone' : 'pc', t0: now() - x.el * 1000, on: D.serverTimestamp() }));
    prev = null; log(x, x.ph === 'retry' ? 'retry' : anew ? 'start' : 'resume'); sentTxt = '';
  }

  /* ---- nhật ký: so 2 lần liên tiếp */
  let prev = null, done = {}, wait = {}, outAt = 0;
  const val = v => Array.isArray(v) ? v.slice().sort().join(', ') : String(v == null ? '' : v).trim().slice(0, 60);
  function log(x, k, more) { quiet(D.push(R(L() + '/log'), { e: x.el, k, ...(more || {}), at: D.serverTimestamp() })); }
  function diff(x) {
    const a = {}; for (const k in x.a || {}) a[k] = val(x.a[k]);
    const cp = { ph: x.ph, cur: x.cur, fl: { ...(x.fl || {}) }, aw: !!x.aw, hc: { ...(x.hc || {}) }, nd: (x.nd || []).length, cf: x.cf || 0, au: x.au ? !!x.au.p : null };
    if (!prev) { prev = cp; done = a; wait = {}; return; }
    const t = Date.now(), P = prev; prev = cp;
    for (const k of new Set([...Object.keys(a), ...Object.keys(done)])) { // gõ xong 1,5 giây mới ghi, khỏi ghi từng chữ
      const v = a[k] || '', d = done[k] || ''; if (v === d) { delete wait[k]; continue; }
      if (!wait[k] || wait[k][0] !== v) { wait[k] = [v, t]; if (x.ph === P.ph) continue; }
      if (t - wait[k][1] < 1500 && x.ph === P.ph) continue;
      log(x, 'a', { q: +k, f: d, v }); done[k] = v; delete wait[k];
    }
    for (const n in cp.fl) if (!P.fl[n]) log(x, 'flag', { q: +n });
    if (cp.ph === P.ph) for (const n in P.fl) if (!cp.fl[n]) log(x, 'unflag', { q: +n });
    if (cp.cur !== P.cur) log(x, 'part', { v: cp.cur });
    if (cp.aw && !P.aw) { outAt = t; log(x, 'out'); } else if (!cp.aw && P.aw) log(x, 'in', { v: Math.max(1, Math.round((t - outAt) / 1000)) });
    for (const i in cp.hc) if (cp.hc[i] > (P.hc[i] || 0)) log(x, 'hl', { v: cp.hc[i] });
    if (cp.nd > P.nd) log(x, 'tip', { v: String(x.nd[x.nd.length - 1][0]) });
    if (cp.cf > P.cf) log(x, 'find');
    if (cp.au != null && P.au != null && cp.au !== P.au) log(x, cp.au ? 'play' : 'pause', { v: Math.round(x.au.t || 0) });
    if (cp.ph !== P.ph) log(x, 'sub', { v: x.sc || '' });
  }

  /* ---- cô đang xem */
  let seenTimer = 0, viewing = false;
  function listen() {
    D.onValue(R(M() + '/view'), s => {
      const v = s.val(), on = !!v && now() - v < 50000; clearTimeout(seenTimer);
      if (on) seenTimer = setTimeout(() => watching(false), 50000); watching(on);
    }, () => {});
  }
  function watching(on) {
    if (on === viewing) return; viewing = on;
    let c = document.querySelector('.lvw'); const box = document.querySelector('#timer') || document.querySelector('#tTitle');
    if (on && !c && box) { c = document.createElement('span'); c.className = 'lvw'; c.title = 'Cô đang xem em làm bài'; c.innerHTML = '👩‍🏫<span> Cô đang xem</span>'; box.after(c); } else if (!on && c) c.remove();
    if (on && !gone) startMirror(); else stopMirror();
  }

  /* ---- màn hình của em: gửi trang (đã bỏ phần ẩn) 1 lần, sau đó chỉ gửi mảnh vừa đổi */
  let mir = null;
  const CUT = /(?=<(?:div|p|section|button|li|tr|h[1-4]|label|nav|input|textarea|span class="(?:card|dz))\b)/;
  function snap() {
    const src = document.body, c = src.cloneNode(true), Q = 'input,textarea,select';
    const A = src.querySelectorAll(Q), B = c.querySelectorAll(Q), act = document.activeElement;
    A.forEach((e, i) => { const b = B[i]; if (!b) return;
      if (e.type === 'checkbox' || e.type === 'radio') b.toggleAttribute('checked', e.checked); else if (e.tagName === 'TEXTAREA') b.textContent = e.value; else b.setAttribute('value', e.value);
      if (e === act) b.setAttribute('data-lvf', ''); });
    c.querySelectorAll('script,audio,video,iframe,noscript').forEach(e => e.remove()); c.querySelectorAll('.part[hidden]').forEach(e => { e.innerHTML = ''; });
    return [src.className].concat(c.innerHTML.split(CUT));
  }
  const page = () => ({ w: innerWidth, h: innerHeight, css: [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')).join('|') });
  function delta(A, B) {
    if (A.length === B.length) { const c = []; B.forEach((s, i) => { if (s !== A[i]) c.push([i, s]); }); return c.length ? { c } : null; }
    let i = 0, j = 0; const n = Math.min(A.length, B.length); while (i < n && A[i] === B[i]) i++; while (j < n - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++;
    return { s: [i, A.length - i - j, B.slice(i, B.length - j)] };
  }
  function sendBase() { mir.pc = snap(); mir.b = Date.now(); mir.n = 0; put(L() + '/mir', { base: { b: mir.b, ...page(), j: JSON.stringify(mir.pc) }, pos: { j: JSON.stringify({ sc: mir.sc, p: mir.p }) } }); }
  function flush() {
    if (!mir) return; mir.t = 0; try {
      if (mir.n > 200) return sendBase(); const B = snap(), d = delta(mir.pc, B); mir.pc = B; if (!d) return;
      mir.n++; quiet(D.push(R(L() + '/mir/p'), { b: mir.b, j: JSON.stringify(d) }));
    } catch (_) {}
  }
  const dirty = () => { if (mir && !mir.t) mir.t = setTimeout(flush, 500); };
  const posSoon = () => { if (mir && !mir.pt) mir.pt = setTimeout(() => { if (!mir) return; mir.pt = 0; put(L() + '/mir/pos', { j: JSON.stringify({ sc: mir.sc, p: mir.p }) }); }, 350); };
  function keyOf(e) { if (e === document || e === document.documentElement || e === document.body) return 'w'; let k = e.getAttribute('data-lv'); if (!k) { k = e.id || 'v' + (++mir.k); e.setAttribute('data-lv', k); } return k; }
  function startMirror() {
    if (mir) return; mir = { sc: {}, p: null, k: 0, t: 0, pt: 0, n: 0, un: [] };
    const on = (t, k, f, op) => { t.addEventListener(k, f, op); mir.un.push(() => t.removeEventListener(k, f, op)); }, cap = { capture: true, passive: true };
    document.querySelectorAll('body *').forEach(e => { if (e.scrollTop > 0) mir.sc[keyOf(e)] = Math.round(e.scrollTop); }); if (scrollY) mir.sc.w = Math.round(scrollY);
    on(document, 'scroll', e => { const t = e.target, k = keyOf(t); mir.sc[k] = Math.round(k === 'w' ? scrollY : t.scrollTop); posSoon(); }, cap);
    const pt = e => { mir.p = [Math.round(e.clientX), Math.round(e.clientY), (mir.p ? mir.p[2] : 0) + (e.type === 'pointerdown' ? 1 : 0)]; posSoon(); };
    on(document, 'pointermove', pt, cap); on(document, 'pointerdown', pt, cap); on(document, 'input', dirty, cap); on(document, 'change', dirty, cap); on(document, 'focusin', dirty, cap);
    on(window, 'resize', () => { clearTimeout(mir.rz); mir.rz = setTimeout(() => { if (mir) sendBase(); }, 600); });
    const skip = '#timer,#tm,.lvw', ob = new MutationObserver(l => { if (l.some(m => { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; return e && !e.closest(skip); })) dirty(); });
    ob.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'disabled', 'data-lv'] }); mir.un.push(() => ob.disconnect());
    try { sendBase(); } catch (_) {}
  }
  function stopMirror() { if (!mir) return; clearTimeout(mir.t); clearTimeout(mir.pt); clearTimeout(mir.rz); mir.un.forEach(f => f()); mir = null; if (db) put(L() + '/mir', null); }

  function start(opt) { // {id, s, m, title, get(), me()}
    if (o || new URLSearchParams(location.search).has('nolive')) return; o = opt;
    setInterval(tick, 1000); document.addEventListener('visibilitychange', () => setTimeout(tick, 60));
  }
  /* ---- bài Writing vừa nộp → máy cô. Trả true khi kho đã nhận; hỏng thì writing.js gửi lại lúc mở trang */
  async function nop(d) {
    const m = (o && o.me()) || {}; if (!o || !m.user || m.user === 'kittest') return false;
    busy++;
    try {
      const c = await link(), k = `${o.id}-${o.s}-${o.m}`, who = { n: String(m.name || 'Học sinh').slice(0, 40), c: String(m.cls || '').slice(0, 20), id: o.id, s: o.s, m: o.m, tt: String(o.title || '').slice(0, 80) };
      c.D.goOnline(c.db);
      await c.D.set(c.D.ref(c.db, `live/d/${c.uid}/${k}-nop/${d.at}`), { ...d, ...who, u: String(m.user).toLowerCase() });
      await c.D.update(c.D.ref(c.db, `live/s/${c.uid}/${k}`), { ...who, ph: 'done', nop: d.at, at: c.D.serverTimestamp() });
      return true;
    } finally { busy--; if (!busy && (gone || state === 0) && con) con.then(c => setTimeout(() => { if (!busy && (gone || state === 0)) c.D.goOffline(c.db); }, 1500)); }
  }
  return { start, connect, nop, CUT };
})();
