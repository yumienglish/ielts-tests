// IELTS Mock Tests – test page engine (cô 22/12/2026)
// test.html?t=c20t1&s=L|R&m=full|p1..p4
// Flow: work → Submit (try 1: only ✅/❌, no answers) → 🔁 Fix wrong answers (only wrong ones open) → Submit again
//       → answers + explanation (click a question: evidence + paraphrase pairs in the passage / transcript, ▶ plays that bit).
// Timing is relaxed (cô): audio can pause, the clock only warns.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const P = new URLSearchParams(location.search);
  const ID = (P.get('t') || '').replace(/[^\w-]/g, ''), SK = P.get('s') === 'L' ? 'L' : 'R';
  const MODE = /^p[1-4]$/.test(P.get('m') || '') ? P.get('m') : 'full';
  const KEY = MT.key(ID, SK, MODE), L8 = 'ABCDEFGHIJKLMNOP';
  const LIMIT = SK === 'R' ? (MODE === 'full' ? 3600 : 1200) : 0;
  const MIN_SEC = MODE === 'full' ? 180 : 90, MAX_EMPTY = 0.25;
  let D, SEC = null, PARTS, QS, INFO = {}, S, cur = 0, curQ = null, selQ = null;

  const fresh = old => ({ v: 1, sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), startedAt: null, el: 0, el2: 0,
    ans: {}, flags: {}, phase: 'work', r1: null, r2: null, retryAt: null, leaves: 0, leaves2: 0, cur: 0, au: { i: 0, t: 0 }, started: false,
    sent1: false, sent2: false, redo: old ? (old.redo || 0) + 1 : 0, toUp: false });
  const save = () => MT.set(KEY, S);
  const sec = () => SEC || (SEC = MT.deobf(D.x, ID + SK));
  const secPart = i => sec().parts[PARTS[i].idx];

  function toast(msg, ms) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 3500);
  }
  function modal(msg, yes, no) {
    if (!$('#modal')) document.body.insertAdjacentHTML('beforeend', '<div class="modal" id="modal" hidden><div class="mbox" role="dialog" aria-modal="true"><div class="mmsg" id="mMsg"></div><div class="mbtns"><button class="btn ghost" type="button" id="mYes"></button><button class="btn" type="button" id="mNo"></button></div></div></div>');
    return new Promise(res => {
      const m = $('#modal'), y = $('#mYes'), n = $('#mNo');
      $('#mMsg').innerHTML = msg; y.hidden = !yes; y.textContent = yes || ''; n.textContent = no;
      y.disabled = true; setTimeout(() => { y.disabled = false; }, 900); // a double tap cannot submit
      const done = v => { m.hidden = true; y.onclick = n.onclick = null; res(v); };
      y.onclick = () => done(true); n.onclick = () => done(false); m.hidden = false; n.focus();
    });
  }

  /* ============ BOOT */
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    try { D = await fetch(`data/${ID}-${SK}.json?v=${MT.V}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    catch (e) { document.body.innerHTML = '<p class="empty">This test is not available yet. <a href="./">‹ Back</a></p>'; return; }
    PARTS = D.parts.map((p, idx) => Object.assign({ idx }, p)).filter(p => MODE === 'full' || 'p' + p.n === MODE);
    if (!PARTS.length) { location.href = './'; return; }
    QS = PARTS.flatMap(p => p.qs);
    PARTS.forEach((p, i) => p.blocks.forEach(b => {
      const kind = { notes: 'gap', mcq: 'radio', tf: 'radio', match: 'sel', two: 'two' }[b.type];
      const qs = b.type === 'notes' ? [...b.html.matchAll(/@(\d+)/g)].map(m => +m[1]) : b.type === 'mcq' ? b.items.map(x => x.n)
        : b.type === 'two' ? b.items.flatMap(x => [x.n, x.n + 1]) : b.items.map(x => x[0]);
      qs.forEach(n => { INFO[n] = { part: i, kind, base: p.twin[n] || n, type: p.types[n] }; });
    }));
    // teacher redo link (?lamlai=yumi-lamlai): wipe this test on this device once
    const used = MT.get('ielts-mt-lamlai-used') || [];
    const old = MT.get(KEY);
    if (P.get('lamlai') && /^yumi-lamlai\d*$/.test(P.get('lamlai')) && !used.includes(KEY + P.get('lamlai'))) {
      used.push(KEY + P.get('lamlai')); MT.set('ielts-mt-lamlai-used', used); S = fresh(old); save();
      history.replaceState(null, '', location.pathname + `?t=${ID}&s=${SK}&m=${MODE}`);
    } else S = old && old.v === 1 ? old : fresh();
    cur = Math.min(S.cur || 0, PARTS.length - 1);
    document.title = `${D.title} · ${MT.skillName(SK)} – IELTS Mock Tests`;
    $('#tTitle').textContent = `${D.title} · ${MT.skillName(SK)}`;
    $('#tSub').textContent = MT.modeName(SK, MODE) + (MODE === 'full' ? ` · ${QS.length} questions` : ` · Questions ${PARTS[0].range}`);
    setupAudio(); buildAll(); setupHighlight(); tick(); setInterval(tick, 1000);
    if ((S.r1 && !S.sent1) || (S.r2 && !S.sent2)) send();
    $('#submit').onclick = onSubmit;
  }

  /* ============ RENDER */
  const qnB = n => `<b class="qn">${n}</b>`;
  function gap(n) { return `<span class="gw" data-q="${n}">${qnB(n)}<input class="gin" data-q="${n}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Question ${n}"><span class="ky" data-k="${n}"></span></span>`; }
  function blockHtml(b) {
    let h = '';
    if (b.head) h += `<h3 class="bh">${b.head}</h3>`;
    if (b.instr) h += `<p class="ins">${b.instr}</p>`;
    if (b.type === 'notes') h += b.html.replace(/@(\d+)/g, (_, n) => gap(+n));
    if (b.type === 'mcq' || b.type === 'two') h += b.items.map(x => {
      const two = b.type === 'two';
      return `<div class="ql qmcq" data-q="${x.n}"><div class="st">${qnB(two ? x.n + '–' + (x.n + 1) : x.n)} ${x.stem}${two ? ' <i class="note">(Choose TWO)</i>' : ''}</div>` +
        x.o.map((o, i) => `<label class="op" data-o="${L8[i]}"><input type="${two ? 'checkbox' : 'radio'}" name="q${x.n}" value="${L8[i]}" data-q="${x.n}"><b>${L8[i]}</b><span>${o}</span></label>`).join('') +
        `<span class="ky" data-k="${x.n}"></span></div>`;
    }).join('');
    if (b.type === 'tf') {
      const opts = b.kind === 'YNNG' ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN'];
      h += `<div class="box tfk">${opts.map((o, i) => `<div class="bo"><b style="width:6.2rem">${o}</b> ${b.kind === 'YNNG' ? ['if the statement agrees with the claims of the writer', 'if the statement contradicts the claims of the writer', 'if it is impossible to say what the writer thinks about this'][i] : ['if the statement agrees with the information', 'if the statement contradicts the information', 'if there is no information on this'][i]}</div>`).join('')}</div>`;
      h += b.items.map(([n, t]) => `<div class="ql qtf" data-q="${n}"><div class="st">${qnB(n)} ${t}</div><div class="tfo">${opts.map(o => `<label class="tfb"><input type="radio" name="q${n}" value="${o}" data-q="${n}"><span>${o}</span></label>`).join('')}</div><span class="ky" data-k="${n}"></span></div>`).join('');
    }
    if (b.type === 'match') {
      const letters = (b.letters || L8.slice(0, (b.box || []).length)).split('');
      if (b.stem) h += `<p class="st">${b.stem}</p>`;
      if (b.img) h += `${b.title ? `<h3 class="bh" style="text-align:center">${b.title}</h3>` : ''}<img class="mapimg" src="${b.img}" alt="">`;
      if (b.box) h += `<div class="box"><div class="bxh">${b.boxHead || ''}</div>${b.box.map((o, i) => `<div class="bo" data-b="${L8[i]}"><b>${L8[i]}</b> ${o}</div>`).join('')}</div>`;
      h += b.items.map(([n, t]) => `<div class="ql qm" data-q="${n}">${qnB(n)}<span class="mt">${t}</span><select class="sel" data-q="${n}" aria-label="Question ${n}"><option value=""></option>${letters.map(l => `<option>${l}</option>`).join('')}</select><span class="ky" data-k="${n}"></span></div>`).join('');
    }
    return `<div class="blk">${h}</div>`;
  }
  const marked = () => S.phase === 'done';
  function partQsHtml(i) {
    const p = PARTS[i], blocks = marked() ? secPart(i).blocks : p.blocks;
    let h = '';
    if (SK === 'L') h += `<div class="phead">Part ${p.n} <span>· Questions ${p.range}</span></div>${p.task ? `<p class="ins">${MT.esc(p.task)}</p>` : ''}`;
    else h += `<div class="phead">Reading Passage ${p.n} <span>· Questions ${p.range}</span></div>`;
    return h + blocks.map(blockHtml).join('');
  }
  function passageHtml(i) {
    const p = PARTS[i], paras = marked() ? secPart(i).paras : p.paras;
    return `<h2 class="pt">${MT.esc(p.title)}</h2>${p.sub ? `<p class="psub">${MT.esc(p.sub)}</p>` : ''}` +
      paras.map(([l, h]) => `<div class="para">${l || PARTS[i].paras.some(x => x[0]) ? `<b class="pl">${l}</b>` : ''}<p>${h}</p></div>`).join('') +
      (p.foot ? `<p class="foot">${MT.esc(p.foot)}</p>` : '');
  }
  function transcriptHtml(i) {
    const sp = secPart(i);
    return `<div class="trh">📜 Transcript <small>Part ${PARTS[i].n} · tap ▶ to listen</small></div>` + sp.lines.map((l, k) => l ? `<div class="ln" data-i="${k}"><button class="lplay" type="button" data-i="${k}" aria-label="Play">▶</button>${l[0] ? `<b class="sp">${l[0]}</b>` : ''}<span>${l[1]}</span></div>` : '<div class="sep"></div>').join('');
  }

  function buildAll() {
    const main = $('#main'), two = SK === 'R' || marked();
    document.body.classList.toggle('done', S.phase === 'done'); document.body.classList.toggle('retry', S.phase === 'retry');
    main.className = 'main' + (two ? ' two' : '');
    let h = '';
    if (SK === 'R') h += `<section class="pane ps" id="ps">${PARTS.map((p, i) => `<div class="part" data-p="${i}">${passageHtml(i)}</div>`).join('')}</section><div class="split" id="split"><i></i></div>`;
    h += `<section class="pane qs" id="qs">${PARTS.map((p, i) => `<div class="part" data-p="${i}">${partQsHtml(i)}</div>`).join('')}</section>`;
    if (SK === 'L' && marked()) h += `<div class="split" id="split"><i></i></div><section class="pane tr" id="tr">${PARTS.map((p, i) => `<div class="part" data-p="${i}">${transcriptHtml(i)}</div>`).join('')}</section>`;
    main.innerHTML = h;
    // mobile tabs
    const tabs = $('#mtabs');
    if (two) {
      const names = SK === 'R' ? [['ps', 'Passage'], ['qs', 'Questions']] : [['qs', 'Questions'], ['tr', 'Transcript']];
      tabs.hidden = false; tabs.innerHTML = names.map(([id, t], k) => `<button type="button" data-pane="${id}" class="${k === (SK === 'R' ? 0 : 0) ? 'on' : ''}">${t}</button>`).join('');
      $('#' + names[0][0]).classList.add('show');
      tabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; showPane(b.dataset.pane); };
    } else { tabs.hidden = true; tabs.innerHTML = ''; }
    setupSplit();
    fillInputs(); bindInputs(); showPart(cur, true); renderNav(); renderBar(); renderPlayer();
    if (marked()) { fillKeys(); main.addEventListener('click', onExplainClick); }
    if (SK === 'L' && MODE === 'full' && S.phase === 'work' && !S.started) startOverlay();
  }
  function showPane(id) {
    $$('#mtabs button').forEach(b => b.classList.toggle('on', b.dataset.pane === id));
    $$('#main .pane').forEach(p => p.classList.toggle('show', p.id === id));
  }
  function showPart(i, quiet) {
    cur = Math.max(0, Math.min(PARTS.length - 1, i)); S.cur = cur; save();
    $$('#main .part').forEach(d => { d.hidden = +d.dataset.p !== cur; });
    $$('#main .pane').forEach(p => { p.scrollTop = 0; });
    if (!quiet) { renderNav(); if (freeAudio()) loadPart(cur, 0, false); renderPlayer(); }
  }
  function setupSplit() {
    const sp = $('#split'), main = $('#main'); if (!sp) return;
    const r0 = parseFloat(localStorage.getItem('ielts-mt-split-dev')) || 0.5;
    const set = r => { r = Math.max(0.25, Math.min(0.75, r)); main.style.setProperty('--lw', r + 'fr'); main.style.setProperty('--rw', (1 - r) + 'fr'); return r; };
    set(r0);
    sp.onpointerdown = e => {
      sp.setPointerCapture(e.pointerId); const box = main.getBoundingClientRect(); let r = r0;
      sp.onpointermove = ev => { r = set((ev.clientX - box.left) / box.width); };
      sp.onpointerup = () => { sp.onpointermove = sp.onpointerup = null; localStorage.setItem('ielts-mt-split-dev', r); };
    };
    sp.ondblclick = () => { set(0.5); localStorage.setItem('ielts-mt-split-dev', 0.5); };
  }

  /* ============ ANSWERS */
  const ansOf = (A, n) => { const i = INFO[n]; if (i.kind === 'two') return (A[i.base] || []).slice().sort().join(', '); return A[n] || ''; };
  function answered(n) {
    const i = INFO[n]; if (i.kind === 'two') { const a = S.ans[i.base] || []; return n === i.base ? a.length >= 1 : a.length >= 2; }
    return !!String(S.ans[n] || '').trim();
  }
  function grade(A) {
    const ok = {};
    PARTS.forEach((p, k) => { const keys = secPart(k).keys;
      p.qs.forEach(n => { const i = INFO[n];
        if (i.kind === 'two') { const K = String(keys[i.base]).split(/[,/ ]+/).filter(Boolean), a = A[i.base] || [], m = a.filter(x => K.includes(x)).length;
          ok[n] = n === i.base ? m >= 1 : m >= 2; }
        else if (i.kind === 'gap') ok[n] = MT.gapOk(A[n], keys[n]);
        else ok[n] = !!A[n] && A[n] === keys[n];
      }); });
    const score = QS.filter(n => ok[n]).length;
    return { at: Date.now(), ans: JSON.parse(JSON.stringify(A)), ok, score, total: QS.length, band: MODE === 'full' ? MT.band(SK, score) : null };
  }
  const result = () => S.phase === 'done' ? (S.r2 || S.r1) : (S.phase === 'r1' || S.phase === 'retry') ? S.r1 : null;
  const editable = n => S.phase === 'work' || (S.phase === 'retry' && !(S.r1.ok[n] && (INFO[n].kind !== 'two' || S.r1.ok[INFO[n].base] && S.r1.ok[INFO[n].base + 1])));
  function fillInputs() {
    $$('#qs input, #qs select').forEach(el => {
      const n = +el.dataset.q, i = INFO[n]; if (!i) return;
      if (el.type === 'radio') el.checked = S.ans[n] === el.value;
      else if (el.type === 'checkbox') el.checked = (S.ans[n] || []).includes(el.value);
      else el.value = S.ans[n] || '';
      el.disabled = !editable(n);
      const q = el.closest('.ql') || el.closest('.gw'); if (q) q.classList.toggle('locked', S.phase === 'retry' && !editable(n));
    });
    $$('#qs .op').forEach(o => { o.classList.toggle('pick', !!$('input', o).checked); });
    markResults();
  }
  function markResults() {
    const R = result();
    $$('#qs .gw, #qs .qmcq, #qs .qtf, #qs .qm').forEach(el => {
      el.classList.remove('ok', 'no', 'half'); if (!R) return;
      const n = +el.dataset.q, i = INFO[n]; if (!i) return;
      if (i.kind === 'two') { const a = R.ok[n], b = R.ok[n + 1]; el.classList.add(a && b ? 'ok' : a || b ? 'half' : 'no'); }
      else el.classList.add(R.ok[n] ? 'ok' : 'no');
    });
  }
  function bindInputs() {
    const qs = $('#qs');
    qs.addEventListener('input', onInput); qs.addEventListener('change', onInput);
    qs.addEventListener('focusin', e => { const n = +((e.target.dataset || {}).q); if (n) { curQ = n; renderNavCur(); } });
  }
  let saveT = null;
  function onInput(e) {
    const el = e.target, n = +el.dataset.q; if (!n || !editable(n)) return;
    if (!S.startedAt) S.startedAt = Date.now();
    if (el.type === 'checkbox') {
      const box = el.closest('.qmcq'), on = $$('input:checked', box);
      if (on.length > 2) { el.checked = false; toast('Choose only TWO letters.'); return; }
      S.ans[n] = on.map(x => x.value);
    } else S.ans[n] = el.value;
    curQ = n;
    $$('.op', el.closest('.ql') || document.body).forEach(o => { o.classList.toggle('pick', !!$('input', o).checked); });
    clearTimeout(saveT); saveT = setTimeout(save, el.type === 'text' ? 400 : 0);
    renderNav(); renderBar();
  }

  /* ============ NAV */
  function qStatus(n) {
    const R = result(), c = [];
    if (R) c.push(INFO[n].kind === 'two' ? (R.ok[n] ? 'ok' : 'no') : R.ok[n] ? 'ok' : 'no');
    else if (answered(n)) c.push('ans');
    if (S.flags[n] && !R) c.push('flag');
    return c.join(' ');
  }
  function renderNav() {
    const nav = $('#nav');
    nav.innerHTML = PARTS.map((p, i) => {
      const done = p.qs.filter(answered).length;
      return `<div class="np${i === cur ? ' cur' : ''}" data-p="${i}"><b>${SK === 'L' ? 'Part' : 'Passage'} ${p.n}</b>` +
        p.qs.map(n => `<button class="qb ${qStatus(n)}" type="button" data-q="${n}">${n}</button>`).join('') +
        `<span class="cnt">${done} of ${p.qs.length}</span></div>`;
    }).join('') + `<div class="navr">${S.phase === 'work' ? '<button class="fl" type="button" id="flag" title="Mark this question to check later">⚑ Review</button>' : ''}<button class="pv" type="button" id="prevQ" aria-label="Previous">‹</button><button type="button" id="nextQ" aria-label="Next">›</button></div>`;
    nav.onclick = e => {
      const qb = e.target.closest('.qb'), np = e.target.closest('.np');
      if (qb) { goQ(+qb.dataset.q); return; }
      if (e.target.id === 'flag') { const n = curQ || PARTS[cur].qs[0]; S.flags[n] = !S.flags[n]; save(); renderNav(); return; }
      if (e.target.id === 'prevQ' || e.target.id === 'nextQ') { const k = QS.indexOf(curQ || PARTS[cur].qs[0]) + (e.target.id === 'nextQ' ? 1 : -1); if (k >= 0 && k < QS.length) goQ(QS[k]); return; }
      if (np && +np.dataset.p !== cur) showPart(+np.dataset.p);
    };
    renderNavCur();
  }
  function renderNavCur() {
    $$('#nav .qb').forEach(b => b.classList.toggle('cur', +b.dataset.q === curQ));
    const f = $('#flag'); if (f) f.classList.toggle('on', !!(curQ && S.flags[curQ]));
  }
  function qEl(n) { const b = INFO[n] ? INFO[n].base : n; return $(`#qs .gw[data-q="${n}"]`) || $(`#qs .ql[data-q="${n}"]`) || $(`#qs .ql[data-q="${b}"]`); }
  function goQ(n) {
    if (!INFO[n]) return;
    if (INFO[n].part !== cur) showPart(INFO[n].part);
    curQ = n; renderNavCur();
    if (window.matchMedia('(max-width:820px)').matches && $('#mtabs button[data-pane="qs"]')) showPane('qs');
    const el = qEl(n); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (marked()) { explain(n); return; }
    const inp = $(`input[data-q="${INFO[n].base}"]:not(:disabled), select[data-q="${n}"]:not(:disabled), input[data-q="${n}"]:not(:disabled)`, el.closest('.part'));
    if (inp && inp.type !== 'radio' && inp.type !== 'checkbox') inp.focus({ preventScroll: true });
  }

  /* ============ STATUS BAR + TIMER */
  function scoreLine(R) { return `<span class="sc">${R.score}/${R.total}${R.band != null ? `<span class="band">Band ${MT.bandTxt(R.band)}</span>` : ''}</span>`; }
  let sendState = '', sendErr = '';
  function sendTxt() {
    if (sendState === 'sending') return '<span class="sendst">Sending to your teacher…</span>';
    if (sendState === 'err') return `<span class="sendst err">Not sent (${MT.esc(sendErr)}) <button class="btn sm ghost" type="button" id="resend">Send again</button></span>`;
    if (S.sent1) return '<span class="sendst">✓ Sent to your teacher</span>';
    return '';
  }
  function renderBar() {
    const bar = $('#stbar'), sb = $('#submit');
    bar.classList.remove('done');
    if (S.phase === 'work') { bar.hidden = true; sb.hidden = false; sb.textContent = 'Submit'; sb.disabled = false; }
    else if (S.phase === 'r1') {
      const w = S.r1.total - S.r1.score; bar.hidden = false; sb.hidden = true;
      bar.innerHTML = `<span>Try 1: ${scoreLine(S.r1)}</span><span>❌ ${w} wrong</span><span class="sp">${sendTxt()}</span><button class="btn" type="button" id="retryBtn">🔁 Fix wrong answers</button>`;
    } else if (S.phase === 'retry') {
      const wrong = QS.filter(n => !S.r1.ok[n]), changed = fixedCount();
      bar.hidden = false; sb.hidden = false; sb.textContent = 'Submit again ✔'; sb.disabled = !changed;
      bar.innerHTML = `<span>Try 1: ${scoreLine(S.r1)}</span><span>✏️ Changed ${changed}/${wrong.length}</span><span class="sp"><small>Only the red questions are open. ${SK === 'L' ? 'Listen' : 'Read'} again, then submit.</small></span>${sendTxt()}`;
    } else {
      const R = S.r2 || S.r1; bar.hidden = false; bar.classList.add('done'); sb.hidden = true;
      bar.innerHTML = `<span>${S.r2 ? `Try 1: ${scoreLine(S.r1)} → Try 2: ` : 'Score: '}${scoreLine(R)}</span><span class="sp"><small>Tap a question to see why.</small> ${sendTxt()}</span><button class="btn sm ghost" type="button" id="retake">↺ Retake</button>`;
    }
    const rb = $('#retryBtn'); if (rb) rb.onclick = startRetry;
    const rs = $('#resend'); if (rs) rs.onclick = send;
    const rt = $('#retake'); if (rt) rt.onclick = retake;
  }
  function fixedCount() { return QS.filter(n => !S.r1.ok[n] && ansOf(S.ans, n) !== ansOf(S.r1.ans, n)).length; }
  function tick() {
    if (!S) return;
    const vis = !document.hidden;
    if (vis && S.phase === 'work' && (SK === 'R' || S.started || MODE !== 'full' || (au && !au.paused))) { S.el++; if (!S.startedAt) S.startedAt = Date.now(); if (S.el % 5 === 0) save(); }
    if (vis && S.phase === 'retry') { S.el2++; if (S.el2 % 5 === 0) save(); }
    showTime();
  }
  function showTime() {
    const t = $('#timer');
    if (S.phase === 'retry') { t.textContent = '✏️ ' + MT.fmt(S.el2); t.classList.remove('late'); }
    else if (S.phase !== 'work') { t.textContent = '⏱ ' + MT.fmt(S.r1.el || S.el); t.classList.remove('late'); }
    else if (LIMIT) {
      const left = LIMIT - S.el; t.textContent = left >= 0 ? MT.fmt(left) : '+' + MT.fmt(-left); t.classList.toggle('late', left < 0);
      if (left === 300) toast('⏰ 5 minutes left');
      if (left < 0 && !S.toUp) { S.toUp = true; save(); toast("⏰ Time is up! Check your answers and submit.", 6000); }
    } else t.textContent = '⏱ ' + MT.fmt(S.el);
    if (S.phase === 'retry') { const sb = $('#submit'); const c = fixedCount(); if (sb.disabled !== !c) renderBar(); }
  }
  // leaving the page
  let away = false;
  const tracking = () => S && (S.phase === 'work' || S.phase === 'retry');
  function goAway() { if (away || !tracking()) return; away = true; if (S.phase === 'retry') S.leaves2++; else S.leaves++; save(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) goAway(); else away = false; });
  window.addEventListener('blur', goAway); window.addEventListener('focus', () => { away = false; });

  /* ============ SUBMIT */
  async function onSubmit() {
    if (S.phase === 'work') {
      const empty = QS.filter(n => !answered(n)).length;
      if (S.el < MIN_SEC) { await modal(`Em mới làm được <b>${Math.max(1, Math.round(S.el / 60))} phút</b>. Làm kỹ thêm rồi hãy nộp nhé!`, null, 'Làm tiếp'); return; }
      if (empty > QS.length * MAX_EMPTY) { await modal(`Còn <b>${empty} câu</b> trống. Hãy làm thêm (đoán cũng được) rồi mới nộp nhé!`, null, 'Làm tiếp'); return; }
      if (!await modal(`Nộp bài lần 1?${empty ? `<small>Còn ${empty} câu chưa làm.</small>` : ''}<small>Sau khi nộp, em sẽ thấy câu đúng / sai (chưa có đáp án) và được sửa câu sai 1 lần.</small>`, 'Nộp', 'Làm tiếp')) return;
      if (au) au.pause();
      S.r1 = Object.assign(grade(S.ans), { el: S.el, leaves: S.leaves, startedAt: S.startedAt });
      S.phase = S.r1.score === S.r1.total ? 'done' : 'r1';
      addHist(); save(); rebuild(); send();
      if (S.phase === 'done') toast('🎉 Perfect! All answers are correct.', 5000);
    } else if (S.phase === 'retry') {
      if (!fixedCount()) { await modal('Em chưa sửa câu sai nào. Sửa ít nhất 1 câu rồi nộp lần 2 nhé!', null, 'OK'); return; }
      if (!await modal('Nộp bài lần 2?<small>Sau lần này sẽ hiện đáp án và giải thích.</small>', 'Nộp', 'Làm tiếp')) return;
      if (au) au.pause();
      S.r2 = Object.assign(grade(S.ans), { el: S.el2, leaves: S.leaves2 });
      S.phase = 'done'; addHist(); save(); rebuild(); send();
    }
  }
  function startRetry() {
    S.phase = 'retry'; S.retryAt = Date.now(); save(); rebuild();
    const first = QS.find(n => !S.r1.ok[n]); if (first) goQ(first);
  }
  async function retake() {
    if (!await modal('Làm lại đề này từ đầu?<small>Kết quả cũ vẫn lưu trong History.</small>', 'Làm lại', 'Không')) return;
    S = fresh(S); save(); location.reload();
  }
  function rebuild() { const main = $('#main'); main.removeEventListener('click', onExplainClick); selQ = null; buildAll(); showTime(); }

  /* ============ HISTORY (synced per account) */
  function addHist() {
    const H = MT.get(MT.HIST) || [], R = S.r2 || S.r1, ty = {};
    QS.forEach(n => { const t = INFO[n].type; ty[t] = ty[t] || [0, 0]; ty[t][1]++; if (S.r1.ok[n]) ty[t][0]++; });
    let e = H.find(x => x.sid === S.sid);
    if (!e) { e = { sid: S.sid, id: ID, s: SK, m: MODE, at: S.r1.at, sc1: S.r1.score, tot: S.r1.total, b1: S.r1.band, el: S.r1.el, ty }; H.push(e); }
    if (S.r2) { e.sc2 = S.r2.score; e.b2 = S.r2.band; }
    while (JSON.stringify(H).length > 50000) H.shift();
    MT.set(MT.HIST, H);
    void R;
  }

  /* ============ SEND TO TEACHER (Code.gs, same "btvn" flow as the homework sites) */
  function qText(n) {
    const el = qEl(n); if (!el) return 'Q' + n;
    const box = el.classList.contains('gw') ? (el.closest('.ql') || el.parentElement) : $('.st, .mt', el) || el;
    return box.textContent.replace(/\s+/g, ' ').trim().slice(0, 90);
  }
  function items(R) {
    return QS.map(n => { const k = secPart(INFO[n].part).keys[INFO[n].base];
      return { sec: (SK === 'L' ? 'Part ' : 'Passage ') + PARTS[INFO[n].part].n, n: 'Q' + n, q: qText(n), ans: ansOf(R.ans, n) || '(trống)', correct: String(k), ok: !!R.ok[n] }; });
  }
  function sections(its) {
    return PARTS.map(p => { const id = (SK === 'L' ? 'Part ' : 'Passage ') + p.n, x = its.filter(i => i.sec === id);
      return { id, title: id + ' · Q' + p.range, score: x.filter(i => i.ok).length, total: x.length, pending: false }; });
  }
  function base() {
    const m = (MT.YA() && MT.YA().me()) || {};
    return { app: 'btvn', unit: 'IELTS Mock', title: `IELTS Mock – ${D.title.replace(' · ', ' ')} ${MT.skillName(SK)} – ${MT.modeName(SK, MODE)}` + (S.redo ? ' – LÀM LẠI' : ''),
      name: m.name || '', cls: m.cls || '', sid: S.sid, redo: S.redo || 0 };
  }
  const iso = t => t ? new Date(t).toISOString() : null;
  function payload1() {
    const its = items(S.r1);
    return Object.assign(base(), { attempt: 1, canRetry: S.r1.score < S.r1.total, startedAt: iso(S.r1.startedAt || S.startedAt), submittedAt: iso(S.r1.at), timeTakenSec: S.r1.el,
      leaves: S.r1.leaves, score: S.r1.score, total: S.r1.total, sections: sections(its), items: its,
      extras: S.r1.band != null ? [{ label: 'Band (lần 1)', text: `${MT.skillName(SK)} ${S.r1.score}/40 ≈ band ${MT.bandTxt(S.r1.band)}` }] : [] });
  }
  function payload2() {
    const its = items(S.r2), first = items(S.r1);
    return Object.assign(base(), { attempt: 2, startedAt: iso(S.retryAt), submittedAt: iso(S.r2.at), timeTakenSec: S.r2.el, leaves: S.r2.leaves,
      score: S.r2.score, total: S.r2.total, sections: sections(its), items: its,
      first: { score: S.r1.score, total: S.r1.total, sections: sections(first), items: first, startedAt: iso(S.r1.startedAt || S.startedAt), submittedAt: iso(S.r1.at), timeTakenSec: S.r1.el, leaves: S.r1.leaves } });
  }
  async function post(p) {
    const YA = MT.YA(), tk = YA && YA.token(); if (tk) p.token = tk;
    const r = await fetch(MT.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) });
    const j = await r.json();
    if (!j.ok && j.auth && YA) { await YA.authFailed(MT.YA_OPTS); return post(p); }
    if (!j.ok) throw new Error(j.error || 'server error');
  }
  let sending = false;
  async function send() {
    if (sending || !S.r1 || P.has('nosend')) return;
    sending = true; sendState = 'sending'; renderBar();
    try {
      for (;;) {
        if (!S.sent1) { await post(payload1()); S.sent1 = true; save(); continue; }
        if (S.r2 && !S.sent2) { await post(payload2()); S.sent2 = true; save(); continue; }
        break;
      }
      sendState = 'ok';
    } catch (e) { sendState = 'err'; sendErr = e && e.message ? e.message : String(e); }
    sending = false; renderBar();
  }

  /* ============ EXPLANATION (after try 2) */
  function keyTxt(n) { const k = String(secPart(INFO[n].part).keys[INFO[n].base]); return k.replace(/\s*\/\s*/g, ' / '); }
  function fillKeys() {
    const R = S.r2 || S.r1;
    $$('#qs .ky').forEach(k => {
      const n = +k.dataset.k, i = INFO[n]; if (!i) return;
      const mine = i.kind === 'two' ? ansOf(R.ans, n) : R.ans[n] || '';
      const ok = i.kind === 'two' ? R.ok[n] && R.ok[n + 1] : R.ok[n];
      k.innerHTML = (!ok && mine ? `<s>${MT.esc(mine)}</s> ` : '') + '✔ ' + MT.esc(keyTxt(n));
      if (i.kind === 'radio' || i.kind === 'two') {
        const K = String(secPart(i.part).keys[i.base]).split(/[,/ ]+/);
        $$('.op', k.closest('.ql')).forEach(o => { o.classList.toggle('key', K.includes(o.dataset.o)); o.classList.toggle('bad', !K.includes(o.dataset.o) && $('input', o).checked); });
        $$('.tfb', k.closest('.ql')).forEach(o => { const v = $('input', o).value; o.classList.toggle('key', v === String(secPart(i.part).keys[n])); o.classList.toggle('bad', v !== String(secPart(i.part).keys[n]) && $('input', o).checked); });
      }
    });
  }
  function onExplainClick(e) {
    if (e.target.closest('.lplay')) { const i = +e.target.closest('.lplay').dataset.i; playFrom(i); return; }
    const qp = e.target.closest('.qplay');
    if (qp && qp.dataset.go) { showPane(qp.dataset.go); const ev = $(`#${qp.dataset.go} .part:not([hidden]) .mk.ev.on`) || $(`#${qp.dataset.go} .part:not([hidden]) .mk.on`); if (ev) setTimeout(() => ev.scrollIntoView({ block: 'center' }), 50); return; }
    if (qp) { playSeg(+qp.dataset.q); return; }
    const q = e.target.closest('#qs [data-q]'); if (!q) return;
    const n = +q.dataset.q; if (INFO[n]) explain(n);
  }
  function explain(n) {
    const i = INFO[n]; if (!i) return; const b = i.base, sp = secPart(i.part);
    selQ = b; curQ = n; renderNavCur();
    $$('#main .mk.on').forEach(x => x.classList.remove('on'));
    $$('#qs .selq').forEach(x => x.classList.remove('selq'));
    $$('#main .why').forEach(x => x.remove());
    $$(`#main .mk[data-q="${b}"]`).forEach(x => x.classList.add('on'));
    const el = qEl(n); if (el) el.classList.add('selq');
    const why = sp.why && sp.why[b], mob = window.matchMedia('(max-width:820px)').matches;
    if (el && (why || SK === 'L' || mob)) {
      const d = document.createElement('div'); d.className = 'why' + (el.classList.contains('gw') || el.tagName === 'SPAN' ? ' inl' : '');
      d.innerHTML = (SK === 'L' && sp.segs && sp.segs[b] ? `<button class="qplay" type="button" data-q="${b}">▶ Listen again</button> ` : '') +
        (mob ? `<button class="qplay" type="button" data-go="${SK === 'L' ? 'tr' : 'ps'}">${SK === 'L' ? '📜 Transcript' : '📖 Show in passage'}</button> ` : '') + (why ? MT.esc(why) : '');
      const cell = el.closest('td,th'), host = el.classList.contains('gw') ? (el.closest('.ql') || el) : el;
      if (cell) cell.appendChild(d); else host.after(d);
    }
    // transcript lines + scroll the evidence into view
    if (SK === 'L') { const sg = sp.segs && sp.segs[b]; $$('#tr .part:not([hidden]) .ln').forEach(l => { const k = +l.dataset.i; l.classList.toggle('seg', !!sg && k >= sg[0] && k <= sg[1]); }); }
    const pane = SK === 'L' ? '#tr' : '#ps';
    const ev = $(`${pane} .part:not([hidden]) .mk.ev.on`) || $(`${pane} .part:not([hidden]) .mk.on`);
    if (ev) ev.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ============ AUDIO (Listening) */
  let au = null, stopAt = null;
  const freeAudio = () => SK === 'L' && (MODE !== 'full' || S.phase !== 'work');
  function setupAudio() {
    if (SK !== 'L') return;
    au = new Audio(); au.preload = 'auto';
    $('#player').hidden = false;
    const vol = parseFloat(localStorage.getItem('ielts-mt-vol-dev')); if (vol >= 0) { au.volume = vol; $('#vol').value = vol; }
    $('#vol').oninput = e => { au.volume = +e.target.value; localStorage.setItem('ielts-mt-vol-dev', au.volume); };
    $('#pp').onclick = () => { if (MODE === 'full' && S.phase === 'work' && !S.started) { startListening(); return; } au.paused ? au.play().catch(() => {}) : au.pause(); };
    $('#bk').onclick = () => { au.currentTime = Math.max(0, au.currentTime - 5); };
    $('#pr').oninput = e => { if (!freeAudio() || !au.duration) return; au.currentTime = (+e.target.value / 1000) * au.duration; stopAt = null; };
    au.addEventListener('play', renderPlayer); au.addEventListener('pause', renderPlayer);
    au.addEventListener('timeupdate', onTime);
    au.addEventListener('ended', onEnded);
    au.addEventListener('loadedmetadata', renderPlayer);
    if (MODE === 'full' && S.phase === 'work') { if (S.started) loadPart(S.au.i, S.au.t, false); }
    else loadPart(cur, 0, false);
  }
  let auPart = -1;
  function loadPart(i, t, play) {
    if (!au) return; auPart = i; stopAt = null;
    au.src = PARTS[i].audio + '?v=' + MT.V;
    const go = () => { try { au.currentTime = t || 0; } catch (_) {} if (play) au.play().catch(() => {}); };
    if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true });
    renderPlayer();
  }
  function startOverlay() {
    const qs = $('#qs'); if (!qs || $('.startov', qs)) return;
    qs.insertAdjacentHTML('afterbegin', `<div class="startov"><div class="card"><b>🎧 ${MT.esc(D.title)} · Listening</b><p>The recording plays Parts 1–4 in order, once.<br>You can pause it. Write your answers while you listen.</p><button class="btn" type="button" id="startL">▶ Start listening</button></div></div>`);
    $('#startL').onclick = startListening;
  }
  function startListening() {
    S.started = true; if (!S.startedAt) S.startedAt = Date.now(); save();
    const ov = $('.startov'); if (ov) ov.remove();
    showPart(S.au.i || 0, true); renderNav(); loadPart(S.au.i || 0, S.au.t || 0, true);
  }
  let lastSave = 0;
  function onTime() {
    if (stopAt != null && au.currentTime >= stopAt) { au.pause(); stopAt = null; }
    if (MODE === 'full' && S.phase === 'work') { S.au = { i: auPart, t: au.currentTime }; if (Date.now() - lastSave > 3000) { lastSave = Date.now(); save(); } }
    if (marked() && auPart === cur) { const T = secPart(cur).T, t = au.currentTime; let k = -1; T.forEach((x, j) => { if (x != null && x <= t + 0.05) k = j; });
      $$('#tr .part:not([hidden]) .ln').forEach(l => l.classList.toggle('now', +l.dataset.i === k && !au.paused)); }
    updProgress();
  }
  function onEnded() {
    if (MODE === 'full' && S.phase === 'work' && auPart < PARTS.length - 1) {
      const nx = auPart + 1; S.au = { i: nx, t: 0 }; save();
      showPart(nx, true); renderNav(); loadPart(nx, 0, true); toast(`Part ${PARTS[nx].n}`, 1800);
    } else if (MODE === 'full' && S.phase === 'work') { S.au = { i: auPart, t: au.duration || 0 }; save(); toast('🎧 The recording has finished. Check your answers, then Submit.', 6000); }
    renderPlayer();
  }
  function updProgress() {
    if (!au) return; const d = au.duration || 0, t = au.currentTime || 0;
    $('#pr').value = d ? Math.round(t / d * 1000) : 0; $('#tm').textContent = `${MT.fmt(t)} / ${MT.fmt(d)}`;
  }
  function renderPlayer() {
    if (SK !== 'L') return;
    const free = freeAudio(), waiting = MODE === 'full' && S.phase === 'work' && !S.started;
    $('#pp').textContent = waiting ? '▶ Start' : au.paused ? '▶' : '⏸'; $('#pp').classList.toggle('big', waiting);
    $('#pr').disabled = !free; $('#bk').hidden = !free;
    $('#pn').textContent = auPart >= 0 ? `Part ${PARTS[auPart].n}` : '';
    updProgress();
  }
  const tAt = (T, i) => { for (let k = i; k < T.length; k++) if (T[k] != null) return T[k]; return null; };
  function tEnd(sp, e) { const T = sp.T; let nx = null; for (let k = e + 1; k < T.length; k++) if (T[k] != null) { nx = T[k] + 0.25; break; } const le = sp.E && sp.E[e]; return le != null && (nx == null || le < nx) ? le + 0.3 : nx; }
  function playSeg(b) {
    const i = INFO[b].part, sp = secPart(i), sg = sp.segs[b]; if (!sg) return;
    const go = () => { const s = tAt(sp.T, sg[0]); if (s == null) return; au.currentTime = Math.max(0, s - 0.2); stopAt = tEnd(sp, sg[1]); au.play().catch(() => {}); };
    if (auPart !== i) { loadPart(i, 0, false); au.addEventListener('loadedmetadata', go, { once: true }); } else go();
  }
  function playFrom(k) {
    const sp = secPart(cur), s = tAt(sp.T, k); if (s == null) return;
    const go = () => { au.currentTime = Math.max(0, s - 0.15); stopAt = null; au.play().catch(() => {}); };
    if (auPart !== cur) { loadPart(cur, 0, false); au.addEventListener('loadedmetadata', go, { once: true }); } else go();
  }

  /* ============ HIGHLIGHTER (select text → Highlight / Clear) */
  function setupHighlight() {
    if ($('.hlbar')) return;
    const bar = document.createElement('div'); bar.className = 'hlbar'; bar.hidden = true;
    bar.innerHTML = '<button type="button" class="y" data-a="hl">🖍 Highlight</button><button type="button" data-a="clr">✕ Clear</button>';
    document.body.appendChild(bar);
    let range = null, markEl = null;
    const hide = () => { bar.hidden = true; range = null; markEl = null; };
    const place = r => { const b = r.getBoundingClientRect(); bar.hidden = false; const w = bar.offsetWidth;
      bar.style.left = Math.max(6, Math.min(innerWidth - w - 6, b.left + b.width / 2 - w / 2)) + 'px'; bar.style.top = Math.max(6, b.top - bar.offsetHeight - 8) + 'px'; };
    const check = () => {
      const s = getSelection(); if (!s.rangeCount || s.isCollapsed) { if (!markEl) bar.hidden = true; return; }
      const r = s.getRangeAt(0), host = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
      if (!host.closest || !host.closest('#main .pane') || !String(s).trim()) return;
      range = r.cloneRange(); markEl = null; $('[data-a="hl"]', bar).hidden = false; place(r);
    };
    let t = null; document.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(check, 250); });
    document.addEventListener('mousedown', e => { if (!e.target.closest('.hlbar')) { if (!e.target.closest('mark.uhl')) hide(); } }, true);
    document.addEventListener('click', e => { const m = e.target.closest('mark.uhl'); if (m && !String(getSelection()).trim()) { markEl = m; range = null; $('[data-a="hl"]', bar).hidden = true; place(m); } });
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => {
      const a = e.target.dataset.a;
      if (a === 'hl' && range) wrap(range);
      if (a === 'clr') { if (markEl) unwrap(markEl); else if (range) $$('mark.uhl').filter(m => range.intersectsNode(m)).forEach(unwrap); }
      getSelection().removeAllRanges(); hide();
    });
  }
  function wrap(range) {
    const root = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentNode;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => range.intersectsNode(n) && n.nodeValue.trim() && !n.parentNode.closest('select,button,.qn,.ky,mark.uhl') ? 1 : 2 });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    if (root.nodeType === 1 && !nodes.length && range.startContainer.nodeType === 3) nodes.push(range.startContainer);
    nodes.forEach(n => {
      const s = n === range.startContainer ? range.startOffset : 0, e = n === range.endContainer ? range.endOffset : n.nodeValue.length;
      if (s >= e) return; let x = n; if (e < x.nodeValue.length) x.splitText(e); if (s > 0) x = x.splitText(s);
      const m = document.createElement('mark'); m.className = 'uhl'; x.parentNode.insertBefore(m, x); m.appendChild(x);
    });
  }
  function unwrap(m) { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }

  // keyboard: Space = play/pause (Listening, not while typing)
  document.addEventListener('keydown', e => {
    if (e.key === ' ' && au && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $('#pp').click(); }
  });

  boot();
})();
