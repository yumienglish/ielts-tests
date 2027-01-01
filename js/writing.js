// IELTS Mock Tests – Writing test page (Task 1 + Task 2, sent to the teacher for marking)
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const P = new URLSearchParams(location.search);
  const T = (window.WRITING || []).concat(window.WRITING_HW || [], window.WRITING_WK || [], window.WRITING_MOCK || []).find(w => w.id === P.get('t')) || (window.WRITING || [])[0];
  if (!T) { document.body.innerHTML = '<p style="padding:2rem">Test not found. <a href="./">All tests</a></p>'; return; }
  const KEY = MT.key(T.id, 'W', 'full'), HW = T.only != null, TK = HW ? [T.only] : [0, 1], // HW = bài về nhà 1 Task (cô 30/12)
    MIN = [150, 250];
  let LIMIT = HW ? (T.min ? T.min * 60 : Infinity) : 3600, LM = LIMIT / 60;
  let S = MT.get(KEY) || { t: ['', ''], el: 0, startedAt: null, phase: 'work', cur: TK[0], leaves: 0, at: null, sent: false, warned: false };

  const save = () => MT.set(KEY, S);
  const words = s => (String(s).trim().match(/\S+/g) || []).filter(w => /[A-Za-z0-9]/.test(w)).length;
  const hms = el => { el = Math.max(0, Math.round(el)); return [Math.floor(el / 3600), Math.floor(el / 60) % 60, el % 60].map(x => String(x).padStart(2, '0')).join(':'); };
  const esc = MT.esc;

  /* ---------- prompt (Task 1 chart + Task 2 topic) */
  function pie(sr, ch) {
    const R = 92, C = 110, tot = sr.v.reduce((a, b) => a + b, 0);
    let a0 = -Math.PI / 2, out = '';
    sr.v.forEach((v, i) => {
      const a1 = a0 + v / tot * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0;
      const p = a => [C + R * Math.cos(a), C + R * Math.sin(a)].map(n => n.toFixed(2)).join(' ');
      out += `<path d="M${C} ${C} L${p(a0)} A${R} ${R} 0 ${big} 1 ${p(a1)} Z" fill="${ch.colors[i]}" stroke="#fff" stroke-width="2"/>`;
      const m = (a0 + a1) / 2, r = v < 10 ? R * 0.72 : R * 0.6;
      out += `<text x="${(C + r * Math.cos(m)).toFixed(1)}" y="${(C + r * Math.sin(m)).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${v}%</text>`;
      a0 = a1;
    });
    return `<figure class="pie"><svg viewBox="0 0 220 220" role="img" aria-label="${esc(sr.label)}">${out}</svg><figcaption>${esc(sr.label)}</figcaption></figure>`;
  }
  function chart(ch) {
    if (ch.type !== 'pie') return '';
    return `<div class="chart"><h3>${esc(ch.title)}</h3><div class="pies">${ch.series.map(s => pie(s, ch)).join('')}</div>
      <ul class="leg">${ch.cats.map((c, i) => `<li><i style="background:${ch.colors[i]}"></i>${esc(c)}</li>`).join('')}</ul></div>`;
  }
  const tips = () => HW ? `<div class="wtips"><div class="wplan"><b>Plan first</b>${T.plan.map(x => `<p>${esc(x)}</p>`).join('')}</div>
      <div class="wchk"><b>Checklist</b>${T.chk.map((x, k) => `<label><input type="checkbox" data-ck="${k}"${(S.ck || []).includes(k) ? ' checked' : ''}> <span>${esc(x)}</span></label>`).join('')}</div></div>` : '';
  /* bài mẫu của bộ 5 tuần (T.x, cô 30/12): chỉ mở sau khi nộp và Task đó viết đủ dài (lấy bài đã nộp gần nhất); làm lại thì ẩn; tài khoản mẫu luôn thấy */
  const NEED = [100, 170], tester = () => { const m = MT.YA() && MT.YA().me(); return !!m && String(m.user).toLowerCase() === 'thedukeofgamers'; };
  function model(i) {
    const seeMark = view === 'mark' && MK(i);
    if (!T.x || !(S.phase === 'done' || tester() || seeMark)) return '';
    if (!tester() && !seeMark && words(S.t[i]) < NEED[i]) return `<p class="wneed">📖 Write at least ${NEED[i]} words for Task ${i + 1} to open the model answer.</p>`;
    return `<section class="wmodel"><h3>📖 Model answer</h3>${MT.deobf(T.x, T.id)[i].map(p => `<p>${esc(p)}</p>`).join('')}</section>`;
  }
  /* ✅ bài cô đã chấm (cô 31/12, js/cham.js): Task có bài chấm thì mở ra thấy kết quả trước, nút bên cạnh để xem / viết lại. need() = các Task em còn phải nộp */
  const MK = i => CHAM.get(T.id, i + 1), need = () => TK.filter(i => !(MK(i) && !S.t[i].trim()));
  let view = 'write';
  function marking() {
    const m = MK(S.cur), on = !!m && view === 'mark';
    $('#wseg').hidden = !m; $('#wmk').hidden = !on; document.body.classList.toggle('marked', on);
    document.querySelectorAll('#wseg button').forEach(b => { b.classList.toggle('on', b.dataset.v === view); if (b.dataset.v === 'write') b.textContent = S.phase === 'done' ? 'My answer' : 'Write it again'; });
    if (on) { $('#wmk').innerHTML = CHAM.html(m); CHAM.seen(T.id, S.cur + 1); }
  }
  const src = () => T.note ? `<p class="src">${esc(T.note)}</p>` : '';
  const spend = d => HW && !T.min ? 'No time limit for this one. Take your time.' : `You should spend about ${HW ? T.min : d} minutes on this task.`;
  function promptHtml(i) {
    if (i === 0) return `<h2>Writing Task 1</h2><p class="tm">${spend(20)}</p>
      <div class="box"><p><b>${esc(T.t1.lead)}</b></p><p><b>Summarise the information by selecting and reporting the main features, and make comparisons where relevant.</b></p></div>
      <p class="tm">Write at least 150 words.</p>${T.img ? `<button type="button" class="wimg" title="Tap to zoom"><img src="${T.img}" alt="${esc(T.kind)}"></button>` : chart(T.t1.chart)}${tips()}${model(0)}${src()}`;
    return `<h2>Writing Task 2</h2><p class="tm">${spend(40)}</p><p>Write about the following topic:</p>
      <div class="box"><p><b><i>${esc(T.t2.topic)}</i></b></p><p><b><i>${esc(T.t2.q)}</i></b></p></div>
      <p>Give reasons for your answer and include any relevant examples from your own knowledge or experience.</p>
      <p class="tm">Write at least 250 words.</p>${tips()}${model(1)}${src()}`;
  }

  $('#wq').addEventListener('change', e => { const k = e.target.dataset.ck; if (k == null) return; S.ck = [...$('#wq').querySelectorAll('[data-ck]:checked')].map(x => +x.dataset.ck); save(); });
  $('#wq').addEventListener('click', e => { const b = e.target.closest('.wimg'); if (!b) return; const z = document.createElement('div'); z.className = 'wzoom'; z.innerHTML = `<img src="${T.img}" alt=""><button type="button" class="btn">Close</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const z = $('.wzoom'); if (z) z.remove(); } });
  /* ---------- tabs, editor, word count */
  const ta = $('#wt');
  function counts() {
    [0, 1].forEach(i => { const n = words(S.t[i]); const el = $('#wc' + i); const mk = !n && MK(i); el.textContent = mk ? '✓ Marked' : n + ' words'; el.className = mk || n >= MIN[i] ? 'ok' : ''; });
    const n = words(S.t[S.cur]);
    $('#wcount').innerHTML = `Words: <b class="${n >= MIN[S.cur] ? 'ok' : ''}">${n}</b> <small>/ ${MIN[S.cur]}+</small>`;
  }
  let shown = false;
  function show(i) {
    if (i !== S.cur || !shown) view = MK(i) && !(S.phase === 'work' && S.t[i].trim()) ? 'mark' : 'write';
    shown = true; S.cur = i; quiet = 0; save();
    document.querySelectorAll('#wtabs button').forEach(b => b.classList.toggle('on', +b.dataset.t === i));
    $('#wq').innerHTML = promptHtml(i); $('#wq').scrollTop = 0;
    ta.value = S.t[i]; ta.placeholder = `Write your Task ${i + 1} answer here…`;
    counts(); marking();
  }
  $('#wtabs').onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.t); pickMode(); } };
  $('#wseg').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; show(S.cur); pickMode(); } };
  let tSave;
  /* ---------- chế độ + lời nhắc (cô 27/12, câu nhắc ở js/coach.js). S.md 'coach' | 'real'; S.nd [loại, giây, task, 1 = lời khen]; S.tt giây mỗi Task; S.off em tắt nhắc */
  let quiet = 0, tipAt = -99;
  function nudge(kind, v, free) {
    if (S.phase !== 'work' || S.md !== 'coach' || S.off || $('.modal')) return; const nd = S.nd || (S.nd = []), bad = nd.filter(x => !x[3]);
    if (free ? nd.some(x => x[0] === kind && x[2] === S.cur) : bad.length >= 5 || bad.filter(x => x[0] === kind).length >= 2 || S.el - tipAt < 60) return;
    nd.push([kind, S.el, S.cur, free ? 1 : 0]); if (kind !== 'focus') tipAt = S.el; save(); COACH.tip(COACH.line(kind, v), kind, kind === 'focus' ? COACH.FOCUS : free && !/^m\d/.test(kind) ? null : { off: () => { S.off = true; save(); } });
  }
  function coachTick() {
    S.tt = S.tt || [0, 0]; S.tt[S.cur]++; quiet++;
    const nd = S.nd || [], m = (LIMIT === Infinity ? [] : COACH.WT).find(x => { const at = x[0] * 60 - (S.cur && LIMIT < 3600 ? 3600 - LIMIT : 0); return x[1] === S.cur && S.el >= at && S.el < at + 60 && !nd.some(y => y[0] === 'm' + x[0]); });
    if (m) nudge('m' + m[0], null, true);
    else if (S.el >= 300 && S.el < 400 && S.el - tipAt > 30 && !nd.some(x => x[0] === 'focus') && COACH.FOCUS.when()) nudge('focus', null, true);
    else if (quiet === 150) nudge(S.cur ? 'w2' : 'w1');
  }
  COACH.focusBtn(() => { if (S.phase === 'work') ta.focus(); });
  let picking = false, ready = false;
  async function pickMode() {
    if (picking || view === 'mark') return; // đang xem bài chấm: chưa hỏi chế độ
    COACH.bar(S.phase === 'work' && S.md === 'coach', S.off);
    if (S.phase !== 'work' || S.md) return;
    if (T.mock && !S.startedAt) { // mock trên lớp: không nhắc, đồng hồ chạy ngay khi bấm Start (tính cả lúc lập dàn ý)
      picking = true; document.body.classList.add('premock');
      modal(`<b>${esc(T.name)}</b><small>Task 1 + Task 2 · 60 minutes.<br>The clock starts when you press Start. You cannot stop it.<br>When the time is up, your writing is submitted automatically.</small>`, [['Start', 'green', () => { picking = false; goStrict(); document.body.classList.remove('premock'); render(); if (innerWidth > 820) ta.focus(); }]]); return;
    }
    if (S.startedAt) { S.md = 'real'; save(); return; }
    picking = true; S.md = HW ? 'coach' : await COACH.choose('W'); picking = false; if (S.md === 'real') goStrict(); save(); COACH.bar(S.md === 'coach'); COACH.tour([[COACH.HI[S.md], 'hi']].concat(S.md === 'coach' ? [[COACH.line('focus'), 'focus', COACH.FOCUS]] : [])); if (!HW || innerWidth > 820) ta.focus(); // điện thoại: thấy đề trước
  }
  ta.addEventListener('input', () => {
    if (S.phase === 'done') return;
    if (!S.startedAt) S.startedAt = Date.now();
    S.t[S.cur] = ta.value; quiet = 0; counts();
    if (words(S.t[S.cur]) >= MIN[S.cur]) nudge('wmin', { n: MIN[S.cur] }, true);
    clearTimeout(tSave); tSave = setTimeout(save, 400);
  });
  /* dán (cô 1/1/2027: "mở"): chỉ nhận chữ của chính em = bài đã nộp của đề này, chữ đang viết, chữ vừa cắt / chép trong ô. Chữ nơi khác vẫn chặn, kể cả kéo thả */
  const flat = s => String(s || '').replace(/\s+/g, ' ').trim(), cuts = [];
  const mine = s => { const c = flat(s); return !!c && (S.past || []).flatMap(p => p.t).concat(S.t, ta.value, cuts).some(x => flat(x).includes(c)); };
  ['cut', 'copy'].forEach(k => ta.addEventListener(k, () => cuts.push(ta.value.slice(ta.selectionStart, ta.selectionEnd))));
  [['paste', 'clipboardData'], ['drop', 'dataTransfer']].forEach(([k, d]) => ta.addEventListener(k, e => { if (e[d] && mine(e[d].getData('text/plain'))) return; e.preventDefault(); toast('You can paste only your own words from this test. Please type the rest yourself.'); }));
  document.addEventListener('click', async e => { const b = e.target.closest('.wcopy'); if (!b) return; const [k, i] = b.dataset.c.split(','); try { await navigator.clipboard.writeText(S.past[k].t[i]); b.textContent = 'Copied ✓'; } catch (_) { b.textContent = 'Select the text to copy'; } });

  /* ---------- timer: có cô hỗ trợ / bài về nhà = chỉ nhắc. Thi thật (S.st, cô 1/1/2027) = đồng hồ thật từ lúc bấm Bắt đầu, đóng trang vẫn chạy, hết giờ tự nộp */
  const strict = () => !!S.st && S.phase === 'work' && LIMIT !== Infinity;
  function goStrict() { S.md = 'real'; S.st = 1; S.startedAt = Date.now(); save(); clock(); }
  function strictTick() {
    S.el = Math.max(0, Math.floor(Math.min((Date.now() - S.startedAt) / 1000, LIMIT))); clock(); if (!document.hidden) coachTick(); if (++tk % 5 === 0) { S.t[S.cur] = ta.value; save(); }
    if (LIMIT - S.el <= 300 && !S.w5) { S.w5 = 1; if (S.el < LIMIT - 5) toast('⏰ 5 minutes left. Your writing will be submitted automatically.'); }
    if (S.el < LIMIT) return;
    document.querySelectorAll('.modal').forEach(m => m.remove()); S.t[S.cur] = ta.value;
    if (!need().some(i => words(S.t[i]))) { // chưa viết chữ nào: không nộp bài trắng, trả về như chưa làm
      S = Object.assign(S, { el: 0, startedAt: null, st: 0, md: '', w5: 0, leaves: 0, tt: [0, 0] }); save(); render(); modal('⏰ <b>Hết giờ.</b><small>Em chưa viết gì nên bài không được nộp.</small>', [['OK', 'green', pickMode]]); return; }
    S.auto = 1; doSubmit(); modal('⏰ <b>Hết giờ.</b><small>Bài của em đã được nộp tự động.</small>', [['OK', 'green', null]]);
  }
  let tk = 0;
  window.addEventListener('beforeunload', e => { if (strict() && S.startedAt) { S.t[S.cur] = ta.value; save(); e.preventDefault(); e.returnValue = ''; } });
  function clock() {
    const c = $('#timer'); if (strict()) { c.textContent = `🕓 ${hms(S.el)} / ${hms(LIMIT)}`; c.classList.toggle('late', LIMIT - S.el <= 300); return; }
    c.textContent = '🕓 ' + hms(S.el) + (S.el > LIMIT ? ` (+${hms(S.el - LIMIT).slice(3)})` : '');
    c.classList.toggle('late', S.el > LIMIT);
  }
  setInterval(() => {
    if (strict()) { if (S.startedAt && ready) strictTick(); return; }
    if (S.phase !== 'work' || document.hidden || !S.startedAt) return;
    S.el++; clock(); coachTick();
    if (S.el % 10 === 0) save();
    if (S.el >= LIMIT && !S.warned) {
      S.warned = true; save();
      modal(`⏰ <b>Hết giờ</b> (${LM} phút).<small>Em có thể nộp luôn hoặc viết tiếp (đồng hồ vẫn chạy, màu đỏ).</small>`,
        [['Làm tiếp', 'ghost', null], ['Nộp luôn', 'green', doSubmit]]);
    }
  }, 1000);
  let away = false, awayAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!away && S.phase === 'work' && S.startedAt) { away = true; awayAt = Date.now(); S.leaves++; save(); } } else if (away) { away = false; quiet = 0; if (Date.now() - awayAt >= 5000) nudge('away'); }
  });

  /* ---------- modal / toast */
  function modal(html, btns) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox"><div class="mmsg">${html}</div><div class="mbtns">${btns.map((b, i) => `<button type="button" class="btn ${b[1]}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
    m.onclick = e => { const b = e.target.closest('.mbtns button'); if (!b) return; m.remove(); const f = btns[+b.dataset.i][2]; if (f) f(); };
    document.body.appendChild(m);
  }
  function toast(t) {
    const d = document.createElement('div'); d.className = 'wtoast'; d.textContent = t; document.body.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }

  /* ---------- submit + send to teacher (Code.gs "btvn", sections pending = cô chấm) */
  $('#submit').onclick = () => {
    if (S.phase === 'done') return;
    const n = [0, 1].map(i => words(S.t[i]));
    if (!n[0] && !n[1]) { toast('Write your answers first.'); return; }
    const last = S.past && S.past[S.past.length - 1];
    if (last && last.t.every((x, i) => x.trim() === S.t[i].trim())) { toast('This is the same as your last answer. Change something first.'); return; }
    const warn = need().filter(i => n[i] < MIN[i]).map(i => `Task ${i + 1}: ${n[i]} từ (cần ít nhất ${MIN[i]})`);
    modal(`Em chắc chắn muốn nộp bài chưa?${warn.length ? `<small>⚠️ ${warn.join(' · ')}</small>` : ''}<small>Nộp xong vẫn làm lại được (nút Do it again).</small>`,
      [['Chưa, viết tiếp', 'ghost', null], ['Nộp bài', 'green', doSubmit]]);
  };
  function doSubmit() {
    if (S.phase !== 'work') return;
    S.t[S.cur] = ta.value; S.phase = 'done'; S.at = Date.now(); save(); COACH.bar(false); if (T.x) show(S.cur); render(); send(); sendLive();
  }
  /* bài vừa nộp → máy cô để chấm ngay (cô 1/1/2027, js/live.js). Chạy riêng với mail; hỏng thì lần mở trang sau gửi lại. Bài nộp trước ngày này không gửi */
  function sendLive() {
    if (S.phase !== 'done' || !S.at || S.at < 1798768800000 || S.lvn === S.at || P.has('nosend') || !window.LIVE || !LIVE.nop) return;
    const at = S.at, c = t => String(t || '').slice(0, 12000);
    LIVE.nop({ at, t1: c(S.t[0]), t2: c(S.t[1]), tk: need().map(i => i + 1).join(','), el: S.el, lv: S.leaves || 0, md: S.md || '', redo: S.redo || 0, title: payload().title }).then(r => { if (r && S.at === at) { S.lvn = at; save(); } }).catch(() => {});
  }
  /* ---------- do it again (cô 27/12): giữ bài cũ để sửa, hoặc viết lại từ đầu; bài đã nộp được cất trong S.past */
  function again() {
    if (S.phase !== 'done') return;
    if (!S.sent && !P.has('nosend')) { toast('Wait – your last answer is still being sent.'); return; }
    modal('Em muốn làm lại thế nào?<small>Bài đã nộp vẫn được giữ. Đồng hồ tính lại từ 0.</small>',
      [['Thôi', 'ghost', null], ['Viết lại từ đầu', 'ghost', () => restart(false)], ['Sửa bài đã viết', 'green', () => restart(true)]]);
  }
  function restart(keep) {
    const past = (S.past || []).concat([{ t: S.t.slice(), at: S.at, el: S.el }]).slice(-3);
    S = { t: keep ? S.t.slice() : ['', ''], el: 0, startedAt: null, phase: 'work', cur: TK[0], leaves: 0, at: null, sent: false, warned: false, tt: [0, 0], redo: (S.redo || 0) + 1, past };
    away = false; sendState = ''; sendUi(); save(); show(need().length ? need()[0] : TK[0]); render(); if (view === 'write') ta.focus(); pickMode();
  }
  function viewPast() {
    const n0 = (S.redo || 0) - S.past.length + 1;
    modal(`<div class="wpast">${S.past.map((p, k) => `<h3>Answer ${n0 + k} · ${new Date(p.at).toLocaleDateString('en-GB')}</h3>${p.t.map((x, i) => !TK.includes(i) ? '' : `<h4>Task ${i + 1} (${words(x)} words)${x.trim() ? `<button type="button" class="wcopy" data-c="${k},${i}">Copy</button>` : ''}</h4><p>${esc(x.trim() || '–')}</p>`).join('')}`).reverse().join('')}</div>`, [['Close', 'green', null]]);
  }
  function chunks(label, text) {
    const t = text.trim() || '(bỏ trống)', out = [];
    for (let i = 0; i < t.length; i += 2900) out.push(t.slice(i, i + 2900));
    return out.map((c, i) => ({ label: label + (out.length > 1 ? ` (phần ${i + 1}/${out.length})` : ''), text: c }));
  }
  function payload() {
    const m = (MT.YA() && MT.YA().me()) || {}, n = [0, 1].map(i => words(S.t[i]));
    const tl = hms(S.el) + (LIMIT === Infinity ? ' (không giới hạn giờ)' : S.el > LIMIT ? ` (giới hạn ${LM} phút → QUÁ GIỜ ${Math.ceil((S.el - LIMIT) / 60)} phút)` : ` (giới hạn ${LM} phút – trong giờ)`) + (HW ? `\nChecklist: ${(S.ck || []).length}/${T.chk.length} mục em đã tự tích` : `\nTask 1: ${hms((S.tt || [0])[0])} · Task 2: ${hms((S.tt || [0, 0])[1])}`) + `\nChế độ: ${COACH.MODES[S.md] || COACH.MODES.real}${S.st ? ' · không dừng được, ' + (S.auto ? 'HẾT GIỜ web tự nộp' : 'em tự nộp') : ''}` + (S.md === 'coach' ? `\nLời nhắc: ${(S.nd || []).filter(x => !x[3]).map(x => `${COACH.NAMES[x[0]] || x[0]} (phút ${Math.floor(x[1] / 60)})`).join(', ') || 'không có'}${S.off ? ' · em đã tắt nhắc' : ''}` : '');
    const secs = ['Task 1', 'Task 2'], TK = need();
    return {
      app: 'btvn', mailNow: true, unit: 'IELTS Mock', title: `${HW ? `IELTS Writing – BTVN ${T.name} – ${T.kind}` : `${T.mock ? `MOCK TEST Writing ${T.mock} (trên lớp)` : T.wk ? `IELTS Writing – Tuần ${T.wk}` : `IELTS Mock – Writing ${T.date}`} – ${need().length > 1 ? 'Task 1 + Task 2' : `Task ${need()[0] + 1}`}`}${S.redo ? ` – LÀM LẠI lần ${S.redo + 1}` : ''}`, name: m.name || '', cls: m.cls || '', redo: S.redo || 0,
      attempt: 1, canRetry: false, startedAt: S.startedAt ? new Date(S.startedAt).toISOString() : null, submittedAt: new Date(S.at).toISOString(),
      timeTakenSec: S.el, leaves: S.leaves, score: 0, total: 0,
      sections: secs.map((id, i) => TK.includes(i) && ({ id, title: `${id} · ${n[i]} words (cần ${MIN[i]}+)`, score: 0, total: 1, pending: true })).filter(Boolean),
      items: secs.map((id, i) => TK.includes(i) && ({ sec: id, n: id, q: i ? T.t2.topic + ' ' + T.t2.q : T.t1.lead, ans: `${n[i]} words – bài viết ở dưới`, correct: 'cô chấm', ok: null })).filter(Boolean),
      extras: [{ label: '⏱ Thời gian làm', text: tl }].concat(...TK.map(i => chunks(`Task ${i + 1} (${n[i]} words)`, S.t[i]))).slice(0, 10),
    };
  }
  let sending = false, sendState = '';
  async function post(p) {
    const YA = MT.YA(), tk = YA && YA.token(); if (tk) p.token = tk;
    const r = await fetch(MT.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) });
    const j = await r.json();
    if (!j.ok && j.auth && YA) { await YA.authFailed(MT.YA_OPTS); return post(p); }
    if (!j.ok) throw new Error(j.error || 'server error');
  }
  async function send() {
    if (sending || S.phase !== 'done' || S.sent || P.has('nosend')) return;
    sending = true; sendState = 'sending'; sendUi();
    try { await post(payload()); S.sent = true; save(); sendState = 'ok'; } catch (e) { sendState = 'err'; }
    sending = false; sendUi(); render();
  }
  function sendUi() {
    const s = $('#sendst'); s.className = 'sendst' + (sendState === 'err' ? ' err' : '');
    s.innerHTML = sendState === 'sending' ? 'Sending to your teacher…' : sendState === 'err' ? 'Not sent to your teacher <button type="button" id="resend">Send again</button>' : '';
    const b = $('#resend'); if (b) b.onclick = send;
  }

  function render() {
    const done = S.phase === 'done';
    ta.readOnly = done; $('#submit').hidden = done; document.body.classList.toggle('done', done);
    const d = $('#wdone'); d.hidden = !done;
    if (done) d.innerHTML = S.sent || P.has('nosend')
      ? '✅ <b>Submitted.</b> Your teacher will mark your writing and give you feedback.' + (T.x ? ' 📖 The model answer is under the question.' : '')
      : '⏳ <b>Submitted</b> – sending to your teacher…';
    const r = $('#wredo'); r.hidden = !done;
    const o = $('#wold'); o.hidden = !(S.past && S.past.length);
    clock(); counts(); marking();
  }

  $('#wredo').onclick = again; $('#wold').onclick = viewPast;

  async function boot() {
    T.title = T.title || (T.mock ? `MOCK TEST ${T.mock} · Writing` : `${T.name} · ${T.kind}`); $('#tTitle').textContent = T.mock ? T.title : `IELTS Writing · ${T.title}`; document.body.classList.toggle('mock', !!T.mock); document.title = `IELTS Writing – ${T.date || T.name}`;
    document.body.classList.toggle('one', HW); if (HW) $('#wtabs').hidden = true;
    const YA = MT.YA(); if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    if (T.mock) { await MOCKW.load(); if (!MOCKW.open(T.mock) && !S.startedAt) { const d = MOCKW.dm(T.mock); $('.ebar').hidden = $('#wtabs').hidden = true; $('.warea').innerHTML = `<div class="wlock"><b>${esc(T.name)}</b><p>You will do this test in class${d ? ' on ' + d : ''}.</p><a class="btn green" href="./">All tests</a></div>`; return; } }
    await CHAM.load(); if (!HW && need().length === 1) { LIMIT = need()[0] ? 2400 : 1200; LM = LIMIT / 60; }
    show(HW ? T.only : +P.get('k') === 1 ? 0 : +P.get('k') === 2 && (S.phase === 'work' || MK(1)) ? 1 : S.cur || 0); render(); ready = true;
    if (S.phase === 'done' && !S.sent) send();
    pickMode();
    if (P.has('again') && S.phase === 'done' && S.sent) again();
  }
  let lastAct = Date.now(); ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'scroll'].forEach(k => document.addEventListener(k, () => { lastAct = Date.now(); }, { capture: true, passive: true }));
  boot().then(() => { if (window.LIVE && !$('.wlock')) LIVE.start({ id: T.id, s: 'W', m: 'full', title: T.title, me: () => MT.YA() && MT.YA().me(), // cô theo dõi trực tiếp (cô 29/12)
    get: () => ({ el: S.md ? S.el : 0, ph: S.phase, md: S.md, cur: S.cur + 1, nd: S.nd, act: lastAct, aw: away, lv: S.leaves, la: S.el - quiet, w: [words(S.t[0]), words(S.t[1])].join('/') }) }); sendLive(); });
})();
