// IELTS Mock Tests – lobby: tests list, history, stats by question type
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  let tab = 'tests';

  function state(id, s, m) { return MT.get(MT.key(id, s, m)); }
  let skill = ({ W: 'W', S: 'S' })[localStorage.getItem('ielts-mt-skill')] || 'L', openRow = '';
  // ── nét vẽ tay (SVG), một nét cho mỗi cuốn; không dùng emoji
  const svg = (box, d, c) => `<svg class="${c}" viewBox="0 0 ${box}" aria-hidden="true">${d.split('|').map(x => `<path pathLength="1" d="${x}"/>`).join('')}</svg>`;
  const IC = {
    L: 'M4 15v-3a8 8 0 0 1 16 0v3|M4 14.5h2.6v5.4H5.4A1.4 1.4 0 0 1 4 18.500zM20 14.500h-2.600v5.400h1.200a1.400 1.400 0 0 0 1.400-1.400z',
    R: 'M12 6.500C9.500 4.700 6.300 4.500 3.500 5v13.500c2.800-.5 6-.3 8.500 1.500 2.500-1.800 5.700-2 8.500-1.500V5c-2.800-.5-6-.3-8.500 1.500z|M12 6.500V20',
    W: 'M4 20l1.200-4.600L16.400 4.200a1.900 1.900 0 0 1 2.700 0l.7.7a1.900 1.900 0 0 1 0 2.700L8.600 18.800z|M14.600 6l3.400 3.400',
    S: 'M9 6.500a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z|M5.500 11.500a6.500 6.500 0 0 0 13 0|M12 18v3.200',
    B: 'M5 4h4v16H5z|M9 6h4v14H9z|M13.600 6.600l3.700-1 3.700 13.500-3.700 1z'
  };
  const ic = k => svg('24 24', IC[k], 'ic');
  const DOO = {
    21: 'M46 5L24 17l7 4 4 9z|M46 5L31 21|M20 24c-4 3-8 4-11 2s-1-6 2-5 1 7-7 8',
    20: 'M12 24v-5a13 13 0 0 1 26 0v5|M12 21c-4 0-5 2-5 4.500s1 4.500 5 4.500zM38 21c4 0 5 2 5 4.500s-1 4.500-5 4.500z|M46 8c2 1 3 3 3 5',
    19: 'M10 15h24v7a9 9 0 0 1-9 9h-6a9 9 0 0 1-9-9z|M34 17c6-1 8 8-1 8|M17 11c-2-3 2-4 0-7M24 11c-2-3 2-4 0-7',
    18: 'M8 28l3-8L34 4l5 6-23 17z|M11 20l5 7|M30 7l5 6|M22 31c5-2 9 1 13-1s7 0 10-1',
    17: 'M6 19a7 7 0 1 0 14 0a7 7 0 1 0-14 0|M29 19a7 7 0 1 0 14 0a7 7 0 1 0-14 0|M20 18c2-3 7-3 9 0M6 17L3 9M43 17l3-8',
    16: 'M8 31C18 27 30 19 42 5|M18 25c-7 0-9-4-9-8 5 0 9 3 9 8zM27 18c-5-2-6-6-5-10 4 1 7 5 5 10zM24 21c3 5 8 5 12 3-2-4-7-6-12-3zM33 13c4 3 8 2 11-1-3-3-8-3-11 1z'
  };
  const DESK = 'M6 104h236|M22 104V90h84v14M22 90l4-1h80|M30 90V76h70v14|M26 76l4-13 74 5-3 8z|M36 97h22M44 83h14|M128 104V78h30v26z|M158 84c12-2 13 14 0 13|M137 71c-4-6 4-8 0-14M148 71c-4-6 4-8 0-14|M186 104l-3-30h32l-3 30z|M192 74l-5-33 6-7 4 6 3 34|M206 74l5-28c1-5 8-4 7 1l-6 27|M60 60c-4-12 2-22 12-24M72 36c-9-1-14-6-13-14 9 0 14 6 13 14zM66 44c8 2 15-1 18-8-8-3-15 0-18 8z';
  function status(id, s, m) {
    const st = state(id, s, m);
    if (st && st.phase === 'done') { const R = st.r2 || st.r1; return { k: 'done', badge: R.band != null ? `✓ Band ${MT.bandTxt(R.band)}` : `✓ ${R.score}/${R.total}`, btn: 'Review' }; }
    if (st && (st.phase === 'r1' || st.phase === 'retry')) return { k: 'fix', badge: `🔁 Fix ${st.r1.total - st.r1.score} wrong`, btn: 'Fix answers' };
    if (st && (st.startedAt || st.started)) return { k: 'work', badge: 'In progress', btn: 'Continue' };
    return { k: 'new', badge: 'New', btn: 'Start test' };
  }
  // ── kệ sách (cô 28/12, kiểu B): mỗi cuốn 1 khung, mỗi Test 1 dòng Listening | Reading, bấm mới hiện Full test + P1–P4
  function cell(t, s) {
    const st = status(t.id, s, 'full'), id = t.id + s;
    // chưa làm Full nhưng đã làm vài Part: báo số Part đã xong
    const n = st.k === 'new' ? t[s].filter(p => status(t.id, s, 'p' + p.n).k === 'done').length : 0;
    const sub = st.k === 'new' ? (n ? `${n}/${t[s].length} parts done` : '') : st.k === 'fix' ? st.badge.replace('🔁 ', '') : st.badge;
    return `<button type="button" class="cell ${st.k}" data-r="${id}" aria-expanded="${openRow === id}"><span>${ic(s)}${s === 'L' ? 'Listening' : 'Reading'}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  }
  function drawer(t, s) {
    const f = status(t.id, s, 'full'), pl = s === 'L' ? 'Part' : 'Passage';
    return `<div class="ex"><a class="fu ${f.k}" href="test.html?t=${t.id}&s=${s}&m=full">${f.k === 'new' ? 'Full test' : f.btn}</a>` + t[s].map(p => {
      const q = status(t.id, s, 'p' + p.n);
      return `<a class="pn ${q.k}" href="test.html?t=${t.id}&s=${s}&m=p${p.n}" title="${pl} ${p.n} · Questions ${p.range}" aria-label="${pl} ${p.n}">${q.k === 'done' ? '✓ ' : ''}P${p.n}</a>`;
    }).join('') + '</div>';
  }
  function bookCard(b, L) {
    const all = L.reduce((a, t) => a + (t.L ? 1 : 0) + (t.R ? 1 : 0), 0), done = L.reduce((a, t) => a + ['L', 'R'].filter(s => t[s] && status(t.id, s, 'full').k === 'done').length, 0);
    return `<section class="bkc b${b}"><h3>Cambridge ${b}${done ? `<small>${done}/${all} done</small>` : ''}${DOO[b] ? svg('52 36', DOO[b], 'doo') : ''}</h3>` + L.map(t =>
      `<div class="br"><b>Test ${t.test}</b>${['L', 'R'].filter(s => t[s]).map(s => cell(t, s)).join('')}</div>` + ['L', 'R'].filter(s => openRow === t.id + s).map(s => drawer(t, s)).join('')).join('') + '</section>';
  }
  function wCard(w) {
    const st = state(w.id, 'W', 'full'), done = st && st.phase === 'done', work = st && st.startedAt && !done;
    const k = done ? 'done' : work ? 'work' : 'new', href = `writing.html?t=${w.id}`;
    return `<article class="tc bW">
      <a class="cov" href="${href}"><span class="bk">Real test · ${MT.esc(w.date)}</span><b>Writing</b><span class="sk">${ic('W')} Task 1 + Task 2</span></a>
      <div class="tb2"><div class="row"><span class="badge ${k}">${done ? '✓ Submitted' : work ? 'In progress' : 'New'}</span></div>
      <div class="pcs"><span class="pcl">60 min · 150 + 250 words · your teacher marks it</span></div>
      <a class="go ${k}" href="${href}">${done ? 'Review' : work ? 'Continue' : 'Start test'} <span>→</span></a>${done ? `<a class="wagain" href="${href}&again=1">🔄 Do it again</a>` : ''}</div></article>`;
  }
  /* 🧠 cụm từ Core (cô 27/12): cô 28/12 mở cho IE701. Mở thêm lớp = thêm mã lớp vào DRILL_CLASSES */
  const DRILL_CLASSES = ['IE701'], isTester = () => { const m = MT.YA() && MT.YA().me(); return !!m && String(m.user).toLowerCase() === 'thedukeofgamers'; };
  const inCls = list => { const m = MT.YA() && MT.YA().me(); return isTester() || (!!m && list.includes(String(m.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))); };
  const dCard = () => { if (!inCls(DRILL_CLASSES)) return ''; const s = MT.get('ielts-drill-c5') || {}, n = Object.values(s.ph || {}).filter(x => x.lv).length;
    return `<article class="tc bW"><a class="cov" href="drill.html?c=5"><span class="bk">Task 2 · Core 5</span><b>Phrase Drill</b><span class="sk">🧠 Education · 24 phrases</span></a>
      <div class="tb2"><div class="row"><span class="badge ${n ? 'work' : 'new'}">${n ? `${n}/24 learned` : 'New'}</span></div><div class="pcs"><span class="pcl">10 min a day · review after 1, 3 and 7 days</span></div>
      <a class="go ${n ? 'work' : 'new'}" href="drill.html?c=5">${n ? 'Continue' : 'Start'} <span>→</span></a></div></article>`; };
  /* 🎤 Speaking (cô 28/12): 15 đề Forecast + Core cho lớp sắp thi. Mở thêm lớp = thêm mã lớp vào SPEAK_CLASSES */
  const SPEAK_CLASSES = ['IE701', 'IE603'];
  const canSpeak = () => inCls(SPEAK_CLASSES);
  function sCard(t) {
    const st = state(t.id, 'S', 'full'), k = !st ? 'new' : st.phase === 'done' ? 'done' : st.startedAt ? 'work' : 'new', href = `speaking.html?t=${t.id}`;
    const pc = [1, 2, 3].map(p => { const q = state(t.id, 'S', 'p' + p), d = q && q.phase === 'review'; return `<a class="pc ${d ? 'done' : 'new'}" href="${href}&m=p${p}">${d ? '✓ ' : ''}Part ${p}</a>`; }).join('');
    return `<article class="tc bS"><a class="cov" href="${href}"><span class="bk">Forecast Q1 2027</span><b>Test ${t.n}</b><span class="sk">${ic('S')} Speaking</span></a>
      <div class="tb2"><div class="row"><span class="badge ${k}">${{ new: 'New', work: 'In progress', done: '✓ Submitted' }[k]}</span></div>
      <div class="pcs"><span class="pcl">Practise:</span>${pc}</div>
      <a class="go ${k}" href="${href}">${{ new: 'Start test', work: 'Continue', done: 'Review' }[k]} <span>→</span></a></div></article>`;
  }
  const SEG = () => `<div class="seg" id="skill">${['L', 'W'].concat(canSpeak() ? ['S'] : []).map(k => `<button type="button" data-k="${k}" class="${skill === k ? 'on' : ''}">${{ L: ic('B') + 'Listening + Reading', W: ic('W') + 'Writing', S: ic('S') + 'Speaking' }[k]}</button>`).join('')}</div>`;
  function testsView() {
    if (skill === 'S' && !canSpeak()) skill = 'L';
    if (skill === 'S') return `<div class="tool">${SEG()}</div><div class="grid">${(window.SPEAKING || []).map(sCard).join('')}</div>
      <p class="note how">Full test = Part 1, 2 and 3 (11–14 minutes). Your recording goes to your teacher. Part 1 / 2 / 3 = practise one part on your own device.</p>`;
    if (skill === 'W') return `<div class="tool">${SEG()}</div><div class="grid">${(window.WRITING || []).map(wCard).join('') + dCard() || '<p class="empty">No writing tests yet.</p>'}</div>
      <p class="note how">Writing = 60 minutes: Task 1 (150+ words) and Task 2 (250+ words). Your teacher marks it and sends you feedback. You can do it again any time.</p>`;
    const cat = window.CATALOG || [];
    if (!cat.length) return '<p class="empty">No tests yet.</p>';
    const books = [...new Set(cat.map(t => t.book))].sort((a, b) => b - a);
    return `<div class="tool">${SEG()}</div><div class="shelf">${books.map(b => bookCard(b, cat.filter(t => t.book === b).sort((x, y) => x.test - y.test))).join('')}</div>
      <p class="note how">Full test = 40 questions with a band score · P1, P2… = practise one part · After you submit, fix your wrong answers once — then you see the answers and explanations.</p>`;
  }
  function hero() {
    const H = MT.get(MT.HIST) || [], cat = window.CATALOG || [];
    const best = s => { const b = H.filter(e => e.s === s && e.m === 'full' && e.b1 != null).map(e => Math.max(e.b1, e.b2 || 0)); return b.length ? MT.bandTxt(Math.max(...b)) : '–'; };
    const done = new Set(H.filter(e => e.m === 'full').map(e => e.id + e.s)).size, total = cat.reduce((a, t) => a + (t.L ? 1 : 0) + (t.R ? 1 : 0), 0);
    const me = MT.YA() && MT.YA().me(), nm = me && me.name;
    let cont = null;
    cat.some(t => ['L', 'R'].some(s => { if (!t[s]) return false; const st = status(t.id, s, 'full'); if (st.k === 'work' || st.k === 'fix') { cont = { t, s, st }; return true; } return false; }));
    $('#hero').innerHTML = `<div class="ht"><h2>Hi${nm ? ', ' + MT.esc(nm) : ''}!</h2>${cont ? '' : '<p>Pick a book and start.</p>'}
      ${cont ? `<a class="cont" href="test.html?t=${cont.t.id}&s=${cont.s}&m=full">▶ ${cont.st.btn}: Cam ${cont.t.book} Test ${cont.t.test} ${cont.s === 'L' ? 'Listening' : 'Reading'}</a>` : ''}${window.PUSH ? PUSH.btn() : ''}</div>
      ${svg('248 108', DESK, 'desk')}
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
    const k = e.target.closest('#skill button'), r = e.target.closest('[data-r]');
    if (k) { skill = k.dataset.k; localStorage.setItem('ielts-mt-skill', skill); render(); }
    if (r) { const id = r.dataset.r; openRow = openRow === id ? '' : id; $('#view').innerHTML = testsView(); $(`[data-r="${id}"]`).focus({ preventScroll: true }); }
  };
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    who(); render(); if (window.PUSH) PUSH.check();
  }
  window.addEventListener('pageshow', () => render()); // back from a test → fresh status
  boot().then(() => setTimeout(() => document.body.classList.add('drawn'), 1800)); // nét vẽ chỉ chạy 1 lần lúc mở trang
})();
