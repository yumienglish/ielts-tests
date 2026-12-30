// Phrase drill (cô 27/12: nhớ lâu cụm Core Writing). Mỗi cụm 4 bước: chọn → xếp → điền từ khoá → gõ cả cụm; sai thì quay lại; ôn sau 1–3–7 ngày.
(function () {
  'use strict';
  const P = new URLSearchParams(location.search), C = window.DRILLS[P.get('c')] || window.DRILLS[5], PH = C.ph, N = PH.length, PK = N / C.packs.length;
  const app = document.getElementById('app'), $ = s => app.querySelector(s), esc = MT.esc, KEY = `ielts-drill-c${C.n}`, GAP = [0, 1, 3, 7];
  const S = Object.assign({ ph: {}, best: 0, fin: 0 }, MT.get(KEY) || {}), save = () => MT.set(KEY, S);
  const today = () => Math.floor((Date.now() + 7 * 36e5) / 864e5) + (+P.get('day') || 0); // số ngày (giờ VN); ?day=1 = xem thử ngày mai
  const st = i => S.ph[i] || (S.ph[i] = { st: 0, lv: 0, due: 0 });
  const learned = i => !!(S.ph[i] && S.ph[i].lv), due = i => learned(i) && S.ph[i].lv < 4 && S.ph[i].due <= today();
  const ids = [...PH.keys()], pack = k => ids.slice(k * PK, k * PK + PK), shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[-–]/g, ' ').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
  function dist(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
  const almost = (a, b) => { a = norm(a); b = norm(b); return a !== b && a.length > 2 && dist(a, b) <= (b.length > 14 ? 2 : 1); };
  const full = s => esc(s).replace(/\{(.+?)\}/, '<b>$1</b>'), ansOf = s => /\{(.+?)\}/.exec(s)[1];

  /* ---------- tiếng */
  let AC; const mute = () => MT.get('ielts-drill-mute') === 1;
  function beep(ok) { if (!ok && navigator.vibrate) navigator.vibrate(120); if (mute()) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); (ok ? [660, 880] : [220, 175]).forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .1; o.frequency.value = f; o.type = ok ? 'sine' : 'triangle'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .24); }); } catch (_) {} }
  function say(t) { if (mute() || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices(); u.lang = 'en-GB'; u.rate = .95; u.voice = v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; speechSynthesis.speak(u); } catch (_) {} }

  /* ---------- trang chính */
  function home() {
    stop(); const L = ids.filter(learned).length, D = ids.filter(due).length, nx = C.packs.findIndex((_, k) => pack(k).some(i => !learned(i)));
    const wait = ids.filter(i => learned(i) && S.ph[i].lv < 4).map(i => S.ph[i].due - today()).filter(x => x > 0), nd = wait.length ? Math.min(...wait) : 0;
    const gold = ids.filter(i => learned(i) && S.ph[i].lv >= 4).length, left = nx < 0 ? 0 : pack(nx).filter(i => !learned(i)).length;
    app.innerHTML = `<div class="sky"><div class="top"><a href="./">← All tests</a><button class="spk" id="mute" aria-label="Sound">${mute() ? '🔇' : '🔊'}</button></div>
      <h1>Core ${C.n} · ${esc(C.title)}</h1><p class="q">${esc(C.q)}</p>
      <div class="uni"><div class="roof">${L}/${N}</div>${C.packs.map((t, k) => `<div class="fl"><div class="ft"><span>${esc(t)}</span><span>${pack(k).filter(learned).length}/${PK}</span></div><div class="ws">${pack(k).map(i => `<button class="w l${learned(i) ? S.ph[i].lv : 0}${due(i) ? ' due' : ''}" data-i="${i}" aria-label="Phrase ${i + 1}"></button>`).join('')}</div></div>`).join('')}<div class="base"></div></div><div class="ground"></div></div>
      <div class="acts">${D ? `<button class="btn y" id="rev">🔁 Review ${D} phrase${D > 1 ? 's' : ''}</button>` : ''}
      ${nx >= 0 ? `<button class="btn${D ? ' g' : ''}" id="learn">▶ Learn ${left} phrases<small>${esc(C.packs[nx])}</small></button>` : ''}
      ${L >= PK || MT.tester() ? `<div class="two"><button class="btn g" id="fast">⚡ 60 seconds<small>best: ${S.best}</small></button><button class="btn g" id="essay"${L < N && !MT.tester() ? ' disabled' : ''}>📝 Full essay<small>${L < N ? 'learn all 24 first' : S.fin ? `best: ${S.fin}/${N}` : 'fill in 24 phrases'}</small></button></div>` : ''}
      <p>${!L ? 'Learn a phrase. Light a window.' : gold === N ? '🏆 All 24 phrases are in your long-term memory!' : D ? 'Red windows need a review today.' : nd ? `Next review: ${nd === 1 ? 'tomorrow' : `in ${nd} days`}.` : ''}</p></div>`;
    $('#mute').onclick = () => { MT.set('ielts-drill-mute', mute() ? 0 : 1); home(); };
    if (D) $('#rev').onclick = () => play(ids.filter(due), true);
    if (nx >= 0) $('#learn').onclick = () => play(pack(nx).filter(i => !learned(i)), false);
    if ($('#fast')) { $('#fast').onclick = fast; $('#essay').onclick = essay; }
    app.querySelectorAll('.w').forEach(b => b.onclick = () => { const i = +b.dataset.i, x = PH[i]; if (!learned(i) && !MT.tester()) return;
      const d = document.createElement('div'); d.className = 'pop'; d.innerHTML = `<div><h3>${esc(x.p)} <button class="spk">🔊</button></h3><b>${esc(x.vn)}</b><p>${full(x.a)}</p><button class="btn">Close</button></div>`;
      d.onclick = e => { if (e.target.closest('.spk')) say(x.p); else if (e.target === d || e.target.closest('.btn')) d.remove(); }; document.body.appendChild(d); });
    if (MT.tester()) app.insertAdjacentHTML('beforeend', `<div class="end" id="tAll"><h1>👁 All ${N} phrases</h1>${C.packs.map((t, k) => `<h3>${esc(t)}</h3><ul class="lst">${pack(k).map(i => `<li><b>${esc(PH[i].p)}</b><small>${esc(PH[i].vn)}</small><small>${full(PH[i].a)}</small>${PH[i].b !== PH[i].a ? `<small>${full(PH[i].b)}</small>` : ''}</li>`).join('')}</ul>`).join('')}</div>`); // 👁 tester: mọi cụm + câu (cô 30/12)
    scrollTo(0, 0);
  }

  /* ---------- 1 lượt học / ôn */
  let R = null, tick = 0;
  const stop = () => { clearInterval(tick); if (window.speechSynthesis) speechSynthesis.cancel(); };
  function play(list, review) {
    R = { review, t: 0, last: -1, streak: 0, top: 0, ask: 0, first: 0, bad: new Set(), items: shuf(list).map((i, n) => ({ i, s: review ? 3 : Math.min(st(i).st, 3), at: n * 1.6, done: false })) };
    R.total = R.items.reduce((a, x) => a + 4 - x.s, 0); next();
  }
  function next() {
    const L = R.items.filter(x => !x.done); if (!L.length) return finish();
    const c = L.filter(x => x.i !== R.last), pool = (c.length ? c : L).sort((a, b) => a.at - b.at); // câu tới hạn sớm nhất, không lặp ngay cụm vừa hỏi
    R.cur = pool[0]; R.last = R.cur.i; R.t++; ask(R.cur);
  }
  function frame(h, body, chk) {
    const left = R.items.reduce((a, x) => a + (x.done ? 0 : 4 - x.s), 0);
    app.innerHTML = `<div class="pt"><button class="x" id="x" aria-label="Close">✕</button><div class="bar"><i style="width:${Math.max(3, 100 - left / R.total * 100)}%"></i></div><div class="fire">${R.streak > 1 ? '🔥 ' + R.streak : ''}</div></div>
      <div class="card"><h2>${h}</h2>${body}</div><div class="foot" id="ft">${chk ? '<button class="btn" id="go" disabled>Check</button>' : ''}</div>`;
    $('#x').onclick = home; scrollTo(0, 0);
  }
  function mark(ok) { // kết quả lần đầu của mỗi câu
    const x = R.cur, p = st(x.i); R.ask++; beep(ok); if (ok) { R.first++; R.streak++; R.top = Math.max(R.top, R.streak); } else { R.streak = 0; R.bad.add(x.i); x.miss = 1; }
    if (ok) { x.s++; if (!R.review) p.st = x.s;
      if (x.s > 3) { x.done = true; if (!R.review) { p.lv = 1; } else p.lv = x.miss ? 1 : p.lv + 1; p.due = today() + (GAP[p.lv] || 0); }
    } else if (R.review) x.s = Math.min(x.s, 2); // quên khi ôn → điền từ khoá rồi gõ lại
    x.at = R.t + (ok ? 3 : 2); save();
  }
  function foot(ok, copy) {
    const x = PH[R.cur.i], f = $('#ft'); f.className = 'foot ' + (ok ? 'ok' : 'no');
    f.innerHTML = `<p class="m">${ok ? ['Great!', 'Perfect!', 'Yes!', 'Well done!'][R.t % 4] : 'Remember:'} <span>${esc(x.p)}</span> <button class="spk" id="sp">🔊</button></p><button class="btn" id="go"${copy ? ' disabled' : ''}>Continue</button>`;
    $('#sp').onclick = () => say(x.p); $('#go').onclick = next; say(x.p); if (!copy) $('#go').focus({ preventScroll: true });
  }
  function ask(q) { [pick, build, gaps, type][q.s](q, PH[q.i]); }
  function pick(q, x) {
    const o = shuf([q.i].concat(shuf(ids.filter(j => j !== q.i && Math.floor(j / PK) === Math.floor(q.i / PK))).slice(0, 2)));
    frame('Choose the phrase.', `<p class="vn">${esc(x.vn)}</p>${o.map(j => `<button class="opt" data-j="${j}">${esc(PH[j].p)}</button>`).join('')}`);
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => { const ok = +b.dataset.j === q.i; app.querySelectorAll('.opt').forEach(z => { z.disabled = true; if (+z.dataset.j === q.i) z.classList.add('ok'); }); if (!ok) b.classList.add('no');
      $('.card').insertAdjacentHTML('beforeend', `<p class="sen">${full(x.a)}</p>`); mark(ok); foot(ok); });
  }
  function build(q, x) {
    const W = x.p.split(' '), T = shuf(W.concat(x.d)), got = [];
    frame('Build the phrase.', `<p class="vn">${esc(x.vn)}</p><div class="slot"></div><div class="tiles">${T.map((w, i) => `<button class="tile" data-i="${i}">${esc(w)}</button>`).join('')}</div>`, 1);
    const draw = () => { $('.slot').innerHTML = got.map(i => `<button class="tile" data-i="${i}">${esc(T[i])}</button>`).join(''); app.querySelectorAll('.tiles .tile').forEach(b => b.classList.toggle('used', got.includes(+b.dataset.i))); $('#go').disabled = got.length !== W.length; };
    $('.tiles').onclick = e => { const b = e.target.closest('.tile'); if (b && got.length < W.length && !got.includes(+b.dataset.i)) { got.push(+b.dataset.i); draw(); } };
    $('.slot').onclick = e => { const b = e.target.closest('.tile'); if (b) { got.splice(got.indexOf(+b.dataset.i), 1); draw(); } };
    $('#go').onclick = () => { const ok = got.map(i => T[i]).join(' ') === x.p; $('.slot').classList.add(ok ? 'ok' : 'no'); $('.slot').onclick = $('.tiles').onclick = null; mark(ok); foot(ok); };
    draw();
  }
  const inp = (a, cls) => `<input class="in ${cls || ''}" data-a="${esc(a)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${cls ? '' : a.split(' ').map(w => w[0] + '…').join(' ')}"${cls ? '' : ` style="width:${a.length + 2.5}ch"`}>`;
  function gaps(q, x) {
    const parts = x.a.split(/\{.+?\}/), cap = /^\{/.test(x.a), k = x.k.replace(/\[(.+?)\]/g, '\u0001$1\u0002');
    const h = esc(cap ? k.replace(/^[a-z]/, c => c.toUpperCase()) : k).replace(/\u0001(.+?)\u0002/g, (_, a) => inp(a));
    frame('Complete the phrase.', `<p class="vn">${esc(x.vn)}</p><p class="sen">${esc(parts[0])}<b>${h}</b>${esc(parts[1])}</p><p class="hint" id="al"></p>`, 1); typed(x);
  }
  function type(q, x) {
    const lv = R.review ? st(q.i).lv : 1, s = lv === 2 ? x.a : x.b, a = ansOf(s), n = a.split(' ').length;
    frame('Type the phrase.', `<p class="vn">${esc(x.vn)}</p>${lv === 3 ? '' : `<p class="sen">${esc(s).replace(/\{.+?\}/, '<span class="hole"></span>')}</p>`}${inp(a, 'big')}<p class="hint" id="al">${n} words${lv === 3 ? '' : ` · starts with “${a[0].toLowerCase()}”`}</p>`, 1); typed(x);
  }
  function typed(x) {
    const I = [...app.querySelectorAll('.card input')], go = $('#go'); let tried = false;
    const chk = () => { go.disabled = I.some(e => !e.value.trim()); }; I.forEach((e, n) => { e.oninput = chk; e.onkeydown = ev => { if (ev.key !== 'Enter' || ev.isComposing) return; ev.preventDefault(); if (n < I.length - 1) I[n + 1].focus(); else if (!go.disabled) go.click(); }; });
    I[0].focus({ preventScroll: true });
    go.onclick = () => {
      const w = I.filter(e => norm(e.value) !== norm(e.dataset.a));
      if (w.length && !tried && w.every(e => almost(e.value, e.dataset.a))) { tried = true; $('#al').innerHTML = '<span class="almost">Almost! Check the spelling.</span>'; w.forEach(e => { e.classList.add('shake'); setTimeout(() => e.classList.remove('shake'), 400); }); w[0].focus(); return; }
      const ok = !w.length; I.forEach(e => { e.disabled = true; e.classList.add(norm(e.value) === norm(e.dataset.a) ? 'ok' : 'no'); });
      mark(ok); foot(ok, !ok); if (ok) return;
      $('.card').insertAdjacentHTML('beforeend', `<p class="hint"><b>Type it once:</b> ${esc(x.p)}</p>${inp(x.p, 'big')}`); // sai → chép lại 1 lần
      const c = $('.card').lastElementChild; c.focus(); c.scrollIntoView({ block: 'center' }); c.oninput = () => { const y = norm(c.value) === norm(x.p); $('#go').disabled = !y; c.classList.toggle('ok', y); };
      c.onkeydown = ev => { if (ev.key === 'Enter' && !$('#go').disabled) { ev.preventDefault(); next(); } };
    };
  }
  function finish() {
    const p = Math.round(R.first / R.ask * 100), b = [...R.bad], n = R.items.length;
    app.innerHTML = `<div class="end"><h1>${R.review ? `${n} phrase${n > 1 ? 's' : ''} reviewed!` : `${n} new light${n > 1 ? 's' : ''}!`}</h1><div class="big">${p}%</div><p>right first time · best streak 🔥 ${R.top}</p>
      ${b.length ? `<ul class="lst">${b.map(i => `<li><b>${esc(PH[i].p)}</b><small>${esc(PH[i].vn)}</small></li>`).join('')}</ul>` : ''}
      <button class="btn y" id="fast">⚡ 60-second round</button><button class="btn" id="hm">Done</button></div>`;
    $('#hm').onclick = home; $('#fast').onclick = fast; beep(true); scrollTo(0, 0);
  }

  /* ---------- 60 giây: nghĩa → chọn 1 trong 2 */
  function fast() {
    stop(); const L = ids.filter(learned); let left = 60, sc = 0, q = [], lock = false;
    app.innerHTML = `<div class="pt"><button class="x" id="x">✕</button><div class="bar"><i id="tb" style="width:100%"></i></div><div class="fire" id="sc">0</div></div><div class="card" id="fc"></div>`;
    $('#x').onclick = home;
    const one = () => { lock = false; if (!q.length) q = shuf(L); const i = q.pop(), o = shuf([i, shuf(L.filter(j => j !== i))[0]]);
      $('#fc').innerHTML = `<p class="vn">${esc(PH[i].vn)}</p>${o.map(j => `<button class="opt" data-j="${j}">${esc(PH[j].p)}</button>`).join('')}`;
      $('#fc').onclick = e => { const b = e.target.closest('.opt'); if (!b || lock) return; lock = true; const ok = +b.dataset.j === i; b.classList.add(ok ? 'ok' : 'no'); beep(ok); if (ok) $('#sc').textContent = ++sc; else app.querySelector(`.opt[data-j="${i}"]`).classList.add('ok'); setTimeout(() => { if (left > 0 && $('#fc')) one(); }, ok ? 180 : 1300); }; };
    one(); tick = setInterval(() => { left -= .25; const t = $('#tb'); if (t) t.style.width = left / 60 * 100 + '%'; if (left > 0) return;
      stop(); const rec = sc > S.best; if (rec) { S.best = sc; save(); }
      app.innerHTML = `<div class="end"><h1>${rec ? '🏆 New record!' : 'Time!'}</h1><div class="lt">${sc}</div><p>best: ${S.best}</p><button class="btn y" id="ag">⚡ Again</button><button class="btn" id="hm">Done</button></div>`;
      $('#ag').onclick = fast; $('#hm').onclick = home; }, 250);
  }

  /* ---------- cả bài mẫu, 24 chỗ trống */
  function essay() {
    stop(); app.innerHTML = `<div class="pt"><button class="x" id="x">✕</button><b style="flex:1">Complete the essay.</b></div><div class="card">${C.essay.map(t => `<p class="es">${esc(t).replace(/\{(.+?)\}([.,]?)/g, (_, a, d) => `<span class="nw">${inp(a)}${d}</span>`)}</p>`).join('')}</div><div class="foot" id="ft"><button class="btn" id="go">Check</button></div>`;
    const I = [...app.querySelectorAll('input')]; I.forEach((e, n) => e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (I[n + 1]) I[n + 1].focus(); } });
    $('#x').onclick = home; scrollTo(0, 0);
    $('#go').onclick = () => { let k = 0; I.forEach(e => { const ok = norm(e.value) === norm(e.dataset.a); k += ok; e.disabled = true; e.classList.add(ok ? 'ok' : 'no'); if (!ok) e.insertAdjacentHTML('afterend', ` <b style="color:var(--ok)">${esc(e.dataset.a)}</b>`); });
      if (k > S.fin) { S.fin = k; save(); } beep(k === N); const f = $('#ft'); f.className = 'foot ' + (k === N ? 'ok' : ''); f.innerHTML = `<p class="m">${k}/${N}</p><button class="btn" id="hm">Done</button>`; $('#hm').onclick = home; scrollTo(0, 0); };
  }

  async function boot() { document.title = `Phrase Drill · Core ${C.n} ${C.title}`; const YA = MT.YA(); if (YA && !YA.me()) await YA.require(MT.YA_OPTS); Object.assign(S, MT.get(KEY) || {}); home(); }
  boot();
})();
