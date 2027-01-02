// IELTS Mock Tests – test page engine (cô 22/12/2026; v2 = Engnovate-like layout)
// test.html?t=c20t1&s=L|R&m=full|p1..p4
// Flow: work → Submit (try 1: result box with ✅/❌ only, no answers) → 🔁 Fix wrong answers (only wrong ones open) → Submit again
//       → answers + "Explain ▸" (evidence + paraphrase pairs in passage / transcript), "What's the trap? 💡", "▶ Listen".
// Timing: practice + coach mode = relaxed (audio can pause, the clock only warns). "Thi thật" (S.st, cô 1/1/2027) = real exam: see LUẬT THI THẬT.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const P = new URLSearchParams(location.search);
  const ID = (P.get('t') || '').replace(/[^\w-]/g, ''), SK = P.get('s') === 'L' ? 'L' : 'R';
  const MODE = /^p[1-4]$/.test(P.get('m') || '') ? P.get('m') : 'full';
  const KEY = MT.key(ID, SK, MODE), L8 = 'ABCDEFGHIJKLMNOP';
  const LIMIT = SK === 'R' ? (MODE === 'full' ? 3600 : 1200) : 0;
  const mobile = () => window.matchMedia('(max-width:820px)').matches;
  let D, SEC = null, PARTS, QS, INFO = {}, LAB = {}, S, cur = 0, curQ = null, pick = null, TRAPS = new Set();

  const fresh = old => ({ v: 1, sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), startedAt: null, el: 0, el2: 0,
    ans: {}, phase: 'work', r1: null, r2: null, retryAt: null, leaves: 0, leaves2: 0, cur: 0, au: { i: 0, t: 0 }, started: false,
    sent1: false, sent2: false, redo: old ? (old.redo || 0) + 1 : 0, toUp: false });
  const save = () => { if (!window.T_VIEW) MT.set(KEY, S); };
  const sec = () => SEC || (SEC = MT.deobf(D.x, ID + SK));
  const secPart = i => sec().parts[PARTS[i].idx];
  const hms = s => { s = Math.max(0, Math.round(s || 0)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':'); };

  function toast(msg, ms) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 3500); }
  function modal(msg, yes, no) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><div class="mmsg">${msg}</div><div class="mbtns">${yes ? `<button class="btn ghost" type="button" data-v="1">${yes}</button>` : ''}<button class="btn" type="button" data-v="0">${no}</button></div></div>`;
    document.body.appendChild(m);
    const y = $('[data-v="1"]', m); if (y) { y.disabled = true; setTimeout(() => { y.disabled = false; }, 900); } // a double tap cannot submit
    $('[data-v="0"]', m).focus();
    return new Promise(res => { m.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { m.remove(); res(b.dataset.v === '1'); } }; });
  }
  function panel(html, wide) { // box with × (results, review grid)
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><button class="mx" type="button" aria-label="Close">×</button>${html}</div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.mx') || e.target.closest('[data-close]')) m.remove(); });
    return m;
  }

  /* ============ BOOT */
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    if (MOCKL.is(ID)) { // 🔒 đề để dành thi thử trên lớp
      await MOCKL.load();
      if (!MOCKL.open(ID)) { const d = MOCKL.dm(ID); document.body.innerHTML = `<p style="padding:3rem 1.2rem;text-align:center;font-size:1.15rem">You will do this test in class${d ? ' on ' + d : ''}.<br><br><a href="./">‹ Back</a></p>`; return; }
    }
    try { D = await fetch(`data/${ID}-${SK}.json?v=${MT.V}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    catch (e) { document.body.innerHTML = '<p style="padding:2rem;text-align:center">This test is not available yet. <a href="./">‹ Back</a></p>'; return; }
    PARTS = D.parts.map((p, idx) => Object.assign({ idx }, p)).filter(p => MODE === 'full' || 'p' + p.n === MODE);
    if (!PARTS.length) { location.href = './'; return; }
    QS = PARTS.flatMap(p => p.qs);
    PARTS.forEach((p, i) => p.blocks.forEach(b => {
      const kind = { notes: 'gap', mcq: 'radio', tf: 'radio', match: 'dd', two: 'two' }[b.type];
      const qs = b.type === 'notes' ? [...b.html.matchAll(/@(\d+)/g)].map(m => +m[1]) : b.type === 'mcq' ? b.items.map(x => x.n)
        : b.type === 'two' ? b.items.flatMap(x => [x.n, x.n + 1]) : b.items.map(x => x[0]);
      qs.forEach(n => { INFO[n] = { part: i, kind, base: p.twin[n] || n, type: p.types[n] }; });
      if (b.type === 'match') { const lab = {}; cardsOf(b).forEach(([v, t]) => { lab[v] = t; }); qs.forEach(n => { LAB[n] = lab; }); }
    }));
    // teacher redo link (?lamlai=yumi-lamlai): wipe this test on this device once
    const used = MT.get('ielts-mt-lamlai-used') || [], old = MT.get(KEY);
    if (P.get('lamlai') && /^yumi-lamlai\d*$/.test(P.get('lamlai')) && !used.includes(KEY + P.get('lamlai'))) {
      used.push(KEY + P.get('lamlai')); MT.set('ielts-mt-lamlai-used', used); S = fresh(old); save();
      history.replaceState(null, '', location.pathname + `?t=${ID}&s=${SK}&m=${MODE}`);
    } else S = old && old.v === 1 ? old : fresh();
    cur = Math.min(S.cur || 0, PARTS.length - 1);
    const book = D.title.match(/Cam (\d+) · Test (\d+)/);
    const full = book ? `Cambridge IELTS ${book[1]} Academic ${MT.skillName(SK)} Test ${book[2]}` : `${D.title} ${MT.skillName(SK)}`;
    document.title = full + ' – IELTS Mock Tests';
    $('#tTitle').textContent = full + (MODE === 'full' ? '' : ` · ${MT.modeName(SK, MODE)}`);
    const fs = parseFloat(localStorage.getItem('ielts-mt-fs-dev')); if (fs) document.documentElement.style.setProperty('--fs', fs + 'px');
    setupChrome(); setupAudio(); buildAll(); setupHighlight(); setInterval(tick, 1000); showTime();
    if (MT.tester()) MT.testerKit(() => YumiTester.button(() => { const c = JSON.parse(JSON.stringify(S)); if (c.phase !== 'done') { c.r1 = Object.assign(grade(c.ans), { el: c.el, leaves: 0, startedAt: c.startedAt, fl: [] }); c.r2 = null; c.phase = 'done'; c.sent1 = true; } S = c; if (au) au.pause(); rebuild(); }, () => S.phase !== 'done', 150));
    await pickMode(); watchHello();
    if ((S.r1 && !S.sent1) || (S.r2 && !S.sent2)) send();
  }

  /* ============ RENDER */
  const qn = (n, lab) => `<span class="qn" data-qn="${n}">${lab || n}</span>`;
  const gap = n => `<span class="gw" data-q="${n}">${qn(n)}<input class="gin" data-q="${n}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Question ${n}"></span>`;
  function cardsOf(b) {
    const letters = Array.isArray(b.letters) ? b.letters : (b.letters || L8.slice(0, (b.box || []).length)).split(''); // array = headings i, ii, iii…
    return letters.map((l, i) => [l, b.box ? `<b>${l}.</b> ${b.box[i]}` : `<b>${l}</b>`]);
  }
  const strip = h => String(h).replace(/<[^>]+>/g, '');
  function opt(n, letter, value, text, type) {
    return `<label class="op" data-o="${value}"><span class="lt">${letter}</span><input type="${type}" name="q${n}" value="${value}" data-q="${n}"><span>${text}</span></label>`;
  }
  // Reading: summary có khung A–H → đoạn văn liền, ô nhỏ ngay trong câu, chỉ hiện chữ cái (cô 30/12)
  const flowing = b => SK === 'R' && b.type === 'match' && /summary/i.test(b.instr || '') && b.items.every(x => /_{3,}/.test(x[1]));
  function blockHtml(b, pi, bi) {
    const p = PARTS[pi]; let h = '';
    if (b.head) h += `<h2 class="qh">${b.head}${MODE === 'full' && !marked() ? ` <a class="psec" href="test.html?t=${ID}&s=${SK}&m=p${p.n}" target="_blank" rel="noopener">◎ Practice this section only</a>` : ''}</h2>`;
    if (b.instr) h += `<div class="ins">${b.instr}</div>`;
    if (b.title) h += `<div class="btitle">${b.title}</div>`;
    if (b.type === 'notes') h += b.html.replace(/@(\d+)/g, (_, n) => gap(+n));
    if (b.type === 'mcq') h += b.items.map(x => `<div class="qitem ql" data-q="${x.n}"><div class="st">${qn(x.n)} ${x.stem}</div>${x.o.map((o, i) => opt(x.n, L8[i], L8[i], o, 'radio')).join('')}</div>`).join('');
    if (b.type === 'two') h += b.items.map(x => `<div class="qitem ql" data-q="${x.n}"><div class="st">${qn(x.n)}${qn(x.n + 1)} ${x.stem}</div>${x.o.map((o, i) => opt(x.n, L8[i], L8[i], o, 'checkbox')).join('')}</div>`).join('');
    if (b.type === 'tf') {
      const opts = b.kind === 'YNNG' ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN'];
      const cv = /views/i.test(b.instr || '') ? 'views' : 'claims', ex = b.kind === 'YNNG' ? [`if the statement agrees with the ${cv} of the writer`, `if the statement contradicts the ${cv} of the writer`, 'if it is impossible to say what the writer thinks about this']
        : ['if the statement agrees with the information', 'if the statement contradicts the information', 'if there is no information on this'];
      h += `<div class="tfk">${opts.map((o, i) => `<b>${o}</b><span>${ex[i]}</span>`).join('')}</div>`;
      h += b.items.map(([n, t]) => `<div class="qitem ql" data-q="${n}"><div class="st">${qn(n)} ${t}</div>${opts.map((o, i) => opt(n, L8[i], o, o, 'radio')).join('')}</div>`).join('');
    }
    if (b.type === 'match') {
      const id = pi + '-' + bi;
      if (b.stem) h += `<p class="st">${b.stem}</p>`;
      if (b.img) h += `<img class="mapimg" src="${b.img}" alt="">`;
      if (flowing(b)) h += `<div class="flow"><p>${b.items.map(([n, t]) => `<span class="qsp" data-q="${n}">${t.replace(/_{3,}/, `<span class="gw dz mini" data-q="${n}" data-b="${id}">${qn(n)}<span class="dzv"></span></span>`)}</span>`).join(' ')}</p></div>`;
      else h += b.items.map(([n, t]) => `<div class="qm ql" data-q="${n}"><span class="mt">${t}</span><span class="dz" data-q="${n}" data-b="${id}">${qn(n)}<span class="dzv">Drop answer here</span></span></div>`).join('');
      h += `<div class="pool" data-b="${id}"><div class="ph">Drag an option into a blank, or click an option and then a blank.</div>${b.boxHead ? `<div class="bxh">${b.boxHead}</div>` : ''}<div class="cards">${cardsOf(b).map(([v, t]) => `<span class="card" data-v="${v}" data-b="${id}">${t}</span>`).join('')}</div></div>`;
    }
    return `<div class="blk">${h}</div>`;
  }
  const marked = () => S.phase === 'done';
  function partQsHtml(i) { const blocks = marked() ? secPart(i).blocks : PARTS[i].blocks; return blocks.map((b, bi) => blockHtml(b, i, bi)).join(''); }
  function passageHtml(i) {
    const p = PARTS[i], paras = marked() ? secPart(i).paras : p.paras, lettered = p.paras.some(x => x[0]);
    return `<h2 class="pt">${MT.esc(p.title)}</h2>${p.sub ? `<p class="psub">${MT.esc(p.sub)}</p>` : ''}` +
      paras.map(([l, h]) => `<div class="para">${lettered ? `<b class="pl">${l}</b>` : ''}<p>${h}</p></div>`).join('') + (p.foot ? `<p class="foot">${MT.esc(p.foot)}</p>` : '');
  }
  function transcriptHtml(i) {
    return secPart(i).lines.map((l, k) => l ? `<div class="ln" data-i="${k}"><button class="lplay" type="button" data-i="${k}" aria-label="Play from here">▶</button>${l[0] ? `<span class="sp">${l[0]}:</span>` : ''}<span>${l[1]}</span></div>` : '<div class="sep"></div>').join('');
  }

  function buildAll() {
    COACH.bar(coaching(), S.w && S.w.off);
    const main = $('#main'), two = SK === 'R' || marked();
    document.body.classList.toggle('done', S.phase === 'done'); document.body.classList.toggle('retry', S.phase === 'retry');
    main.className = 'main' + (two ? ' two' : '');
    const parts = f => PARTS.map((p, i) => `<div class="part" data-p="${i}">${f(i)}</div>`).join('');
    const qs = `<section class="pane qs" id="qs">${parts(partQsHtml)}</section>`, sp = '<div class="split" id="split"><i>↔</i></div>';
    if (SK === 'R') main.innerHTML = `<section class="pane ps" id="ps">${parts(passageHtml)}</section>${sp}${qs}`;
    else if (marked()) main.innerHTML = `<section class="pane tr" id="tr">${parts(transcriptHtml)}</section>${sp}${qs}`;
    else main.innerHTML = qs;
    const tabs = $('#mtabs');
    if (two) {
      const names = SK === 'R' ? [['ps', 'Passage'], ['qs', 'Questions']] : [['qs', 'Questions'], ['tr', 'Transcript']];
      tabs.hidden = false; tabs.innerHTML = names.map(([id, t], k) => `<button type="button" data-pane="${id}" class="${k ? '' : 'on'}">${t}</button>`).join('');
      $('#' + names[0][0]).classList.add('show');
      tabs.onclick = e => { const b = e.target.closest('button'); if (b) showPane(b.dataset.pane); };
    } else { tabs.hidden = true; tabs.innerHTML = ''; }
    setupSplit(); bindInputs(); fillInputs(); showPart(cur, true); renderNav(); renderChrome(); renderPlayer();
    if (marked()) addReview(); else showHl();
  }
  function showPane(id) {
    $$('#mtabs button').forEach(b => b.classList.toggle('on', b.dataset.pane === id));
    $$('#main .pane').forEach(p => p.classList.toggle('show', p.id === id));
  }
  function showPart(i, quiet) {
    const was = cur; cur = Math.max(0, Math.min(PARTS.length - 1, i)); S.cur = cur; if (cur !== was) watchPart(); save();
    $$('#main .part').forEach(d => { d.hidden = +d.dataset.p !== cur; });
    $$('#main .pane').forEach(p => { p.scrollTop = 0; });
    const p = PARTS[cur];
    $('#pbName').textContent = `Part ${p.n}` + (SK === 'L' ? ':' : '');
    $('#pbTxt').textContent = SK === 'L' ? `Listen and answer questions ${p.range.replace('–', '-')}` : '';
    if (SK === 'R') $('#pbTxt').innerHTML = `<br>Read the text and answer questions ${p.range.replace('–', '-')}`;
    $('#prevP').disabled = cur === 0; $('#nextP').disabled = cur === PARTS.length - 1;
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
        if (i.kind === 'two') { const K = String(keys[i.base]).split(/[,/ ]+/).filter(Boolean), a = Array.isArray(A[i.base]) ? A[i.base] : String(A[i.base] || '').split(/[,/ ]+/).filter(Boolean), m = a.filter(x => K.includes(x)).length; ok[n] = n === i.base ? m >= 1 : m >= 2; }
        else if (i.kind === 'gap') ok[n] = MT.gapOk(A[n], keys[n]);
        else ok[n] = !!A[n] && A[n] === keys[n];
      }); });
    const score = QS.filter(n => ok[n]).length;
    return { at: Date.now(), ans: JSON.parse(JSON.stringify(A)), ok, score, total: QS.length, band: MODE === 'full' ? MT.band(SK, score) : null };
  }
  const result = () => S.phase === 'done' ? (S.r2 || S.r1) : (S.phase === 'r1' || S.phase === 'retry') ? S.r1 : null;
  const editable = n => S.phase === 'work' || (S.phase === 'retry' && !(S.r1.ok[n] && (INFO[n].kind !== 'two' || S.r1.ok[INFO[n].base] && S.r1.ok[INFO[n].base + 1])));
  function fillInputs() {
    $$('#qs input').forEach(el => {
      const n = +el.dataset.q; if (!INFO[n]) return;
      if (el.type === 'radio') el.checked = S.ans[n] === el.value;
      else if (el.type === 'checkbox') el.checked = (S.ans[n] || []).includes(el.value);
      else el.value = S.ans[n] || '';
      el.disabled = !editable(n);
      el.classList.toggle('fix', S.phase === 'retry' && editable(n));
    });
    $$('#qs .dz').forEach(fillDz);
    $$('#qs .ql').forEach(q => { const n = +q.dataset.q; if (INFO[n]) q.classList.toggle('locked', S.phase === 'retry' && !editable(n)); });
    $$('#qs .gw').forEach(g => { const n = +g.dataset.q; g.classList.toggle('locked', S.phase === 'retry' && !editable(n)); });
    markResults(); showFlags();
  }
  function fillDz(dz) {
    const n = +dz.dataset.q, v = S.ans[n] || '';
    if (dz.classList.contains('mini')) $('.dzv', dz).textContent = v;
    else $('.dzv', dz).innerHTML = v ? (LAB[n] && LAB[n][v] ? LAB[n][v] : v) : 'Drop answer here';
    dz.classList.toggle('has', !!v); dz.classList.toggle('off', !editable(n)); dz.classList.toggle('fix', S.phase === 'retry' && editable(n));
  }
  function markResults() {
    const R = result();
    $$('#qs .qn[data-qn]').forEach(el => { el.classList.remove('ok', 'no', 'half'); const n = +el.dataset.qn; if (R && INFO[n]) el.classList.add(R.ok[n] ? 'ok' : 'no'); });
  }
  function bindInputs() {
    const qs = $('#qs');
    qs.addEventListener('click', e => { const q = e.target.closest('.qn.canfl'); if (!q || pick) return; e.stopPropagation(); e.preventDefault(); toggleFlag(+q.dataset.qn); }, true); // đang cầm 1 thẻ thì bấm vào ô số vẫn là thả thẻ
    qs.addEventListener('input', onInput); qs.addEventListener('change', onInput);
    qs.addEventListener('focusin', e => { const n = +((e.target.dataset || {}).q); if (n) { curQ = n; renderNavCur(); } });
    // drag & drop / click-click matching
    qs.addEventListener('click', e => {
      const c = e.target.closest('.card'), dz = e.target.closest('.dz');
      if (c && cardSel(c)) return; // vừa bôi chữ trong thẻ để tô, không phải bấm chọn
      if (c && !marked()) { const same = pick && pick.v === c.dataset.v && pick.b === c.dataset.b; $$('.card.pick').forEach(x => x.classList.remove('pick')); pick = same ? null : { v: c.dataset.v, b: c.dataset.b }; if (pick) c.classList.add('pick'); return; }
      if (dz) { const n = +dz.dataset.q; curQ = n; renderNavCur(); if (!editable(n)) return;
        if (pick && pick.b === dz.dataset.b) { setAns(n, pick.v); watchCommit(n, pick.v); pick = null; $$('.card.pick').forEach(x => x.classList.remove('pick')); }
        else if (S.ans[n]) setAns(n, ''); }
    });
    bindCards(qs);
  }
  /* Thẻ matching (cô 2/1/2027, Nga + Linh báo không tô được): kéo TRONG thẻ = bôi chữ để tô · kéo RA NGOÀI thẻ = mang thẻ đi thả · bấm = chọn thẻ.
     Kéo ra ngoài mà không trúng ô nào = em bôi chữ lố tay → trả lại phần bôi, tới hết thẻ. */
  const cardSel = c => { const s = getSelection(); return !!s.rangeCount && !s.isCollapsed && !!String(s).trim() && c.contains(s.anchorNode) && c.contains(s.focusNode); };
  function bindCards(qs) {
    qs.addEventListener('dragstart', e => { const t = e.target.nodeType === 1 ? e.target : e.target.parentNode; if (t && t.closest('.card')) e.preventDefault(); }); // không kéo chữ đang bôi
    qs.addEventListener('pointerdown', e => {
      const c = e.target.closest('.card'); if (!c || e.button || e.pointerType === 'touch' || marked()) return; // ngón tay: chạm thẻ rồi chạm ô; giữ lâu = bôi chữ
      const box = c.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null, from = null, last = e, roll = 0;
      const at = () => { const t = document.elementFromPoint(last.clientX, last.clientY), dz = t && t.closest('#qs .dz'); return dz && dz.dataset.b === c.dataset.b && editable(+dz.dataset.q) ? dz : null; };
      const light = z => { if (z === over) return; if (over) over.classList.toggle('over', false); over = z; if (z) z.classList.add('over'); };
      const draw = () => { ghost.style.transform = `translate(${last.clientX - x0 + box.left}px,${last.clientY - y0 + box.top}px)`; light(at()); };
      const scroll = () => { const r = qs.getBoundingClientRect(), y = last.clientY, d = y < r.top + 50 ? -9 : y > r.bottom - 50 ? 9 : 0; if (d) { qs.scrollTop += d; draw(); } roll = requestAnimationFrame(scroll); };
      const end = drop => {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', stop); cancelAnimationFrame(roll);
        if (!ghost) return;
        document.body.removeChild(ghost); document.body.classList.toggle('cdrag', false); const dz = drop ? at() : null; light(null);
        if (dz) { const n = +dz.dataset.q; setAns(n, c.dataset.v); watchCommit(n, c.dataset.v); pick = null; $$('.card.pick').forEach(x => x.classList.toggle('pick', false)); return; }
        if (drop && from && from[0].isConnected) { const fwd = last.clientY > box.bottom || (last.clientY >= box.top && last.clientX > box.left + box.width / 2); getSelection().setBaseAndExtent(from[0], from[1], c, fwd ? c.childNodes.length : 0); }
      };
      const move = ev => {
        last = ev; if (!ev.buttons) { end(false); return; }
        if (!ghost) {
          if (ev.clientX > box.left - 6 && ev.clientX < box.right + 6 && ev.clientY > box.top - 6 && ev.clientY < box.bottom + 6) return; // còn trong thẻ: đang bôi chữ
          const s = getSelection(); from = s.rangeCount && c.contains(s.anchorNode) ? [s.anchorNode, s.anchorOffset] : null; s.removeAllRanges();
          ghost = c.cloneNode(true); ghost.classList.add('cghost'); ghost.style.width = box.width + 'px'; document.body.appendChild(ghost); document.body.classList.add('cdrag'); roll = requestAnimationFrame(scroll);
        }
        ev.preventDefault(); draw();
      };
      const up = ev => { last = ev; end(true); }, stop = () => end(false);
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', stop);
    });
  }
  let saveT = null;
  function setAns(n, v) {
    if (!editable(n)) return; if (!S.startedAt) S.startedAt = Date.now();
    watchAns(n, v);
    S.ans[n] = v; curQ = n; const dz = $(`#qs .dz[data-q="${n}"]`); if (dz) fillDz(dz);
    clearTimeout(saveT); saveT = setTimeout(save, 300); renderNav(); renderChrome();
  }
  function onInput(e) {
    const el = e.target, n = +el.dataset.q; if (!n || !editable(n) || !el.matches('input')) return;
    if (el.type === 'checkbox') {
      const box = el.closest('.qitem'), on = $$('input:checked', box);
      if (on.length > 2) { el.checked = false; toast('Choose only TWO letters.'); return; }
      setAns(n, on.map(x => x.value)); if (on.length === 2) watchCommit(n, on.map(x => x.value));
    } else { setAns(n, el.value); if (el.type !== 'text' || e.type === 'change') watchCommit(n, el.value); }
  }

  /* ============ CỜ 🚩 (cô 27/12): bấm vào ô số câu để gắn / gỡ, quay lại sau. Lần 2 bắt đầu lại từ không có cờ. */
  const baseQ = n => INFO[n] && INFO[n].kind === 'two' ? INFO[n].base : n;
  const flagged = n => !!(S.fl && S.fl[baseQ(n)]) && (S.phase === 'work' || S.phase === 'retry');
  const flags = () => QS.filter(n => n === baseQ(n) && flagged(n));
  function toggleFlag(n) {
    if (!INFO[n] || !editable(n)) return; n = baseQ(n); S.fl = S.fl || {};
    if (S.fl[n]) delete S.fl[n]; else S.fl[n] = 1;
    curQ = n; save(); showFlags(); renderNav();
  }
  function showFlags() {
    $$('#qs .qn[data-qn]').forEach(el => { const n = +el.dataset.qn, can = !!INFO[n] && editable(n); el.classList.toggle('flag', flagged(n)); el.classList.toggle('canfl', can); if (can) el.title = flagged(n) ? 'Remove the flag' : 'Flag this question 🚩'; else el.removeAttribute('title'); });
  }

  /* ============ NAV (bottom) */
  function qStatus(n) { const R = result(); if (R) return R.ok[n] ? 'ok' : 'no'; return answered(n) ? 'ans' : ''; }
  function renderNav() {
    const nav = $('#nav');
    nav.innerHTML = PARTS.map((p, i) => `<div class="np${i === cur ? ' cur' : ''}" data-p="${i}"><b>Part ${p.n}:</b>` +
      p.qs.map(n => `<button class="qb ${qStatus(n)}${flagged(n) ? ' flag' : ''}" type="button" data-q="${n}">${n}</button>`).join('') + `<i>${p.qs.length} questions${p.qs.some(flagged) ? ' · 🚩 ' + p.qs.filter(n => n === baseQ(n) && flagged(n)).length : ''}</i></div>`).join('');
    renderNavCur();
  }
  function renderNavCur() { $$('#nav .qb').forEach(b => b.classList.toggle('cur', +b.dataset.q === curQ)); }
  function qEl(n) { return $(`#qs .gw[data-q="${n}"]`) || $(`#qs .ql[data-q="${n}"]`) || $(`#qs .ql[data-q="${INFO[n] ? INFO[n].base : n}"]`); }
  function goQ(n) {
    if (!INFO[n]) return;
    if (INFO[n].part !== cur) showPart(INFO[n].part);
    curQ = n; renderNavCur();
    if (mobile() && $('#mtabs button[data-pane="qs"]')) showPane('qs');
    const el = qEl(n); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (marked()) { explain(n, 'x'); return; }
    const inp = $(`input.gin[data-q="${n}"]:not(:disabled)`); if (inp) inp.focus({ preventScroll: true });
  }

  /* ============ CHROME: centre line, floating buttons, menu, focus */
  let sendState = '', sendErr = '';
  function renderChrome() {
    const bl = $('#bandl'), sb = $('#submit'), R = result();
    if (!R) bl.hidden = true;
    else {
      bl.hidden = false; const b = R.band != null ? `Band Score: ${MT.bandTxt(R.band)}` : `Score: ${R.score}/${R.total}`;
      bl.innerHTML = S.phase === 'done' ? b + (S.r2 ? ` <small>(Try 1: ${S.r1.band != null ? MT.bandTxt(S.r1.band) + ' · ' : ''}${S.r1.score}/${S.r1.total})</small>` : '')
        : `Try 1: ${S.r1.score}/${S.r1.total}${S.r1.band != null ? ' · Band ' + MT.bandTxt(S.r1.band) : ''}`;
    }
    sb.disabled = false;
    if (S.phase === 'work') { sb.className = 'green'; sb.textContent = 'Submit ➤'; }
    else if (S.phase === 'r1') { sb.className = 'orange'; sb.textContent = '🔁 Fix wrong answers'; }
    else if (S.phase === 'retry') { sb.className = 'green'; sb.textContent = `Submit again ➤ (${fixedCount()}/${QS.filter(n => !S.r1.ok[n]).length})`; sb.disabled = !fixedCount(); }
    else { sb.className = 'green'; sb.textContent = '↺ Retake Test'; }
    $('#ddRetake').hidden = S.phase !== 'done';
    const ss = $('#sendst');
    ss.className = 'sendst' + (sendState === 'err' ? ' err' : '');
    ss.innerHTML = sendState === 'sending' ? 'Sending to your teacher…' : sendState === 'err' ? `Not sent to your teacher <button type="button" id="resend">Send again</button>` : '';
    const rs = $('#resend'); if (rs) rs.onclick = send;
  }
  function setupChrome() {
    $('#submit').onclick = () => S.phase === 'r1' ? startRetry() : S.phase === 'done' ? retake() : onSubmit();
    $('#reviewBtn').onclick = () => result() && S.phase !== 'retry' ? showResult() : showGrid();
    $('#prevP').onclick = () => showPart(cur - 1); $('#nextP').onclick = () => showPart(cur + 1);
    $('#nav').onclick = e => { const qb = e.target.closest('.qb'), np = e.target.closest('.np'); if (qb) goQ(+qb.dataset.q); else if (np && +np.dataset.p !== cur) showPart(+np.dataset.p); };
    $('#menuBtn').onclick = e => { e.stopPropagation(); $('#dd').hidden = !$('#dd').hidden; };
    document.addEventListener('click', e => { if (!e.target.closest('.menu')) $('#dd').hidden = true; });
    $$('#dd [data-fs]').forEach(b => { b.onclick = () => { const c = parseFloat(getComputedStyle(document.documentElement).fontSize) || 17, n = Math.max(13, Math.min(24, c + +b.dataset.fs));
      document.documentElement.style.setProperty('--fs', n + 'px'); localStorage.setItem('ielts-mt-fs-dev', n); }; });
    $('#ddRetake').onclick = e => { e.preventDefault(); retake(); };
    $('#focusBtn').onclick = () => { const on = !document.body.classList.contains('focus'); document.body.classList.toggle('focus', on);
      try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (_) {} };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('focus'); });
  }
  function showGrid() { // before submitting: which questions are still empty
    const h = `<h3 style="margin:0 0 .3rem">Review your answers</h3><p class="mmsg" style="margin:0 0 .4rem"><small>Dark = answered. 🚩 = look again. Tap a number to go there.</small></p>` +
      PARTS.map(p => `<div class="gpart">Part ${p.n}</div><div class="grid">${p.qs.map(n => `<button class="qb ${answered(n) ? 'ans' : ''}${flagged(n) ? ' flag' : ''}" type="button" data-q="${n}" data-close>${n}</button>`).join('')}</div>`).join('');
    const m = panel(h); m.addEventListener('click', e => { const b = e.target.closest('.qb'); if (b) goQ(+b.dataset.q); });
  }
  function showResult() {
    const R = S.phase === 'done' ? (S.r2 || S.r1) : S.r1, done = S.phase === 'done', both = done && S.r2;
    const keyOf = n => MT.esc(keyTxt(n));
    const rows = QS.map(n => { const r1 = MT.esc(ansOf(S.r1.ans, n)) || '–', r2 = both ? MT.esc(ansOf(S.r2.ans, n)) || '–' : null;
      return `<tr class="${R.ok[n] ? 'ok' : 'no'}"><td>${n}</td><td>${r1}</td>${both ? `<td>${r2}</td>` : ''}${done ? `<td>${keyOf(n)}</td>` : ''}</tr>`; }).join('');
    const h = `<div class="res">${R.band != null ? `<p class="rb">Band Score: ${MT.bandTxt(R.band)}</p>` : ''}<p class="rs">${R.score}/${R.total}</p><p class="rt">🕓 ${hms(S.r1.el + (both ? S.r2.el : 0))}</p>` +
      (both ? `<p class="note">Try 1: ${S.r1.score}/${S.r1.total}${S.r1.band != null ? ' · Band ' + MT.bandTxt(S.r1.band) : ''}</p>` : '') +
      (S.r1.auto && !both ? '<p class="note"><b>⏰ Time is up.</b> Your test was submitted automatically.</p>' : '') +
      (!done ? `<p class="note">The answers are hidden for now. Fix your wrong answers once — then you will see the answers and explanations.</p>` : '') +
      watchStudent() + `<table class="rt"><tr><th>#</th><th>${both ? 'Try 1' : 'Your Answer'}</th>${both ? '<th>Try 2</th>' : ''}${done ? '<th>Correct Answer</th>' : ''}</tr>${rows}</table>` +
      `<div class="mbtns" style="justify-content:center">${S.phase === 'r1' ? '<button class="btn orange" type="button" id="goFix" data-close>🔁 Fix wrong answers</button>' : '<button class="btn" type="button" data-close>See explanations</button>'}</div></div>`;
    const m = panel(h, true); const g = $('#goFix', m); if (g) g.addEventListener('click', startRetry);
  }
  function fixedCount() { return QS.filter(n => !S.r1.ok[n] && ansOf(S.ans, n) !== ansOf(S.r1.ans, n)).length; }

  /* ============ TIMER */
  /* LUẬT THI THẬT (cô 1/1/2027): S.st = 1 khi em chọn "Thi thật" hoặc làm mock trên lớp, chỉ lần 1. Bài làm dở từ trước ngày này không có S.st = luật cũ.
     Giờ tính theo đồng hồ thật từ S.startedAt, đóng trang vẫn chạy. Reading: hết 60 phút tự nộp. Listening: audio không dừng / tua được,
     thoát ra vào lại thì nghe tiếp ở chỗ audio đáng lẽ đang chạy; hết audio (S.auEnd) còn CHECK giây để kiểm tra rồi tự nộp. */
  const CHECK = 120, strict = () => !!S && !!S.st && S.phase === 'work';
  const strictLeft = () => !strict() || !S.startedAt ? null : SK === 'R' ? LIMIT - (Date.now() - S.startedAt) / 1000 : S.auEnd ? CHECK - (Date.now() - S.auEnd) / 1000 : null;
  let tk5 = 0, mute = 0;
  function strictTick() {
    if (!S.startedAt) return;
    const end = SK === 'R' ? S.startedAt + LIMIT * 1000 : S.auEnd ? S.auEnd + CHECK * 1000 : Infinity;
    S.el = Math.max(0, Math.floor((Math.min(Date.now(), end) - S.startedAt) / 1000)); if (!document.hidden) watchTick(); if (++tk5 % 5 === 0) save();
    if (SK === 'L' && S.started && !S.auEnd) { mute = au.paused && !au.ended && !catching && !askBox && !document.hidden && (au.readyState >= 1 || au.error) ? mute + 1 : 0; if (mute >= 3) { mute = 0; catchUp(); } } // audio nằm im mà không ai bấm dừng
    const left = strictLeft(); if (left == null) return;
    if (SK === 'R' && left <= 300 && !S.w5) { S.w5 = 1; if (left > 5) toast('⏰ 5 minutes left. The test will be submitted automatically.', 6000); }
    if (left <= 0) { $$('.modal').forEach(m => m.remove()); S.auto = 1; onSubmit(true); }
  }
  window.addEventListener('beforeunload', e => { if (strict() && S.startedAt) { save(); e.preventDefault(); e.returnValue = ''; } });
  function tick() {
    if (!S || choosing) return;
    if (strict()) { strictTick(); showTime(); return; }
    const vis = !document.hidden;
    if (vis && S.phase === 'work' && (SK === 'R' || S.started || MODE !== 'full' || (au && !au.paused))) { S.el++; if (!S.startedAt) S.startedAt = Date.now(); if (S.el % 5 === 0) save(); watchTick(); }
    if (vis && S.phase === 'retry') { S.el2++; if (S.el2 % 5 === 0) save(); }
    showTime();
  }
  function showTime() {
    const t = $('#timer');
    const s = S.phase === 'retry' ? S.el2 : S.phase === 'work' ? S.el : S.r1.el + (S.r2 ? S.r2.el : 0);
    t.textContent = (S.phase === 'retry' ? '✏️ ' : '🕓 ') + hms(s);
    document.body.classList.toggle('strict', strict()); // ẩn "Practice this section only": mở ra là thấy đáp án phần đang thi
    if (strict()) { const l = strictLeft(); if (SK === 'L' && l != null) t.textContent = `⏳ ${MT.fmt(Math.ceil(l))} to check`; else if (SK === 'R') t.textContent += ' / ' + hms(LIMIT); t.classList.toggle('late', l != null && l <= 300); return; }
    const late = S.phase === 'work' && LIMIT && S.el > LIMIT; t.classList.toggle('late', !!late);
    if (S.phase === 'work' && LIMIT) {
      if (S.el === LIMIT - 300) toast('⏰ 5 minutes left');
      if (late && !S.toUp) { S.toUp = true; save(); timeUp(); }
    }
    if (S.phase === 'retry') { const sb = $('#submit'); if (sb.disabled !== !fixedCount()) renderChrome(); }
  }
  let away = false, awayAt = 0;
  const tracking = () => S && (S.phase === 'work' || S.phase === 'retry');
  function goAway() { if (away || !tracking()) return; away = true; awayAt = Date.now(); if (S.phase === 'retry') S.leaves2++; else S.leaves++; save(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) goAway(); else comeBack(); if (!document.hidden && strict() && au && au.paused) catchUp(); });
  window.addEventListener('blur', goAway); window.addEventListener('focus', comeBack);
  function comeBack() { if (!away || document.hidden) return; away = false; lastAct = Date.now(); if (Date.now() - awayAt >= 5000) nudge('away'); }

  async function timeUp() { // time is over: the test is NOT submitted, the student chooses
    if (await modal(`⏰ Hết giờ (${LIMIT / 60} phút)!<small>Em muốn nộp luôn hay làm tiếp? Đồng hồ vẫn chạy — thời gian làm thêm sẽ ghi trong bài nộp.</small>`, 'Nộp luôn', 'Làm tiếp') && S.phase === 'work') onSubmit(true);
  }
  const timeLine = el => hms(el) + (LIMIT ? ` (giới hạn ${LIMIT / 60} phút${el > LIMIT ? ` → QUÁ GIỜ ${Math.ceil((el - LIMIT) / 60)} phút` : ' – trong giờ'})` : '');

  /* ============ THEO DÕI QUÁ TRÌNH LÀM BÀI (cô 27/12) – chỉ lần 1
     Reading: ghi giây từng câu, đổi đáp án, highlight. Nhắc (cả Listening): tối đa 3 lần mỗi Part, lời khen / nhắc cuối Part không tính.
     S.md = 'coach' (Cô giám sát, có nhắc) | 'real' (Thi thật) – chỉ full test; luyện 1 Part luôn có nhắc. Câu nhắc: js/coach.js.
     S.w: t giây/câu · r giây đọc trước câu đầu của Passage · pt giây/Passage · f đáp án đầu · c đáp án gần nhất · ch số lần đổi · at lúc sửa gần nhất · hl % tô nhiều nhất · nd lời nhắc đã hiện · off em tắt nhắc
     Giây/câu = từ lần trả lời trước tới lúc trả lời câu này (câu chọn / nối: em nghĩ xong mới bấm, nên không tính từ lúc bấm vào câu). */
  const WATCH = SK === 'R', FULL = MODE === 'full';
  const coaching = () => !!S && S.phase === 'work' && !choosing && (!FULL || S.md === 'coach');
  const T_STUCK = 120, T_IDLE = 90, PACE = [900, 1500], CH_MAX = 3, ND_MAX = 3, ND_GAP = 60;
  const W = () => S.w || (S.w = { t: {}, r: {}, pt: {}, f: {}, c: {}, ch: {}, at: {}, hl: {}, nd: [], off: false, last: S.el, from: S.el });
  const watching = () => WATCH && S && S.phase === 'work';
  let lastAct = Date.now(), waited = false, choosing = false, tipAt = -99, paused = 0;
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'scroll'].forEach(k => document.addEventListener(k, () => { lastAct = Date.now(); }, { capture: true, passive: true }));
  function watchAns(n) {
    if (!watching()) return; const w = W();
    if (w.r[cur] == null) w.r[cur] = w.pt[cur] || 0; else w.t[n] = (w.t[n] || 0) + Math.max(0, S.el - w.last);
    w.last = S.el; w.at[n] = S.el; waited = false;
  }
  function watchCommit(n, v) { // đáp án đã chọn xong (gõ chữ: khi rời ô; chọn 2: khi đủ 2)
    if (!watching()) return; const w = W(), x = Array.isArray(v) ? v.slice().sort().join(', ') : MT.norm(v); if (!x) return;
    if (w.f[n] == null) w.f[n] = v;
    else if (w.c[n] !== x) { w.ch[n] = (w.ch[n] || 0) + 1; if (w.ch[n] === CH_MAX) nudge('chg', { q: qLab(n) }); }
    w.c[n] = x;
  }
  function watchPart() { if (watching()) { W().last = S.el; waited = false; } }
  const HL_CUM = p => SK === 'R' || p.n === 3 ? 10 : 5; // quá số cụm này ở ĐỀ BÀI của 1 Passage / Part thì nhắc (cô 28/12: các em hay tô nhiều ở đề, không phải ở bài đọc)
  function watchHl() { // 1 lần tô = 1 cụm
    if (!S || S.phase !== 'work') return;
    const w = W(), h = w.hc || (w.hc = {}), k = new Set($$(`#qs .part[data-p="${cur}"] mark.uhl`).map(m => m.dataset.g)).size, more = k > (h[cur] || 0);
    h[cur] = Math.max(h[cur] || 0, k);
    const box = $(`#ps .part[data-p="${cur}"]`); // bài đọc: chỉ ghi % cho báo cáo, không nhắc
    if (box) w.hl[cur] = Math.max(w.hl[cur] || 0, Math.round($$('mark.uhl', box).reduce((a, m) => a + m.textContent.length, 0) / Math.max(1, box.textContent.length) * 100));
    save(); const kind = SK === 'R' ? 'hl' : 'hlL';
    if (more && k > HL_CUM(PARTS[cur]) && !w.nd.some(x => x[0] === kind && x[2] === cur)) nudge(kind, null, false, cur, true);
  }
  function hlCum() {
    const h = S.w && S.w.hc || {}, L = Object.keys(h).filter(i => h[i]).map(i => `${SK === 'R' ? 'Passage' : 'Part'} ${PARTS[i].n}: ${h[i]} cụm`);
    return L.length ? ['Highlight ở đề bài: ' + L.join(' · ')] : [];
  }
  function watchTick() {
    if (WATCH && watching()) { const w = W(); w.pt[cur] = (w.pt[cur] || 0) + 1; }
    if (!coaching()) return; const w = W();
    if (SK === 'L') { // chỉ nhắc khi em bấm dừng audio quá 45 giây; lúc audio đang chạy thì im
      const stop = au && au.paused && !au.ended && au.currentTime > 1 && (!au.duration || au.currentTime < au.duration - 1);
      paused = stop ? paused + 1 : 0; if (paused === 45) nudge('pause'); return;
    }
    if (S.el >= 300 && S.el < 600 && S.el - tipAt > 30 && !w.nd.some(x => x[0] === 'focus') && FOCUS.when()) nudge('focus', null, true);
    const left = PARTS[cur].qs.filter(n => !answered(n)).length, s = S.el - w.last;
    if (!left) { if (s >= 4) nudge('done', null, true); return; }
    if (FULL && PACE[cur] && w.pt[cur] >= PACE[cur] && !w.nd.some(x => x[0] === 'pace' + (cur + 1))) { nudge('pace' + (cur + 1)); return; }
    if (s >= 4 && s < 60 && !w.nd.some(x => x[0] === 'half') && QS.filter(answered).length * 2 >= QS.length) nudge('half', null, true);
    if (waited || w.r[cur] == null) return; // đang đọc bài lần đầu: không nhắc
    const idle = (Date.now() - lastAct) / 1000;
    if (s >= T_STUCK) waited = nudge('stuck', { q: curQ && INFO[curQ] && INFO[curQ].part === cur && !answered(curQ) ? qLab(curQ) : 'này' });
    else if (s >= T_IDLE && idle >= T_IDLE) waited = nudge('idle');
  }
  const FOCUS = COACH.FOCUS;
  function watchPartEnd(i) { // Listening: vừa hết audio của Part i
    if (!coaching()) return; const k = PARTS[i].qs.filter(n => !answered(n)).length, last = !(FULL && PARTS[i + 1]);
    if (k) nudge('gaps', null, true, i); else if (last) nudge('end', null, true, i); // đủ câu mà còn Part sau: im
  }
  // free = lời khen / nhắc cuối Part: không tính vào giới hạn, mỗi loại 1 lần mỗi Part, không có nút tắt. true = đã hiện
  // must = nhắc tô nhiều: hiện ngay lúc em đang tô, không chờ 60 giây / không vướng giới hạn 3 lần
  function nudge(kind, v, free, part, must) {
    if (!coaching()) return false; const w = W(), p = part == null ? cur : part, mine = w.nd.filter(x => x[2] === p);
    if (w.off || $('.modal')) return false;
    if (free) { if (mine.some(x => x[0] === kind)) return false; }
    else if (!must) { const bad = mine.filter(x => !x[3]); if (bad.length >= ND_MAX || bad.filter(x => x[0] === kind).length >= 2 || S.el - tipAt < ND_GAP) return false; }
    w.nd.push([kind, S.el, p, free ? 1 : 0]); if (kind !== 'focus') tipAt = S.el; save();
    COACH.tip(COACH.line(kind, v), kind, kind === 'focus' ? FOCUS : free ? null : { off: () => { W().off = true; save(); } }); return true;
  }
  async function pickMode() { // full test mới mở: chọn chế độ rồi đồng hồ mới chạy. Bài làm dở từ trước khi có chức năng này = không nhắc
    if (!FULL || S.phase !== 'work' || S.md) return; if (MT.tester()) { S.md = 'real'; return; }
    if (S.el > 5 || S.started) { S.md = 'real'; save(); return; }
    if (MOCKL.is(ID)) { choosing = true; await modal(`<b>Mock Test · ${MT.skillName(SK)}</b><br>${SK === 'L' ? 'The audio plays once. You cannot pause it. After the audio, you have 2 minutes to check.' : '60 minutes. The clock starts when you press Start. You cannot stop it.'}<br>When the time is up, your test is submitted automatically.`, '', 'Start'); choosing = false; S.md = 'real'; goStrict(); return; } // thi thử trên lớp: không nhắc bài
    choosing = true; S.md = await COACH.choose(SK); choosing = false; if (S.md === 'real') goStrict(); else { lastAct = Date.now(); save(); } COACH.bar(coaching());
  }
  function goStrict() { S.st = 1; lastAct = Date.now(); if (SK === 'R') S.startedAt = Date.now(); save(); showTime(); renderPlayer(); } // Listening: giờ chạy khi em bấm ▶
  function watchHello() {
    if (S.phase !== 'work' || S.hi || S.el > 5 || MT.tester()) return; S.hi = 1; save();
    const H = COACH.HI, on = coaching(); // từng dòng một, ở trên cùng
    COACH.tour([[on ? H.coach : H.real, 'hi']].concat(on ? [[COACH.line('focus'), 'focus', FOCUS]] : [], [[H.flag, 'flag']]));
  }
  // --- báo cáo
  const qLab = n => INFO[n] && INFO[n].kind === 'two' ? `${INFO[n].base}–${INFO[n].base + 1}` : String(n);
  const wOk = n => INFO[n].kind === 'two' ? S.r1.ok[INFO[n].base] && S.r1.ok[INFO[n].base + 1] : S.r1.ok[n];
  const wOkVal = (n, v) => { const k = String(secPart(INFO[n].part).keys[INFO[n].base]); return INFO[n].kind === 'two' ? [].concat(v).slice().sort().join() === k.split(/[,/ ]+/).filter(Boolean).sort().join() : INFO[n].kind === 'gap' ? MT.gapOk(v, k) : v === k; };
  const wQs = () => QS.filter(n => INFO[n].kind !== 'two' || n === INFO[n].base);
  const wData = () => WATCH && S.w && S.r1 ? S.w : null;
  function watchItem(n) { const w = wData(); if (!w || (INFO[n].kind === 'two' && n !== INFO[n].base)) return {}; const o = {}; if (w.t[n]) o.t = w.t[n]; if (w.ch[n]) o.ch = w.ch[n]; return o; }
  function wSum() {
    const w = wData(); if (!w) return null; const q = wQs();
    return { w, slow: q.filter(n => w.t[n] >= 60).sort((a, b) => w.t[b] - w.t[a]).slice(0, 4), over: q.filter(n => w.t[n] >= T_STUCK), chg: q.filter(n => w.ch[n]).sort((a, b) => w.ch[b] - w.ch[a]),
      rw: q.filter(n => w.ch[n] && !wOk(n) && wOkVal(n, w.f[n])), wr: q.filter(n => w.ch[n] && wOk(n) && !wOkVal(n, w.f[n])),
      late: q.filter(n => w.at[n] != null && w.at[n] >= S.r1.el - 300), hl: Math.max(0, ...Object.values(w.hl)) };
  }
  function nudgeLines() {
    const w = S.w || { nd: [] }, a = w.nd.filter(x => !x[3]), on = !FULL || S.md === 'coach';
    return ['Chế độ: ' + (FULL ? (COACH.MODES[S.md] || COACH.MODES.real) + (S.st ? ' · không dừng được' + (S.r1 && S.r1.auto ? ', HẾT GIỜ web tự nộp' : ', em tự nộp') : '') : 'Luyện 1 phần (có nhắc)')].concat(on ? ['Lời nhắc: ' + (a.length ? a.map(x => `${COACH.NAMES[x[0]] || x[0]} (phút ${Math.floor(x[1] / 60)})`).join(', ') : 'không có') + (w.off ? ' · em đã tắt nhắc' : '')] : [], S.cf ? [`Bấm Ctrl + F để tìm chữ: ${S.cf} lần (web đã chặn)`] : []);
  }
  function watchTeacher() {
    const x = wSum(); if (!x) return [{ label: '📊 Quá trình làm bài', text: hlCum().concat(nudgeLines()).join('\n') }]; const w = x.w, L = [], mk = n => wOk(n) ? '✓' : '✗';
    L.push(PARTS.map((p, i) => `Passage ${p.n}: ${MT.fmt(w.pt[i] || 0)}${w.r[i] != null ? ` (đọc trước câu đầu ${MT.fmt(w.r[i])})` : ' (chưa trả lời câu nào)'}`).join('\n'));
    if (x.slow.length) L.push('Câu lâu nhất: ' + x.slow.map(n => `${qLab(n)} (${MT.fmt(w.t[n])} ${mk(n)})`).join(', '));
    if (x.over.length) L.push(`Trên 2 phút: ${x.over.length} câu, sai ${x.over.filter(n => !wOk(n)).length}`);
    if (x.chg.length) L.push('Đổi đáp án: ' + x.chg.slice(0, 8).map(n => `${qLab(n)} (${w.ch[n]} lần ${mk(n)})`).join(', ') + ` · đúng → sai ${x.rw.length}, sai → đúng ${x.wr.length}`);
    if ((S.r1.fl || []).length) L.push('Còn gắn cờ khi nộp: ' + S.r1.fl.map(n => `${qLab(n)} ${mk(n)}`).join(', '));
    if (MODE === 'full' && x.late.length) L.push(`5 phút cuối: điền / sửa ${x.late.length} câu, sai ${x.late.filter(n => !wOk(n)).length}`);
    L.push(...hlCum(), `Highlight ở bài đọc: nhiều nhất ${x.hl}%`);
    L.push(...nudgeLines());
    if (w.from > 5) L.push(`(Chỉ ghi được từ phút ${Math.floor(w.from / 60)}: em bắt đầu bài trước khi có chức năng này.)`);
    return [{ label: '📊 Quá trình làm bài', text: L.join('\n') }];
  }
  function watchStudent() {
    const x = wSum(); if (!x) return ''; const w = x.w, L = [], mk = n => `<b class="${wOk(n) ? 'g' : 'b'}">${wOk(n) ? '✓' : '✗'}</b>`;
    if (PARTS.length > 1) L.push('Time: ' + PARTS.map((p, i) => `Passage ${p.n} <b>${MT.fmt(w.pt[i] || 0)}</b>`).join(' · '));
    if (x.slow.length) L.push('Slowest: ' + x.slow.map(n => `Q${qLab(n)} ${MT.fmt(w.t[n])} ${mk(n)}`).join(' · '));
    if (x.chg.length) L.push('Changed answers: ' + x.chg.slice(0, 6).map(n => `Q${qLab(n)} ×${w.ch[n]} ${mk(n)}`).join(' · ')); // không nói "đúng → sai" ở đây: lộ đáp án trước lần 2
    if (x.hl) L.push(`Highlighted: ${x.hl}% of the passage`);
    return L.length ? `<div class="how"><b>📊 How you worked</b>${L.map(l => `<div>${l}</div>`).join('')}</div>` : '';
  }

  /* ============ SUBMIT */
  async function onSubmit(sure) {
    if (S.phase === 'work') {
      const empty = QS.filter(n => !answered(n)).length;
      if (!sure && !await modal(`Em chắc chắn muốn nộp bài chưa?${empty ? `<small>Còn ${empty} câu chưa làm.</small>` : ''}${flags().length ? `<small>🚩 Còn ${flags().length} câu gắn cờ: ${flags().map(qLab).join(', ')}.</small>` : ''}<small>Sau khi nộp, em sẽ thấy câu đúng / sai (chưa có đáp án) và được sửa câu sai 1 lần.</small>`, 'Nộp', 'Làm tiếp')) return;
      if (S.phase !== 'work') return; // hết giờ, web đã tự nộp trong lúc hộp này đang mở
      if (au) au.pause();
      S.r1 = Object.assign(grade(S.ans), { el: S.el, leaves: S.leaves, startedAt: S.startedAt, fl: flags(), auto: S.auto || 0 });
      S.phase = S.r1.score === S.r1.total ? 'done' : 'r1';
      addHist(); save(); rebuild(); send(); showResult();
    } else if (S.phase === 'retry') {
      if (!fixedCount() && !MT.tester()) { await modal('Em chưa sửa câu sai nào. Sửa ít nhất 1 câu rồi nộp lần 2 nhé!', null, 'OK'); return; }
      if (!await modal(`Nộp bài lần 2?${flags().length ? `<small>🚩 Còn ${flags().length} câu gắn cờ: ${flags().map(qLab).join(', ')}.</small>` : ''}<small>Sau lần này sẽ hiện đáp án và giải thích.</small>`, 'Nộp', 'Làm tiếp')) return;
      if (au) au.pause();
      S.r2 = Object.assign(grade(S.ans), { el: S.el2, leaves: S.leaves2 });
      S.phase = 'done'; addHist(); save(); rebuild(); send(); showResult();
    }
  }
  function startRetry() {
    if (S.phase !== 'r1') return;
    S.phase = 'retry'; S.fl = {}; S.retryAt = Date.now(); save(); rebuild();
    const first = QS.find(n => !S.r1.ok[n]); if (first) goQ(first);
  }
  async function retake() {
    if (!await modal('Làm lại đề này từ đầu?<small>Kết quả cũ vẫn lưu trong History.</small>', 'Làm lại', 'Không')) return;
    S = fresh(S); save(); location.reload();
  }
  function rebuild() { buildAll(); showTime(); }

  /* ============ HISTORY (synced per account) */
  function addHist() {
    const H = MT.get(MT.HIST) || [], ty = {};
    QS.forEach(n => { const t = INFO[n].type; ty[t] = ty[t] || [0, 0]; ty[t][1]++; if (S.r1.ok[n]) ty[t][0]++; });
    let e = H.find(x => x.sid === S.sid);
    if (!e) { e = { sid: S.sid, id: ID, s: SK, m: MODE, at: S.r1.at, sc1: S.r1.score, tot: S.r1.total, b1: S.r1.band, el: S.r1.el, ty, md: S.md }; H.push(e); }
    if (S.r2) { e.sc2 = S.r2.score; e.b2 = S.r2.band; }
    while (JSON.stringify(H).length > 50000) H.shift();
    MT.set(MT.HIST, H);
  }

  /* ============ SEND TO TEACHER (Code.gs, same "btvn" flow as the homework sites) */
  function qText(n) {
    const el = qEl(n); if (!el) return 'Q' + n;
    if (el.classList.contains('mini')) { // báo cáo: trích quanh ô trống
      const c = el.closest('.qsp').cloneNode(true); $('.mini', c).replaceWith('____');
      const s = c.textContent.replace(/\s+/g, ' ').trim(), i = s.indexOf('____'), a = i > 60 ? s.indexOf(' ', i - 55) + 1 : 0;
      return (a ? '…' : '') + s.slice(a, a + 88);
    }
    const box = el.classList.contains('gw') ? (el.closest('.ql,li,td,p') || el.parentElement) : $('.st, .mt', el) || el;
    return box.textContent.replace(/Drop answer here/g, '').replace(/\s+/g, ' ').trim().slice(0, 90);
  }
  function items(R) {
    return QS.map(n => { const k = secPart(INFO[n].part).keys[INFO[n].base];
      return { sec: 'Part ' + PARTS[INFO[n].part].n, n: 'Q' + n, q: qText(n), ans: ansOf(R.ans, n) || '(trống)', correct: String(k), ok: !!R.ok[n], ...(R === S.r1 ? watchItem(n) : {}) }; });
  }
  function sections(its) {
    return PARTS.map(p => { const id = 'Part ' + p.n, x = its.filter(i => i.sec === id);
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
      leaves: S.r1.leaves, score: S.r1.score, total: S.r1.total, sections: sections(its), items: its.map((x, i) => i || !FULL ? x : Object.assign(x, { md: S.md || 'real' })),
      extras: [{ label: '⏱ Thời gian làm', text: timeLine(S.r1.el) }].concat(S.r1.band != null ? [{ label: 'Band (lần 1)', text: `${MT.skillName(SK)} ${S.r1.score}/40 ≈ band ${MT.bandTxt(S.r1.band)}` }] : [], watchTeacher()),
      mailNow: true }); // mailNow: gửi mail ngay dù đang bật mail tóm tắt 7h (báo cáo quá trình chỉ nằm trong mail này)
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
    sending = true; sendState = 'sending'; renderChrome();
    try {
      for (;;) {
        if (!S.sent1) { await post(payload1()); S.sent1 = true; save(); continue; }
        if (S.r2 && !S.sent2) { await post(payload2()); S.sent2 = true; save(); continue; }
        break;
      }
      sendState = 'ok';
    } catch (e) { sendState = 'err'; sendErr = e && e.message ? e.message : String(e); }
    sending = false; renderChrome();
  }

  /* ============ REVIEW + EXPLANATION (after try 2) */
  function keyTxt(n) { const i = INFO[n], k = String(secPart(i.part).keys[i.base]); return k.replace(/\s*\/\s*/g, ' / '); }
  function addReview() {
    const R = S.r2 || S.r1;
    TRAPS = new Set($$('#main .mk.tr').map(x => +x.dataset.q));
    const btns = n => { const b = INFO[n].base, sp = secPart(INFO[n].part);
      return `<div class="xb" data-xb="${b}"><button type="button" data-x="${b}">Explain more ▸</button>${TRAPS.has(b) ? `<button type="button" class="trapb" data-t="${b}">What's the trap? 💡</button>` : ''}${SK === 'L' && sp.segs && sp.segs[b] ? `<button type="button" class="lb" data-l="${b}">▶ Listen</button>` : ''}</div>`; };
    const ans = (n, mine, ok) => `<span class="ans">${!ok && mine ? `<s>${MT.esc(mine)}</s>` : ''}Answer: ${MT.esc(keyTxt(n))}</span>`;
    const ic = ok => `<span class="mk-ic ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'}</span>`;
    // gaps
    $$('#qs .flow').forEach(f => {
      const ns = $$('.mini', f).map(g => { const n = +g.dataset.q; g.insertAdjacentHTML('beforeend', ic(R.ok[n]) + (R.ok[n] ? '' : `<span class="ans">${MT.esc(keyTxt(n))}</span>`)); return n; });
      f.insertAdjacentHTML('beforeend', `<div class="xbs">${ns.map(n => `<div class="xr"><b>${n}</b>${btns(n)}</div>`).join('')}</div>`); });
    $$('#qs .gw:not(.mini)').forEach(g => { const n = +g.dataset.q; if (!INFO[n]) return; const ok = R.ok[n];
      $('.qn', g).insertAdjacentHTML('afterend', ic(ok)); g.insertAdjacentHTML('beforeend', ans(n, R.ans[n] || '', ok));
      const host = g.closest('td,th') || g.closest('.ql,li,p') || g;
      if (host.matches('td,th')) host.insertAdjacentHTML('beforeend', btns(n)); else host.insertAdjacentHTML('afterend', btns(n)); });
    // choice questions
    $$('#qs .qitem').forEach(q => { const n = +q.dataset.q, i = INFO[n]; if (!i) return;
      const K = String(secPart(i.part).keys[i.base]).split(/[,/]+/).map(s => s.trim()).filter(Boolean);
      $$('.op', q).forEach(o => { const v = o.dataset.o; o.classList.toggle('key', K.includes(v)); o.classList.toggle('bad', !K.includes(v) && $('input', o).checked); });
      const ok = i.kind === 'two' ? R.ok[n] && R.ok[n + 1] : R.ok[n];
      q.insertAdjacentHTML('beforeend', `<div>${ic(ok)}${ans(n, ansOf(R.ans, n), ok)}</div>` + btns(n)); });
    // matching
    $$('#qs .qm').forEach(q => { const n = +q.dataset.q; if (!INFO[n]) return; const ok = R.ok[n];
      $('.dz', q).insertAdjacentHTML('afterend', ic(ok) + ans(n, R.ans[n] || '', ok)); q.insertAdjacentHTML('afterend', btns(n)); });
    $('#main').onclick = onReviewClick;
  }
  function onReviewClick(e) {
    const t = e.target;
    if (t.closest('.lplay')) { playFrom(+t.closest('.lplay').dataset.i); return; }
    const x = t.closest('[data-x],[data-t],[data-l],[data-go]'); if (!x) return;
    if (x.dataset.go) { showPane(x.dataset.go); const ev = $(`#${x.dataset.go} .part:not([hidden]) .mk.on`); if (ev) setTimeout(() => ev.scrollIntoView({ block: 'center' }), 50); return; }
    if (x.dataset.l) { explain(+x.dataset.l, 'x', true); playSeg(+x.dataset.l); return; }
    explain(+(x.dataset.x || x.dataset.t), x.dataset.t ? 't' : 'x');
  }
  function explain(n, mode, quiet) {
    const i = INFO[n]; if (!i) return; const b = i.base, sp = secPart(i.part);
    curQ = n; renderNavCur();
    $$('#main .mk.on').forEach(x => x.classList.remove('on'));
    $$('#qs .selq').forEach(x => x.classList.remove('selq'));
    $$('#main .why').forEach(x => x.remove());
    $$('#qs .xb button.on').forEach(x => x.classList.remove('on'));
    $$(mode === 't' ? `#main .mk.tr[data-q="${b}"]` : `#main .mk[data-q="${b}"]`).forEach(x => x.classList.add('on'));
    const bt = $(`#qs .xb[data-xb="${b}"] [data-${mode}]`); if (bt) bt.classList.add('on');
    const el = qEl(n); if (el) el.classList.add('selq');
    const row = $(`#qs .xb[data-xb="${b}"]`), why = sp.why && sp.why[b];
    const txt = mode === 't' ? (why || 'The crossed-out words in the ' + (SK === 'L' ? 'transcript' : 'passage') + ' look like the answer, but they are not.') : (why || '');
    if (row && (txt || mobile())) {
      const d = document.createElement('div'); d.className = 'why';
      d.innerHTML = (mobile() ? `<div class="xb"><button type="button" class="lb" data-go="${SK === 'L' ? 'tr' : 'ps'}">${SK === 'L' ? '📜 See transcript' : '📖 See in passage'}</button></div>` : '') + MT.esc(txt);
      row.after(d);
    }
    if (SK === 'L') { const sg = sp.segs && sp.segs[b]; $$('#tr .part:not([hidden]) .ln').forEach(l => { const k = +l.dataset.i; l.classList.toggle('seg', !!sg && k >= sg[0] && k <= sg[1]); }); }
    if (quiet && mobile()) return;
    const pane = SK === 'L' ? '#tr' : '#ps';
    const ev = $(`${pane} .part:not([hidden]) .mk.on.${mode === 't' ? 'tr' : 'ev'}`) || $(`${pane} .part:not([hidden]) .mk.on`);
    if (ev) ev.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ============ AUDIO (Listening) */
  let au = null, stopAt = null, auPart = -1, lastSave = 0;
  const freeAudio = () => SK === 'L' && (MT.tester() || MODE !== 'full' || S.phase !== 'work');
  function setupAudio() {
    if (SK !== 'L') return;
    au = new Audio(); au.preload = 'auto'; $('#player').hidden = false;
    const vol = parseFloat(localStorage.getItem('ielts-mt-vol-dev')); if (vol >= 0) { au.volume = vol; $('#vol').value = vol; }
    $('#vol').oninput = e => { au.volume = +e.target.value; localStorage.setItem('ielts-mt-vol-dev', au.volume); };
    $('#pp').onclick = () => { if (strict() && S.started) return; if (MODE === 'full' && S.phase === 'work' && !S.started) { startListening(); return; } if (auPart < 0) loadPart(cur, 0, true); else au.paused ? au.play().catch(() => {}) : au.pause(); };
    $('#bk').onclick = () => { au.currentTime = Math.max(0, au.currentTime - 5); };
    $('#pr').oninput = e => { if (!freeAudio() || !au.duration) return; au.currentTime = (+e.target.value / 1000) * au.duration; stopAt = null; };
    ['play', 'pause', 'loadedmetadata'].forEach(ev => au.addEventListener(ev, renderPlayer));
    au.addEventListener('timeupdate', onTime); au.addEventListener('ended', onEnded);
    au.addEventListener('pause', () => { if (strict() && S.started && !au.ended && !catching) setTimeout(() => { if (strict() && au.paused && !au.ended) catchUp(); }, 300); }); // tai nghe, cuộc gọi… làm dừng: tự chạy lại
    if (navigator.mediaSession) ['pause', 'stop', 'seekto', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack'].forEach(a => { try { navigator.mediaSession.setActionHandler(a, d => { // phím media trên bàn phím / tai nghe
      if (strict()) return; if (a === 'pause' || a === 'stop') au.pause(); else if (freeAudio()) { if (a === 'seekto') au.currentTime = d.seekTime; else if (a === 'seekbackward') au.currentTime = Math.max(0, au.currentTime - 5); else if (a === 'seekforward') au.currentTime += 5; } }); } catch (_) {} });
    if (strict() && S.started) { auPart = S.au.i; if (!S.auEnd) catchUp(); renderPlayer(); }
    else if (MODE === 'full' && S.phase === 'work') { if (S.started) loadPart(S.au.i, S.au.t, false); }
    else loadPart(cur, 0, false);
  }
  function loadPart(i, t, play) {
    if (!au) return; auPart = i; stopAt = null;
    au.src = PARTS[i].audio + '?v=' + MT.V;
    const go = () => { try { au.currentTime = t || 0; } catch (_) {} if (play) au.play().catch(() => {}); };
    if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true });
    renderPlayer();
  }
  let catching = false, askBox = null;
  async function catchUp() { // thi thật: audio đi theo giờ thật. S.au = {i: Part, t: giây, at: lúc ghi}. Ngắt dưới 3 giây thì nghe tiếp ngay chỗ đó
    if (catching || askBox || !strict() || !S.started || S.auEnd) return; catching = true;
    let { i, t, at } = S.au, gap = at ? (Date.now() - at) / 1000 : 0; if (gap < 3) gap = 0;
    const meta = () => au.readyState >= 1 ? Promise.resolve(true) : new Promise(r => { const t0 = setTimeout(() => r(false), 15000); au.addEventListener('loadedmetadata', () => { clearTimeout(t0); r(true); }, { once: true }); });
    let ok = true, first = true;
    for (;;) {
      if (auPart !== i || !au.src || (first && au.error)) { auPart = i; stopAt = null; au.src = PARTS[i].audio + '?v=' + MT.V; } first = false;
      const t1 = Date.now(); ok = await meta(); if (!strict()) { catching = false; return; } if (!ok) break;
      if (gap) gap += (Date.now() - t1) / 1000; const d = au.duration || 0; if (t + gap < d - 0.3) { t += gap; break; }
      gap -= Math.max(0, d - t); if (i >= PARTS.length - 1) { catching = false; S.au = { i, t: d, at: Date.now() }; S.auEnd = Date.now() - Math.max(0, gap) * 1000; save(); renderPlayer(); return; }
      i++; t = 0;
    }
    if (ok) { if (Math.abs(au.currentTime - t) > 0.4) au.currentTime = t; S.au = { i, t, at: Date.now() }; save(); if (i !== cur && !document.hidden) { showPart(i, true); renderNav(); } }
    let on = false; if (ok) try { await au.play(); on = true; } catch (_) {}
    catching = false; if (!on && strict()) askPlay();
  }
  function askPlay() { // trình duyệt đòi em chạm 1 cái mới cho phát tiếng (vừa mở lại trang), hoặc mạng đang hỏng
    if (askBox || document.hidden) return; askBox = document.createElement('div'); askBox.className = 'modal';
    askBox.innerHTML = '<div class="mbox" role="dialog" aria-modal="true"><div class="mmsg">🎧 Audio vẫn đang chạy như thi thật.<small>Bấm để nghe tiếp ngay.</small></div><div class="mbtns"><button class="btn" type="button">▶ Nghe tiếp</button></div></div>';
    $('button', askBox).onclick = () => { const b = askBox; askBox = null; b.remove(); if (au.readyState >= 1) au.play().catch(() => {}); catchUp(); };
    document.body.appendChild(askBox); $('button', askBox).focus();
  }
  function startListening() {
    if (strict()) S.au.at = Date.now();
    S.started = true; if (!S.startedAt) S.startedAt = Date.now(); save();
    showPart(S.au.i || 0, true); renderNav(); loadPart(S.au.i || 0, S.au.t || 0, true);
  }
  function onTime() {
    if (stopAt != null && au.currentTime >= stopAt) { au.pause(); stopAt = null; }
    if (MODE === 'full' && S.phase === 'work' && !catching && !askBox) { S.au = { i: auPart, t: au.currentTime, at: Date.now() }; if (Date.now() - lastSave > 3000) { lastSave = Date.now(); save(); } }
    if (marked() && auPart === cur) { const T = secPart(cur).T, t = au.currentTime; let k = -1; T.forEach((x, j) => { if (x != null && x <= t + 0.05) k = j; });
      $$('#tr .part:not([hidden]) .ln').forEach(l => l.classList.toggle('now', +l.dataset.i === k && !au.paused)); }
    updProgress();
  }
  function onEnded() {
    if (MODE === 'full' && S.phase === 'work' && auPart < PARTS.length - 1) {
      const nx = auPart + 1; S.au = { i: nx, t: 0, at: Date.now() }; save(); watchPartEnd(nx - 1);
      showPart(nx, true); renderNav(); loadPart(nx, 0, true); toast(`Part ${PARTS[nx].n}`, 1800);
    } else if (MODE === 'full' && S.phase === 'work') { S.au = { i: auPart, t: au.duration || 0, at: Date.now() }; if (strict() && !S.auEnd) { S.auEnd = Date.now(); tick(); } save(); if (strict()) toast('🎧 The recording has finished. You have 2 minutes to check your answers.', 5000); else if (coaching()) watchPartEnd(auPart); else toast('🎧 The recording has finished. Check your answers, then Submit.', 6000); }
    else if (S.phase === 'work') watchPartEnd(auPart);
    renderPlayer();
  }
  function updProgress() { if (!au) return; const d = au.duration || 0, t = au.currentTime || 0; $('#pr').value = d ? Math.round(t / d * 1000) : 0; $('#tm').textContent = `${MT.fmt(t)} / ${MT.fmt(d)}`; }
  function renderPlayer() {
    if (SK !== 'L') return;
    const free = freeAudio(), waiting = MODE === 'full' && S.phase === 'work' && !S.started;
    $('#pp').textContent = !au.paused ? '⏸' : '▶';
    const lock = strict() && !!S.started; $('#pp').disabled = lock; $('#pp').title = lock ? 'You cannot pause in a real exam' : ''; if (lock) $('#pp').textContent = '🎧';
    $('#pr').disabled = !free; $('#bk').hidden = !free;
    const h = $('#hint');
    if (waiting) { h.hidden = false; h.textContent = `Press ▶ to start the Part ${PARTS[S.au.i || 0].n} audio`; }
    else if (MODE === 'full' && S.phase === 'work' && auPart >= 0 && auPart !== cur) { h.hidden = false; h.textContent = `🎧 Now playing: Part ${PARTS[auPart].n}`; }
    else if (free && au.paused && (au.currentTime || 0) < 0.5) { h.hidden = false; h.textContent = `Press ▶ to start the Part ${PARTS[cur].n} audio`; }
    else h.hidden = true;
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
    document.addEventListener('mousedown', e => { if (!e.target.closest('.hlbar') && !e.target.closest('mark.uhl')) hide(); }, true);
    document.addEventListener('click', e => { const m = e.target.closest('mark.uhl'); if (m && !String(getSelection()).trim()) { markEl = m; range = null; $('[data-a="hl"]', bar).hidden = true; place(m); } });
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => {
      const a = e.target.dataset.a;
      if (a === 'hl' && range) { wrap(range); watchHl(); }
      if (a === 'clr') { if (markEl) unwrap(markEl); else if (range) $$('mark.uhl').filter(m => range.intersectsNode(m)).forEach(unwrap); }
      keepHl();
      getSelection().removeAllRanges(); hide();
    });
  }
  let hlN = 0;
  /* Giữ phần em tô (cô 30/12: sửa lần 2 không được mất): S.hi = {ps0: [[từ, đến, cụm]…]}, đếm theo chữ của đề, bỏ qua ô trả lời.
     Tải lại trang cũng còn; lúc xem đáp án thì thôi (đã có màu giải thích). */
  const HL_SKIP = 'button,.qn,.ans,.card,.dz,.xb,.why,.psec';
  const hlHosts = () => ['ps', 'qs'].flatMap(id => $$(`#${id} .part`).map(d => [id + d.dataset.p, d])).concat($$('#qs .card').map(c => [`c${c.dataset.b}_${c.dataset.v}`, c])); // thẻ matching lưu riêng: phần em đã tô trước đó không bị lệch
  function hlText(d) {
    const card = d.classList.contains('card'), tw = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, { acceptNode: n => !card && n.parentNode.closest(HL_SKIP) ? 2 : 1 }), L = []; let at = 0;
    while (tw.nextNode()) { const n = tw.currentNode; L.push([n, at]); at += n.nodeValue.length; }
    return L;
  }
  function keepHl() {
    if (!S || marked()) return; const H = {};
    hlHosts().forEach(([k, d]) => { const r = [];
      hlText(d).forEach(([n, at]) => { const m = n.parentNode.closest('mark.uhl'), e = at + n.nodeValue.length; if (!m || e === at) return;
        const g = +m.dataset.g, z = r[r.length - 1]; if (z && z[1] === at && z[2] === g) z[1] = e; else r.push([at, e, g]); });
      if (r.length) H[k] = r; });
    S.hi = H; save();
  }
  function showHl() {
    if (!S || !S.hi || marked()) return;
    hlHosts().forEach(([k, d]) => { const r = S.hi[k]; if (!r || $('mark.uhl', d)) return;
      hlText(d).forEach(([n, at]) => { const end = at + n.nodeValue.length; // từ cuối lên đầu: cắt chữ không làm lệch chỗ còn lại
        r.filter(x => x[0] < end && x[1] > at).sort((a, b) => b[0] - a[0]).forEach(([a, b, g]) => {
          const s = Math.max(a - at, 0), z = Math.min(b, end) - at; let x = n; if (z < x.nodeValue.length) x.splitText(z); if (s > 0) x = x.splitText(s);
          const m = document.createElement('mark'); m.className = 'uhl'; m.dataset.g = g; x.parentNode.insertBefore(m, x); m.appendChild(x); hlN = Math.max(hlN, g); }); }); });
  }
  function wrap(range) {
    const root = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentNode;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => range.intersectsNode(n) && n.nodeValue.trim() && !n.parentNode.closest('button,.qn,.ans,.dz,mark.uhl') ? 1 : 2 });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    if (!nodes.length && range.startContainer.nodeType === 3) nodes.push(range.startContainer);
    const g = String(++hlN); // 1 lần tô = 1 cụm, dù cụm đó nằm trên nhiều thẻ
    nodes.forEach(n => {
      const s = n === range.startContainer ? range.startOffset : 0, e = n === range.endContainer ? range.endOffset : n.nodeValue.length;
      if (s >= e) return; let x = n; if (e < x.nodeValue.length) x.splitText(e); if (s > 0) x = x.splitText(s);
      const m = document.createElement('mark'); m.className = 'uhl'; m.dataset.g = g; x.parentNode.insertBefore(m, x); m.appendChild(x);
    });
  }
  function unwrap(m) { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }

  // Chặn tìm chữ trong trang (Ctrl/⌘ + F, Ctrl/⌘ + G, F3; Firefox: / và ') tới khi xem đáp án – cô 27/12. Menu ⋮ → Find của trình duyệt thì web không chặn được.
  window.addEventListener('keydown', e => {
    if (!S || S.phase === 'done' || MT.tester()) return;
    const k = String(e.key || '').toLowerCase(), typing = /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
    const mod = (e.ctrlKey || e.metaKey) && !e.altKey && (/^[fg]$/.test(k) || /^Key[FG]$/.test(e.code || ''));
    const find = mod || k === 'f3', quick = !typing && !e.ctrlKey && !e.metaKey && !e.altKey && (k === '/' || k === "'");
    if (!find && !quick) return;
    e.preventDefault(); if (!find || e.repeat || choosing) return;
    if (S.phase === 'work') { S.cf = (S.cf || 0) + 1; save(); } // chặn im lặng, chỉ đếm cho báo cáo (cô 28/12)
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === ' ' && au && !$('.modal') && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $('#pp').click(); }
  });
  const LIVE_GET = () => S && !choosing && PARTS ? { el: S.phase === 'retry' ? S.el2 : S.el, ph: S.phase, md: S.md, cur: PARTS[cur] ? PARTS[cur].n : 0, q: curQ, a: S.ans, fl: S.fl, hc: S.w && S.w.hc, nd: S.w && S.w.nd, la: S.w && S.w.last, act: lastAct, aw: away, lv: S.leaves, cf: S.cf,
    au: SK === 'L' && au ? { i: auPart >= 0 && PARTS[auPart] ? PARTS[auPart].n : 0, t: au.currentTime, p: !au.paused } : null, sc: S.phase !== 'work' && S.r1 ? `${(S.r2 || S.r1).score}/${S.r1.total}` : '' } : null;
  boot().then(() => { if (window.LIVE && D) LIVE.start({ id: ID, s: SK, m: MODE, title: D.title, get: LIVE_GET, me: () => MT.YA() && MT.YA().me() }); }); // cô theo dõi trực tiếp (cô 29/12)
})();
