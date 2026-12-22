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
  function testsView() {
    const books = {};
    (window.CATALOG || []).forEach(t => { (books[t.book] = books[t.book] || []).push(t); });
    const ids = Object.keys(books).sort((a, b) => b - a);
    if (!ids.length) return '<p class="empty">No tests yet.</p>';
    return ids.map(b => `<div class="book"><h2>Cambridge IELTS ${b}</h2>` + books[b].map(t => `<div class="tcard"><h3>Test ${t.test}</h3>` +
      ['L', 'R'].map(s => {
        const parts = t[s];
        if (!parts) return `<div class="srow"><span class="sk">${s === 'L' ? '🎧 Listening' : '📖 Reading'}</span><span class="soon">Coming soon</span></div>`;
        return `<div class="srow"><span class="sk">${s === 'L' ? '🎧 Listening' : '📖 Reading'}</span>${chip(t.id, s, 'full', 'Full test', true)}` +
          parts.map(p => chip(t.id, s, 'p' + p.n, (s === 'L' ? 'Part ' : 'Passage ') + p.n)).join('') + '</div>';
      }).join('') + '</div>').join('') + '</div>').join('') +
      '<p class="note">Full test = 40 questions with a band score. Part / Passage = practise one part. After you submit, fix your wrong answers once — then you will see the answers and explanations.</p>';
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
  }
  function who() {
    const YA = MT.YA(), m = YA && YA.me(); if (!m) return;
    $('#who').innerHTML = `<span>${MT.esc(m.name)}${m.cls ? ` <small>${MT.esc(m.cls)}</small>` : ''}</span><button class="btn sm ghost" type="button" id="out">Log out</button>`;
    $('#out').onclick = () => YA.logout();
  }
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; render(); } };
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    who(); render();
  }
  window.addEventListener('pageshow', () => render()); // back from a test → fresh status
  boot();
})();
