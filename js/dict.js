// Listen & Type (cô 1/1/2027, Nga + Linh): nghe đúng câu thoại Cambridge, gõ từ vào dòng đề. Dữ liệu: _src/dict/build.cjs → data/dict.json + audio/dict/<n>.mp3
// Mỗi từ: nghe → gõ; sai lần 1 thì chỉ nói sai kiểu gì + nghe lại; sai lần 2 mới hiện từ, chép 1 lần, cuối bài gặp lại. Từ sai vào đầu các bài sau (tối đa 8 từ).
(function () {
  'use strict';
  const CLASSES = ['IE701']; // mở thêm lớp = thêm mã lớp ở đây + DICT_CLASSES trong lobby.js (các em phải làm xong Cam 16, 17, 19, 20 rồi, không thì lộ đáp án)
  const P = new URLSearchParams(location.search), app = document.getElementById('app'), $ = s => app.querySelector(s), esc = MT.esc, KEY = 'ielts-dict-1', REV = 8, GAP = [0, 1, 3];
  const S = Object.assign({ w: {}, e: {}, c: {} }, MT.get(KEY) || {}), save = () => MT.set(KEY, S); // w[i] = {ok: đúng ngay lần đầu, l: bậc ôn, d: ngày ôn}; e = đếm kiểu lỗi
  const today = () => Math.floor((Date.now() + 7 * 36e5) / 864e5) + (+P.get('day') || 0);
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg>';
  const KIND = { s: 'Ending (-s)', f: 'Word form', p: 'Spelling', o: 'Other word' };
  const TIP = { s: 'Check the ending.', f: 'Right word family. Check the form.', p: 'Almost! Check the spelling.', o: 'Not this word. Listen again.' };
  let W = [], SZ = [], PRI = 8;

  /* ---------- âm thanh: 1 thẻ audio dùng chung (điện thoại chỉ cho tự phát sau lần chạm đầu) */
  const A = new Audio(), pre = new Audio(); pre.preload = 'auto';
  const lit = on => app.querySelectorAll('.pl').forEach(b => b.classList.toggle('on', on));
  A.onplaying = () => lit(true); A.onended = A.onpause = () => lit(false);
  A.onerror = () => { const t = $('.tip'); if (t && A.getAttribute('src')) t.textContent = 'No sound. Check your internet, then press Play.'; };
  const src = i => `audio/dict/${i}.mp3?v=1`;
  function play(i) { if (A.dataset.i !== String(i) || A.error) { A.src = src(i); A.dataset.i = i; } else A.currentTime = 0; const p = A.play(); if (p) p.catch(() => lit(false)); }

  /* ---------- chấm + đoán kiểu lỗi */
  const vars = k => k.split('/').flatMap(a => [a.replace(/[()]/g, ''), a.replace(/\([^)]*\)/g, ' ')]).map(MT.norm).filter(Boolean), show = k => k.split('/')[0].replace(/[()]/g, '').trim();
  function dist(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
  const plural = (a, b) => b === a + 's' || b === a + 'es' || b === a + "'s" || (/y$/.test(a) && b === a.slice(0, -1) + 'ies');
  const SUF = /^(|e|y|ing|ion|ions|ed|er|ers|ly|al|ic|ive|ful|ity|ness|ment|ance|ence)$/;
  function kind(ans, key) {
    const a = MT.norm(ans), V = vars(key); if (V.some(v => plural(a, v) || plural(v, a))) return 's';
    if (!a || V.some(v => /\d/.test(v))) return 'o';
    for (const v of V) { let n = 0; while (n < a.length && a[n] === v[n]) n++;
      for (; n >= 4 && n >= v.length * .5; n--) { const ra = a.slice(n), rv = v.slice(n); if (SUF.test(ra) && SUF.test(rv) && ra + rv !== 'e') return 'f'; } }
    return V.some(v => v.length > 3 && dist(a, v) <= (v.length > 10 ? 3 : v.length > 5 ? 2 : 1)) ? 'p' : 'o';
  }
  function diff(a, b) { // tô chữ cái của từ đúng mà em gõ thiếu / sai
    a = a.toLowerCase(); const B = b.toLowerCase(), m = [...Array(a.length + 1)].map(() => Array(B.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) m[i][j] = a[i] === B[j] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
    let i = 0, j = 0, o = ''; while (j < B.length) { if (i < a.length && a[i] === B[j]) { o += esc(b[j]); i++; j++; } else if (i < a.length && m[i + 1][j] >= m[i][j + 1]) i++; else { o += `<b>${esc(b[j])}</b>`; j++; } } return o;
  }
  const sent = x => { const V = x.a.split('/').flatMap(a => [a.replace(/[()]/g, ''), a.replace(/\([^)]*\)/g, '')]).map(v => v.trim()).filter(Boolean).sort((p, q) => q.length - p.length); // tô từ đúng trong lời thoại
    for (const v of V) { const m = new RegExp('(^|[^A-Za-z0-9])(' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z0-9])', 'i').exec(x.s); if (m) { const k = m.index + m[1].length; return esc(x.s.slice(0, k)) + '<b>' + esc(x.s.slice(k, k + m[2].length)) + '</b>' + esc(x.s.slice(k + m[2].length)); } } return esc(x.s); };

  /* ---------- trang chính */
  const ids = n => W.map((_, i) => i).filter(i => W[i].n === n), seen = i => !!S.w[i], due = () => W.map((_, i) => i).filter(i => S.w[i] && S.w[i].l > 0 && S.w[i].d <= today()).sort((a, b) => S.w[a].d - S.w[b].d);
  const stt = n => { const L = ids(n), k = L.filter(seen).length; return { k, n: L.length, c: !k ? '' : k < L.length ? 'work' : 'done', ok: L.filter(i => (S.w[i] || {}).ok).length }; };
  function home() {
    A.pause(); const N = SZ.map((_, i) => i + 1), nx = N.find(n => stt(n).c !== 'done'), D = due(), E = Object.keys(KIND).filter(k => S.e[k]);
    const tile = n => { const t = stt(n); return `<button class="set ${t.c}${n === nx ? ' now' : ''}" data-n="${n}">${n}<small>${t.c === 'done' ? `${t.ok}/${t.n}` : t.c ? `${t.k} of ${t.n}` : `${t.n} words`}</small></button>`; };
    app.innerHTML = `<div class="dh"><div class="top"><a href="./">← All tests</a></div><h1>Listen & Type</h1><p class="sub">Hear one sentence. Type the missing word.</p>
      ${nx ? `<button class="btn" id="go">${stt(nx).c ? 'Continue' : 'Start'} Set ${nx}</button>` : D.length ? '' : '<p class="sub"><b>All sets done. Well done!</b></p>'}
      ${!nx && D.length ? `<button class="btn" id="rv">Review ${D.length} word${D.length > 1 ? 's' : ''}</button>` : ''}
      <h3>Do these first</h3><div class="sets">${N.slice(0, PRI).map(tile).join('')}</div><h3>Extra</h3><div class="sets">${N.slice(PRI).map(tile).join('')}</div>
      ${E.length ? `<h3>My mistakes</h3><div class="errs">${E.sort((a, b) => S.e[b] - S.e[a]).map(k => `<span>${KIND[k]}<b>${S.e[k]}</b></span>`).join('')}</div>` : ''}</div>`;
    if (nx) $('#go').onclick = () => start(nx); if ($('#rv')) $('#rv').onclick = () => start(0);
    app.querySelectorAll('.set').forEach(b => b.onclick = () => start(+b.dataset.n));
    if (MT.tester()) all();
    scrollTo(0, 0);
  }
  function all() { // tài khoản mẫu: xem hết đáp án, theo đề
    const G = {}; W.forEach((x, i) => { const [t] = x.k.split('-'); (G[t] = G[t] || []).push(i); });
    app.insertAdjacentHTML('beforeend', `<div class="dh" id="tAll"><h1>All ${W.length} words</h1>${Object.keys(G).sort().map(t => `<h3>Cam ${t.slice(1, 3)} Test ${t[4]}</h3><ul class="lst">${G[t].sort((a, b) => W[a].k.split('-')[1] - W[b].k.split('-')[1]).map(i => `<li><button class="p" data-p="${i}">Play</button>${W[i].k.split('-')[1]}. <b>${esc(W[i].a)}</b> · Set ${W[i].n}<small>${esc(W[i].c).replace('\u0001', '____')}</small><small>${sent(W[i])}</small></li>`).join('')}</ul>`).join('')}</div>`);
    $('#tAll').onclick = e => { const b = e.target.closest('.p'); if (b) play(+b.dataset.p); };
  }

  /* ---------- 1 bài */
  let R = null;
  function start(n) {
    const again = n && stt(n).c === 'done', own = n ? ids(n).filter(i => again || !seen(i)) : [], old = due().filter(i => !own.includes(i)).slice(0, n ? REV : 20);
    R = { n, again, q: old.map(i => ({ i, rev: 1 })).concat(own.map(i => ({ i }))), done: 0, tot: old.length + own.length, ok: 0, miss: [] }; next();
  }
  function next() {
    if (!R.q.length) return finish(); const q = R.q.shift(), x = W[q.i]; let tries = 0, over = false; R.cur = q;
    app.innerHTML = `<div class="pt"><button class="x" id="x" aria-label="Close">✕</button><div class="bar"><i style="width:${Math.max(3, R.done / R.tot * 100)}%"></i></div><div class="fire">${Math.min(R.done + 1, R.tot)}/${R.tot}</div></div>
      <div class="card"><div class="qh"><span>${esc(x.h)}</span>${q.back ? '<i>Again</i>' : q.rev ? '<i>Review</i>' : ''}</div>
      <p class="cue">${esc(x.c).replace('\u0001', '<input class="in" id="a" aria-label="Missing word" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="40">')}</p>
      <button class="pl" id="pl">${PLAY}<span>Play again</span></button><p class="tip" role="status"></p><div id="bx"></div><button class="idk" id="idk">I don't know</button></div>
      <div class="foot" id="ft"><button class="btn" id="go" disabled>Check</button></div>`;
    const I = $('#a'), go = $('#go'), tip = $('.tip'); play(q.i); if (R.q[0]) pre.src = src(R.q[0].i);
    $('#x').onclick = home; $('#pl').onclick = () => { play(q.i); const f = $('#cp') || I; if (!f.disabled) f.focus({ preventScroll: true }); };
    I.oninput = () => { go.disabled = !I.value.trim(); }; I.focus({ preventScroll: true });
    I.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && !go.disabled) { e.preventDefault(); go.click(); } };
    const first = (ok, k) => { // chỉ lần gõ đầu tiên mới tính điểm
      if (q.back) return; R.done++; if (ok) R.ok++; else { R.miss.push({ i: q.i, a: I.value.trim(), k }); S.e[k] = (S.e[k] || 0) + 1; }
      const w = S.w[q.i] || { l: 0 }; if (!q.rev && !R.again) w.ok = ok ? 1 : 0; if (ok) { delete w.a; delete w.k; } else { w.a = I.value.trim().slice(0, 30); w.k = k; }
      if (!ok) { w.l = 1; w.d = today() + GAP[1]; } else if (q.rev && w.l) { w.l++; if (w.l > 2) w.l = 0; else w.d = today() + GAP[w.l]; } // sai → mai ôn; đúng → 3 ngày sau ôn lần cuối
      S.w[q.i] = w; if (x.n) S.c[x.n] = ids(x.n).filter(seen).length; save(); // c = số từ đã gặp mỗi bài (thẻ ở lobby đọc)
    };
    const end = ok => { over = true; I.disabled = true; I.classList.add(ok ? 'ok' : 'no'); $('#idk').remove(); $('#ft').className = 'foot ' + (ok ? 'ok' : 'no'); go.textContent = 'Continue'; go.onclick = next; };
    const fail = k => { end(false); tip.textContent = '';
      $('#bx').innerHTML = `<p class="ans">${I.value.trim() && k !== 'o' ? diff(I.value.trim(), show(x.a)) : esc(show(x.a))}</p>${I.value.trim() ? `<p class="you">You typed: ${esc(I.value.trim())}</p>` : '<p class="you"></p>'}<input class="in big" id="cp" aria-label="Type the word once" placeholder="Type it once" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><p class="say">${sent(x)}</p>`;
      R.q.splice(Math.min(R.q.length, 4), 0, { i: q.i, back: 1, rev: q.rev }); play(q.i); go.disabled = true; const c = $('#cp'); c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' });
      c.oninput = () => { const y = MT.gapOk(c.value, x.a); go.disabled = !y; c.classList.toggle('ok', y); }; c.onkeydown = e => { if (e.key === 'Enter' && !go.disabled) { e.preventDefault(); next(); } }; };
    $('#idk').onclick = () => { if (over) return; if (!tries) first(false, 'o'); fail('o'); };
    go.onclick = () => {
      if (over) return; const ok = MT.gapOk(I.value, x.a), k = ok ? '' : kind(I.value, x.a); if (!tries) first(ok, k); tries++;
      if (ok) { end(true); tip.textContent = ''; $('#bx').innerHTML = `<p class="say">${sent(x)}</p>`; if (tries > 1 && !q.back) R.q.splice(Math.min(R.q.length, 5), 0, { i: q.i, back: 1, rev: q.rev }); go.focus({ preventScroll: true }); return; }
      if (tries > 1) return fail(k);
      tip.textContent = TIP[k]; I.classList.add('shake'); setTimeout(() => I.classList.remove('shake'), 400); I.focus({ preventScroll: true }); if (k === 'o' || k === 's' || k === 'f') play(q.i);
    };
  }
  function finish() {
    A.pause(); let M = R.miss, ok = R.ok, tot = R.tot;
    if (R.n && !R.again) { const t = stt(R.n), L = ids(R.n).filter(i => !(S.w[i] || {}).ok); ok = t.ok; tot = t.n; M = L.map(i => ({ i, a: S.w[i].a || '', k: S.w[i].k || 'o' })).concat(M.filter(m => !L.includes(m.i))); }
    app.innerHTML = `<div class="end"><h1>${R.n ? `Set ${R.n} done` : 'Review done'}</h1><div class="big">${ok}/${tot}</div><p>right the first time</p>
      ${M.length ? `<ul class="lst">${M.map(m => `<li><div class="r"><span><button class="p" data-p="${m.i}">Play</button><b>${esc(show(W[m.i].a))}</b></span><i>${esc(m.a) || '–'}</i></div><small>${KIND[m.k]}</small></li>`).join('')}</ul><p>These words come back in your next set.</p>` : '<p>No mistakes!</p>'}
      <button class="btn" id="hm">Done</button></div>`;
    $('#hm').onclick = home; app.querySelectorAll('.p').forEach(b => b.onclick = () => play(+b.dataset.p)); scrollTo(0, 0);
  }

  async function boot() {
    const YA = MT.YA(); if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    const m = YA && YA.me(), c = String(m && m.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!MT.tester() && !CLASSES.includes(c)) { app.innerHTML = '<div class="dh"><div class="top"><a href="./">← All tests</a></div><h1>Not open for your class yet</h1></div>'; return; }
    try { const d = await (await fetch('data/dict.json?v=1')).json(); W = MT.deobf(d.x, d.id); SZ = d.sets; PRI = d.pri; } catch (e) { app.innerHTML = '<div class="dh"><h1>Cannot load the words</h1><p class="sub">Check your internet and open this page again.</p></div>'; return; }
    home();
  }
  boot();
})();
