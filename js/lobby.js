// IELTS Mock Tests – lobby: tests list, history, stats by question type
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  let tab = 'tests';

  function state(id, s, m) { return MT.get(MT.key(id, s, m)); }
  function chip(id, s, m, label, main) {
    const st = state(id, s, m), href = `test.html?t=${id}&s=${s}&m=${m}`;
    let cls = '', sub = '';
    if (st && st.phase === 'done') { const R = st.r2 || st.r1; cls = 'st-done'; sub = `✓ ${R.score}/${R.total}` + (R.band != null ? ` · ${MT.bandTxt(R.band)}` : ''); }
    else if (st && (st.phase === 'r1' || st.phase === 'retry')) { cls = 'st-r1'; sub = `🔁 Fix ${st.r1.total - st.r1.score} wrong`; }
    else if (st && (st.startedAt || st.started)) { cls = 'st-work'; sub = 'Continue'; }
    return `<a class="chip${main ? ' pri' : ''} ${cls}" href="${href}">${label}${sub ? ` <small>${sub}</small>` : ''}</a>`;
  }
  // ── tests grid (Engnovate-like cards)
  let skill = ({ R: 'R', W: 'W', S: 'S' })[localStorage.getItem('ielts-mt-skill')] || 'L', book = localStorage.getItem('ielts-mt-book') || 'all';
  const META = { L: '4 parts · 40 questions · ~30 min', R: '3 passages · 40 questions · 60 min' };
  function status(id, s, m) {
    const st = state(id, s, m);
    if (st && st.phase === 'done') { const R = st.r2 || st.r1; return { k: 'done', badge: R.band != null ? `✓ Band ${MT.bandTxt(R.band)}` : `✓ ${R.score}/${R.total}`, btn: 'Review' }; }
    if (st && (st.phase === 'r1' || st.phase === 'retry')) return { k: 'fix', badge: `🔁 Fix ${st.r1.total - st.r1.score} wrong`, btn: 'Fix answers' };
    if (st && (st.startedAt || st.started)) return { k: 'work', badge: 'In progress', btn: 'Continue' };
    return { k: 'new', badge: 'New', btn: 'Start test' };
  }
  function card(t, s) {
    const parts = t[s], st = status(t.id, s, 'full');
    const pl = s === 'L' ? 'Part' : 'Passage';
    const pc = parts.map(p => { const q = status(t.id, s, 'p' + p.n); return `<a class="pc ${q.k}" href="test.html?t=${t.id}&s=${s}&m=p${p.n}" title="${pl} ${p.n} · Questions ${p.range}">${q.k === 'done' ? '✓ ' : ''}${pl} ${p.n}</a>`; }).join('');
    return `<article class="tc b${t.book}">
      <a class="cov" href="test.html?t=${t.id}&s=${s}&m=full"><span class="bk">Cambridge IELTS ${t.book}</span><b>Test ${t.test}</b><span class="sk">${s === 'L' ? '🎧 Listening' : '📖 Reading'}</span></a>
      <div class="tb2"><div class="row"><span class="badge ${st.k}">${st.badge}</span></div>
      <div class="pcs"><span class="pcl">Practise:</span>${pc}</div>
      <a class="go ${st.k}" href="test.html?t=${t.id}&s=${s}&m=full">${st.btn} <span>→</span></a></div></article>`;
  }
  function wCard(w) {
    const st = state(w.id, 'W', 'full'), done = st && st.phase === 'done', work = st && st.startedAt && !done;
    const k = done ? 'done' : work ? 'work' : 'new', href = `writing.html?t=${w.id}`;
    return `<article class="tc bW">
      <a class="cov" href="${href}"><span class="bk">Real test · ${MT.esc(w.date)}</span><b>Writing</b><span class="sk">✍️ Task 1 + Task 2</span></a>
      <div class="tb2"><div class="row"><span class="badge ${k}">${done ? '✓ Submitted' : work ? 'In progress' : 'New'}</span></div>
      <div class="pcs"><span class="pcl">60 min · 150 + 250 words · your teacher marks it</span></div>
      <a class="go ${k}" href="${href}">${done ? 'Review' : work ? 'Continue' : 'Start test'} <span>→</span></a>${done ? `<a class="wagain" href="${href}&again=1">🔄 Do it again</a>` : ''}</div></article>`;
  }
  /* 🧠 cụm từ Core (cô 27/12, bản chơi thử): chỉ tester thấy thẻ; mở cho học sinh = đổi DRILL_ALL thành true */
  const DRILL_ALL = false, isTester = () => { const m = MT.YA() && MT.YA().me(); return !!m && String(m.user).toLowerCase() === 'thedukeofgamers'; };
  const dCard = () => { if (!DRILL_ALL && !isTester()) return ''; const s = MT.get('ielts-drill-c5') || {}, n = Object.values(s.ph || {}).filter(x => x.lv).length;
    return `<article class="tc bW"><a class="cov" href="drill.html?c=5"><span class="bk">Task 2 · Core 5${DRILL_ALL ? '' : ' · 🔒 TEST ONLY'}</span><b>Phrase Drill</b><span class="sk">🧠 Education · 24 phrases</span></a>
      <div class="tb2"><div class="row"><span class="badge ${n ? 'work' : 'new'}">${n ? `${n}/24 learned` : 'New'}</span></div><div class="pcs"><span class="pcl">10 min a day · review after 1, 3 and 7 days</span></div>
      <a class="go ${n ? 'work' : 'new'}" href="drill.html?c=5">${n ? 'Continue' : 'Start'} <span>→</span></a></div></article>`; };
  /* 🎤 Speaking (cô 28/12): 15 đề Forecast + Core cho lớp sắp thi. Mở thêm lớp = thêm mã lớp vào SPEAK_CLASSES */
  const SPEAK_CLASSES = ['IE701', 'IE603'];
  const canSpeak = () => { const m = MT.YA() && MT.YA().me(); return isTester() || (!!m && SPEAK_CLASSES.includes(String(m.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))); };
  function sCard(t) {
    const st = state(t.id, 'S', 'full'), k = !st ? 'new' : st.phase === 'done' ? 'done' : st.startedAt ? 'work' : 'new', href = `speaking.html?t=${t.id}`;
    const pc = [1, 2, 3].map(p => { const q = state(t.id, 'S', 'p' + p), d = q && q.phase === 'review'; return `<a class="pc ${d ? 'done' : 'new'}" href="${href}&m=p${p}">${d ? '✓ ' : ''}Part ${p}</a>`; }).join('');
    return `<article class="tc bS"><a class="cov" href="${href}"><span class="bk">Forecast Q1 2027</span><b>Test ${t.n}</b><span class="sk">🎤 Speaking</span></a>
      <div class="tb2"><div class="row"><span class="badge ${k}">${{ new: 'New', work: 'In progress', done: '✓ Submitted' }[k]}</span></div>
      <div class="pcs"><span class="pcl">Practise:</span>${pc}</div>
      <a class="go ${k}" href="${href}">${{ new: 'Start test', work: 'Continue', done: 'Review' }[k]} <span>→</span></a></div></article>`;
  }
  const SEG = () => `<div class="seg" id="skill">${['L', 'R', 'W'].concat(canSpeak() ? ['S'] : []).map(k => `<button type="button" data-k="${k}" class="${skill === k ? 'on' : ''}">${{ L: '🎧 Listening', R: '📖 Reading', W: '✍️ Writing', S: '🎤 Speaking' }[k]}</button>`).join('')}</div>`;
  function testsView() {
    if (skill === 'S' && !canSpeak()) skill = 'L';
    if (skill === 'S') return `<div class="tool">${SEG()}</div><div class="grid">${(window.SPEAKING || []).map(sCard).join('')}</div>
      <p class="note how">Full test = Part 1, 2 and 3 (11–14 minutes). Your recording goes to your teacher. Part 1 / 2 / 3 = practise one part on your own device.</p>`;
    if (skill === 'W') return `<div class="tool">${SEG()}</div><div class="grid">${(window.WRITING || []).map(wCard).join('') + dCard() || '<p class="empty">No writing tests yet.</p>'}</div>
      <p class="note how">Writing = 60 minutes: Task 1 (150+ words) and Task 2 (250+ words). Your teacher marks it and sends you feedback. You can do it again any time.</p>`;
    const cat = window.CATALOG || [];
    if (!cat.length) return '<p class="empty">No tests yet.</p>';
    const books = [...new Set(cat.map(t => t.book))].sort((a, b) => b - a);
    if (book !== 'all' && !books.includes(+book)) book = 'all';
    const list = cat.filter(t => t[skill] && (book === 'all' || t.book === +book)).sort((a, b) => b.book - a.book || a.test - b.test);
    return `<div class="tool">${SEG()}
      <div class="fil" id="books"><button type="button" data-b="all" class="${book === 'all' ? 'on' : ''}">All books</button>${books.map(b => `<button type="button" data-b="${b}" class="${String(book) === String(b) ? 'on' : ''}">Cam ${b}</button>`).join('')}</div></div>
      <div class="grid">${list.map(t => card(t, skill)).join('') || '<p class="empty">No tests here yet.</p>'}</div>
      <p class="note how">Full test = 40 questions with a band score · Part / Passage = practise one part · After you submit, fix your wrong answers once — then you see the answers and explanations.</p>`;
  }
  function hero() {
    const H = MT.get(MT.HIST) || [], cat = window.CATALOG || [];
    const best = s => { const b = H.filter(e => e.s === s && e.m === 'full' && e.b1 != null).map(e => Math.max(e.b1, e.b2 || 0)); return b.length ? MT.bandTxt(Math.max(...b)) : '–'; };
    const done = new Set(H.filter(e => e.m === 'full').map(e => e.id + e.s)).size, total = cat.reduce((a, t) => a + (t.L ? 1 : 0) + (t.R ? 1 : 0), 0);
    let cont = null;
    cat.some(t => ['L', 'R'].some(s => { if (!t[s]) return false; const st = status(t.id, s, 'full'); if (st.k === 'work' || st.k === 'fix') { cont = { t, s, st }; return true; } return false; }));
    $('#hero').innerHTML = `<div class="ht"><h2>Cambridge IELTS practice tests</h2><p>Real exam format · Listening &amp; Reading · fix your mistakes, then see why</p>
      ${cont ? `<a class="cont" href="test.html?t=${cont.t.id}&s=${cont.s}&m=full">▶ ${cont.st.btn}: Cam ${cont.t.book} Test ${cont.t.test} ${cont.s === 'L' ? 'Listening' : 'Reading'}</a>` : ''}</div>
      <div class="hs"><div><b>${done}<small>/${total}</small></b><span>full tests done</span></div><div><b>${best('L')}</b><span>best Listening</span></div><div><b>${best('R')}</b><span>best Reading</span></div></div>`;
  }
  const nameOf = id => { const t = (window.CATALOG || []).find(x => x.id === id); return t ? t.title : id; };
  function histView() {
    const H = (MT.get(MT.HIST) || []).slice().reverse();
    if (!H.length) return '<p class="empty">No tests yet. Your results will appear here.</p>';
    return `<table class="hist"><tr><th>Date</th><th>Test</th><th>Try 1</th><th>Try 2</th></tr>` + H.map(e => {
      const d = new Date(e.at), ds = `${d.getDate()}/${d.getMonth() + 1}`;
      return `<tr><td>${ds}</td><td><b>${MT.esc(nameOf(e.id))}</b> · ${MT.skillName(e.s)}<br><small class="note">${MT.modeName(e.s, e.m)} · ${MT.fmt(e.el)}</small></td>` +
        `<td>${e.sc1}/${e.tot}${e.b1 != null ? ` <span class="band">${MT.bandTxt(e.b1)}</span>` : ''}</td><td>${e.sc2 != null ? e.sc2 + '/' + e.tot : '–'}</td></tr>`;
    }).join('') + '</table>';
  }
  function statsView() {
    const H = MT.get(MT.HIST) || [];
    if (!H.length) return '<p class="empty">Do a test first. Then you will see which question types you need to practise.</p>';
    return ['L', 'R'].map(s => {
      const E = H.filter(e => e.s === s); if (!E.length) return '';
      const ty = {};
      E.forEach(e => Object.keys(e.ty || {}).forEach(t => { ty[t] = ty[t] || [0, 0]; ty[t][0] += e.ty[t][0]; ty[t][1] += e.ty[t][1]; }));
      const rows = Object.keys(ty).map(t => [t, ty[t][0], ty[t][1], ty[t][0] / ty[t][1]]).sort((a, b) => a[3] - b[3]);
      const full = E.filter(e => e.m === 'full' && e.b1 != null);
      return `<div class="stat"><h3>${s === 'L' ? '🎧 Listening' : '📖 Reading'}</h3>` +
        (full.length ? `<p>Full tests: ${full.map(e => `<span class="band">${MT.bandTxt(e.b1)}</span>`).join(' ')}</p>` : '') +
        rows.map(([t, ok, tot, r]) => `<div class="bar"><span>${MT.esc(t)}</span><span class="tr"><i class="${r < 0.5 ? 'lo' : r < 0.75 ? 'mid' : 'hi'}" style="width:${Math.round(r * 100)}%"></i></span><span class="v">${ok}/${tot}</span></div>`).join('') +
        `<p class="note">Try 1 only · ${E.length} test${E.length > 1 ? 's' : ''} · weakest types first.</p></div>`;
    }).join('');
  }
  function render() {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('#view').innerHTML = tab === 'tests' ? testsView() : tab === 'hist' ? histView() : statsView();
    hero();
  }
  function who() {
    const YA = MT.YA(), m = YA && YA.me(); if (!m) return;
    $('#who').innerHTML = `<span>${MT.esc(m.name)}${m.cls ? ` <small>${MT.esc(m.cls)}</small>` : ''}</span><button class="btn sm ghost" type="button" id="out">Log out</button>`;
    $('#out').onclick = () => YA.logout();
  }
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; render(); } };
  $('#view').onclick = e => {
    const k = e.target.closest('#skill button'), b = e.target.closest('#books button');
    if (k) { skill = k.dataset.k; localStorage.setItem('ielts-mt-skill', skill); render(); }
    if (b) { book = b.dataset.b; localStorage.setItem('ielts-mt-book', book); render(); }
  };
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    who(); render();
  }
  window.addEventListener('pageshow', () => render()); // back from a test → fresh status
  boot();
})();
