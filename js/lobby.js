// IELTS Mock Tests – lobby: tests list, history, stats by question type
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  let tab = 'tests';

  function state(id, s, m) { return MT.get(MT.key(id, s, m)); }
  let skill = ({ W: 'W', S: 'S' })[localStorage.getItem('ielts-mt-skill')] || 'L', openRow = '', openBook = +sessionStorage.getItem('ielts-mt-open') || 0;
  // ── nét vẽ tay (SVG), không dùng emoji. Mỗi nét có thể kèm lớp tô: "w:" trắng, "t:" đậm hơn bìa, "p1:"–"p6:" màu pastel
  const svg = (box, d, c) => `<svg class="${c}" viewBox="0 0 ${box}" aria-hidden="true">${d.split('|').map(x => { const m = /^(\w+):/.exec(x); return `<path pathLength="1"${m ? ` class="${m[1]}"` : ''} d="${m ? x.slice(m[0].length) : x}"/>`; }).join('')}</svg>`;
  const IC = {
    L: 'M4 15v-3a8 8 0 0 1 16 0v3|M4 14.5h2.6v5.4H5.4A1.4 1.4 0 0 1 4 18.500zM20 14.500h-2.600v5.400h1.200a1.400 1.400 0 0 0 1.400-1.400z',
    R: 'M12 6.500C9.500 4.700 6.300 4.500 3.500 5v13.500c2.800-.5 6-.3 8.500 1.500 2.500-1.800 5.700-2 8.500-1.500V5c-2.800-.5-6-.3-8.500 1.500z|M12 6.500V20',
    W: 'M4 20l1.200-4.600L16.400 4.200a1.900 1.900 0 0 1 2.700 0l.7.7a1.900 1.900 0 0 1 0 2.700L8.600 18.800z|M14.600 6l3.400 3.400',
    S: 'M9 6.500a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z|M5.500 11.500a6.500 6.500 0 0 0 13 0|M12 18v3.200',
    B: 'M5 4h4v16H5z|M9 6h4v14H9z|M13.600 6.600l3.700-1 3.700 13.500-3.700 1z'
  };
  const ic = k => svg('24 24', IC[k], 'ic');
  const DOO = {
    15: 'w:M60 24a27 27 0 1 1 0 54a27 27 0 1 1 0-54z|t:M52 8h16v9H52z|M60 17v7|t:M84 22l6-6 6 6-6 6z|M60 51V34M60 51l12 7|M60 28v3M60 71v3M37 51h3M80 51h3',
    21: 'w:M20 66c-9 0-10-11-1-12 1-9 14-10 17-2 8-2 11 14 1 14z|w:M106 12L40 38l19 9z|t:M106 12L59 47l5 22 11-13z|w:M106 12L69 52l23 12z|M54 74c-3 4-7 6-12 6',
    20: 'M34 50V40a26 26 0 0 1 52 0v10|t:M34 46h-4a8 8 0 0 0-8 8v8a8 8 0 0 0 8 8h4zM86 46h4a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-4z|w:M34 44h7v28h-7zM79 44h7v28h-7z|M58 62V46l11-3v15|t:M58 62a4 3.200 0 1 1-8 0a4 3.200 0 1 1 8 0zM69 58a4 3.200 0 1 1-8 0a4 3.200 0 1 1 8 0z',
    19: 'w:M24 70h66c-4 7-14 8-33 8s-29-1-33-8z|w:M34 34h46v13c0 15-8 23-23 23s-23-8-23-23z|t:M34 34h46v6H34z|M80 41c14-3 15 16-2 17|M47 40v9|t:M43 49h8v9h-8z|M48 26c-4-6 4-8 0-15M60 26c-4-6 4-8 0-15M71 26c-3-5 3-7 0-12',
    18: 'M60 50V18|w:M60 42C44 42 37 32 37 21c15 0 23 8 23 21z|t:M60 35c0-13 8-22 23-23 1 13-7 23-23 23z|w:M60 20c-6-5-6-11 0-16 6 5 6 11 0 16z|t:M44 56h32l-4 23H48z|w:M41 49h38v8H41z',
    17: 'w:M60 32C48 23 32 22 14 25v44c18-3 34-2 46 7z|w:M60 32c12-9 28-10 46-7v44c-18-3-34-2-46 7z|M24 37c9-1 17 0 26 4M24 47c9-1 17 0 26 4M24 57c9-1 17 0 26 4M70 53c6-3 14-5 26-4M70 62c6-3 14-5 26-4|t:M80 24v19l5-4 5 4V23z',
    16: 't:M50 46l-6-28 4-9 7 6 5 31z|w:M62 46V14l5-8 5 8v32z|t:M74 46l6-25c1-5 9-3 8 2l-8 23z|w:M41 45h40v34H41z|t:M41 57h40v9H41z'
  };
  // hình 3 bìa Speaking: micro, hai bóng nói, thẻ đề + bút
  const DSP = [
    'w:M48 20a12 12 0 0 1 24 0v22a12 12 0 0 1-24 0z|t:M48 28h24v8H48z|M38 40a22 22 0 0 0 44 0M60 62v14M48 77h24|M28 26c-3 5-3 11 0 16M92 26c3 5 3 11 0 16',
    't:M58 32h40a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h-3v12L81 66H58a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8z|w:M22 12h44a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H42L28 60V48h-6a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z|M26 25h36M26 35h24',
    'w:M24 14h54a5 5 0 0 1 5 5v48a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5z|t:M19 27v-8a5 5 0 0 1 5-5h54a5 5 0 0 1 5 5v8z|M29 39h34M29 49h26M29 59h18|t:M100 30l8 6-27 35-11 5 3-12z|M73 64l8 7'
  ];
  const DESK = 'M6 104h236|p1:M22 104V90h84v14z|p3:M30 90V76h70v14z|p5:M26 76l4-13 74 5-3 8z|M36 97h22M44 83h14|p5:M128 104V78h30v26z|M158 84c12-2 13 14 0 13|M137 71c-4-6 4-8 0-14M148 71c-4-6 4-8 0-14|p2:M192 74l-5-33 6-7 4 6 3 34z|p3:M206 74l5-28c1-5 8-4 7 1l-6 27z|p6:M186 104l-3-30h32l-3 30z|M60 60c-4-12 2-22 12-24|p4:M72 36c-9-1-14-6-13-14 9 0 14 6 13 14zM66 44c8 2 15-1 18-8-8-3-15 0-18 8z';
  function status(id, s, m) {
    const st = state(id, s, m);
    if (st && st.phase === 'done') { const R = st.r2 || st.r1; return { k: 'done', badge: R.band != null ? `✓ Band ${MT.bandTxt(R.band)}` : `✓ ${R.score}/${R.total}`, btn: 'Review' }; }
    if (st && (st.phase === 'r1' || st.phase === 'retry')) return { k: 'fix', badge: `🔁 Fix ${st.r1.total - st.r1.score} wrong`, btn: 'Fix answers' };
    if (st && (st.startedAt || st.started)) return { k: 'work', badge: 'In progress', btn: 'Continue' };
    return { k: 'new', badge: 'New', btn: 'Start test' };
  }
  // ── kệ sách (cô 29/12): 6 bìa đóng; bấm bìa → 4 ô Test; bấm Listening / Reading → Full test + P1–P4. Thêm cuốn mới: DOO (hình) + .bNN (màu, app.css)
  function cell(t, s) {
    const st = status(t.id, s, 'full'), id = t.id + s;
    // chưa làm Full nhưng đã làm vài Part: báo số Part đã xong
    const n = st.k === 'new' ? t[s].filter(p => status(t.id, s, 'p' + p.n).k === 'done').length : 0;
    const sub = st.k === 'new' ? (n ? `${n}/${t[s].length} parts` : '') : st.k === 'fix' ? st.badge.replace('🔁 ', '') : st.badge;
    return `<button type="button" class="cell ${st.k}" data-r="${id}" aria-expanded="${openRow === id}"><span>${ic(s)}${s === 'L' ? 'Listening' : 'Reading'}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  }
  // đề thi thử trên lớp chưa tới ngày: chỉ hiện ngày
  const lockTile = t => { const dm = MOCKL.dm(t.id); return `<div class="tt ltt"><b>Test ${t.test}</b><span class="hk">In class${dm ? ' · ' + dm : ''}</span><div class="ex"><span class="fu lock">Locked</span></div></div>`; };
  const visCat = () => (window.CATALOG || []).filter(t => MOCKL.show(t.id));
  const nowL = t => MOCKL.today(t.id) && MOCKL.open(t.id) && ['L', 'R'].some(s => t[s] && status(t.id, s, 'full').k !== 'done');
  function drawer(t, s) {
    const f = status(t.id, s, 'full'), pl = s === 'L' ? 'Part' : 'Passage';
    return `<div class="ex"><a class="fu ${f.k}" href="test.html?t=${t.id}&s=${s}&m=full">${f.k === 'new' ? 'Full test' : f.btn}</a>` + t[s].map(p => {
      const q = status(t.id, s, 'p' + p.n);
      return `<a class="pn ${q.k}" href="test.html?t=${t.id}&s=${s}&m=p${p.n}" title="${pl} ${p.n} · Questions ${p.range}" aria-label="${pl} ${p.n}">${q.k === 'done' ? '✓ ' : ''}P${p.n}</a>`;
    }).join('') + '</div>';
  }
  /* 📌 Đề cô giao (cô 30/12): data/giao.json {lớp: [{id, s: 'LR' | 'L' | 'R' | 'W', at, due?, done?: {mã em: phần cô đã nhận / chấm ngoài web: 'L', 'R', '1', '2', '12'}}]}, sửa bằng D:/Syllabus/.claude/scripts/giao_de.py.
     Thẻ to trên cùng tới khi em làm xong (sửa câu sai xong); xong hết thì còn 1 dòng nhỏ. Tài khoản mẫu thấy đề của mọi lớp. */
  let GIAO = {};
  async function loadGiao() { try { const r = await fetch('data/giao.json?x=' + Date.now(), { cache: 'no-store' }); if (r.ok) { GIAO = await r.json(); render(); } } catch (_) {} }
  const maEm = u => CHAM.maEm(u); // không để tên đăng nhập trong tệp công khai
  function assigned() {
    const o = [], me = MT.YA() && MT.YA().me(), rcv = g => isTester() ? '' : String((g.done || {})[maEm(me && me.user)] || '');
    Object.keys(GIAO || {}).forEach(c => { if (inCls([c])) (GIAO[c] || []).forEach(g => {
      const w = g.s === 'W' && (window.WRITING_HW || []).concat(window.WRITING_WK || [], window.WRITING_MOCK || []).find(x => x.id === g.id); if (w) { if (w.mock && !MOCKW.open(w.mock)) return; /* Mock Test giao về nhà (cô 1/1/2027): chỉ nhắc khi đề đã mở */ if (!o.some(x => x.t === w)) { const R = rcv(g), two = w.only == null, st = R.includes('1') && R.includes('2') || R && !two ? { k: 'done', badge: '✓ Marked' } : wst(w.id); o.push({ c, t: w, w, L: [{ s: 'W', st }], due: g.due, part: two && R.length === 1 ? 3 - R : 0, left: st.k === 'done' ? 0 : 1 }); } return; }
      const t = (window.CATALOG || []).find(x => x.id === g.id); if (!t || !MOCKL.open(t.id)) return;
      const L = ['L', 'R'].filter(s => String(g.s || 'LR').includes(s) && t[s]).map(s => ({ s, st: rcv(g).includes(s) ? { k: 'done', badge: '✓ Done' } : status(t.id, s, 'full') }));
      const o2 = o.find(x => x.t === t); if (L.length && !o2) o.push({ c, t, L, due: g.due, left: L.filter(x => x.st.k !== 'done').length });
    }); });
    return o;
  }
  // cô 31/12: mỗi lớp chỉ nhắc 1 đề L + R và 1 bài Writing; xong bài đó thì bài sau mới hiện (không có dòng "Next")
  const wkNow = () => { const seen = {}; return assigned().filter(g => { const k = g.c + (g.w ? 'W' : 'T'); return g.left && !seen[k] && (seen[k] = 1); }).sort((a, b) => a.c < b.c ? -1 : a.c > b.c ? 1 : !!a.w - !!b.w); };
  const isWk = id => wkNow().some(g => g.t.id === id);
  /* 🎤 Speaking mỗi tuần n đề (cô 1/1/2027): tuần tính từ thứ Sáu 1/1. Đề đã nộp trong tuần + các đề kế tiếp chưa nộp cho đủ n; tuần trước thiếu thì không dồn. Đủ n thì thôi nhắc. to = ngày cuối còn nhắc (lớp thi xong) */
  const SPEAK_WEEK = { IE701: { n: 3, to: '2027-01-21' }, IE603: { n: 3 } };
  function spWeek(c) {
    const W = 6048e5, t0 = new Date(2027, 0, 1).getTime(), now = Date.now(), from = t0 + Math.floor((now - t0) / W) * W, cf = SPEAK_WEEK[c], end = new Date(from + 6 * 864e5);
    if (cf.to && now >= new Date(cf.to + 'T00:00').getTime() + 864e5) return null;
    const A = (window.SPEAKING || []).map(t => { const s = state(t.id, 'S', 'full'), d = !!s && s.phase === 'done'; return { t, d, at: d ? s.at || 0 : 0, k: d ? 'done' : s && s.startedAt ? 'work' : 'new' }; });
    const old = A.filter(x => x.d && x.at >= from), L = old.concat(A.filter(x => !x.d).slice(0, Math.max(0, cf.n - old.length))).slice(0, Math.max(cf.n, 1)).sort((a, b) => a.t.n - b.t.n), left = L.filter(x => !x.d).length;
    return L.length ? { c, L, left, due: `${end.getDate()}/${end.getMonth() + 1}` } : null;
  }
  const spCards = () => Object.keys(SPEAK_WEEK).filter(c => inCls([c])).map(spWeek).filter(x => x && x.left).map(x => `<section class="wk wsp" aria-label="This week, Speaking"><div class="wcv b20" aria-hidden="true"><small>Tests</small><b>${x.L.length}</b></div>
        <div class="wti"><span class="wtag">This week</span><span class="wdue">Due ${x.due}</span>${isTester() ? `<span class="wdue">${MT.esc(x.c)}</span>` : ''}<h2 class="lg">Speaking · ${x.left} to do</h2></div>
        <div class="wbt">${x.L.map(y => `<a class="wb ${y.k}" href="speaking.html?t=${y.t.id}">${ic('S')}<span><b>Test ${y.t.n}</b><small>${{ new: 'Start', work: 'Continue', done: '✓ Submitted' }[y.k]}</small></span></a>`).join('')}</div></section>`);
  function weekCard() {
    const A = assigned(), P = wkNow(), t2 = g => g.w ? `${g.w.wk ? 'Writing ' : ''}${MT.esc(g.w.name)} · ${MT.esc(g.w.kind)}` : `Cam ${g.t.book} Test ${g.t.test}`;
    const SP = spCards();
    if (!P.length && !SP.length) return A.length ? `<div class="wkok">✓ This week: ${t2(A[A.length - 1])} done</div>` : '';
    const H = P.map(g => {
      const due = /^\d{4}-\d\d-\d\d$/.test(g.due || '') ? `<span class="wdue">Due ${+g.due.slice(8)}/${+g.due.slice(5, 7)}</span>` : '';
      return `<section class="wk" aria-label="This week"><div class="wcv ${g.w ? 'b18' : 'b' + g.t.book}" aria-hidden="true">${g.w ? (g.w.mock ? `<small>Mock</small><b>${g.w.mock}</b>` : g.w.wk ? `<small>Week</small><b>${g.w.wk}</b>` : `<small>Task</small><b>${g.w.only + 1}</b>`) : `<small>Cam</small><b>${g.t.book}</b>`}</div>
        <div class="wti"><span class="wtag">This week</span>${due}${isTester() ? `<span class="wdue">${MT.esc(g.c)}</span>` : ''}<h2${g.w ? ' class="lg"' : ''}>${t2(g)}</h2></div>
        <div class="wbt">${g.L.map(({ s, st }) => `<a class="wb ${st.k}" href="${s === 'W' ? `writing.html?t=${g.t.id}${g.part ? '&k=' + g.part : ''}` : `test.html?t=${g.t.id}&s=${s}&m=full`}">${ic(s)}<span><b>${{ L: 'Listening', R: 'Reading', W: 'Writing' }[s]}</b><small>${g.part && st.k === 'new' ? `Task ${g.part}` : { new: 'Start', work: 'Continue', fix: st.badge.replace('🔁 ', ''), done: st.badge }[st.k]}</small></span></a>`).join('')}</div></section>`;
    }).concat(SP);
    return H.length > 1 ? `<div class="wk2">${H.join('')}</div>` : H[0];
  }
  /* ✅ bài cô đã chấm (cô 31/12, js/cham.js): dải ngay dưới thẻ This week tới khi em mở xem; ô bài luôn có nút xem lại */
  const wName = id => { const w = (window.WRITING || []).concat(window.WRITING_HW || [], window.WRITING_WK || [], window.WRITING_MOCK || []).find(x => x.id === id); return w ? (w.wk ? 'Writing ' : '') + (w.name || w.title) : 'Writing'; };
  const markCard = () => CHAM.fresh().map(x => `<a class="mkc" href="writing.html?t=${x.id}&k=${x.t}"><span><b>${MT.esc(wName(x.id))} · Task ${x.t} is marked</b></span><i>See my result</i></a>`).join('');
  const markLinks = id => CHAM.tasks(id).map(t => { const m = CHAM.get(id, t); return m ? `<a class="mkl" href="writing.html?t=${id}&k=${t}">Task ${t} marked<b>${MT.bandTxt(m.all)}</b></a>` : ''; }).join('');
  function bookCard(b, L) {
    const all = L.reduce((a, t) => a + (t.L ? 1 : 0) + (t.R ? 1 : 0), 0), done = L.reduce((a, t) => a + ['L', 'R'].filter(s => t[s] && status(t.id, s, 'full').k === 'done').length, 0), on = openBook === b;
    return `<button type="button" class="bkv b${b}" data-b="${b}" aria-expanded="${on}" aria-label="Cambridge ${b}${done ? `, ${done} of ${all} done` : ''}"><small>Cam</small><b>${b}</b>${svg('120 84', DOO[b] || DOO[17], 'doo')}${done ? `<i class="rib" title="${done}/${all} done">${done}/${all}</i>` : ''}${L.some(nowL) ? '<i class="wkt">Today</i>' : L.some(t => isWk(t.id)) ? '<i class="wkt">This week</i>' : ''}</button>` +
      (on ? `<section class="pan b${b}" aria-label="Cambridge ${b}">${L.map(t => !MOCKL.open(t.id) ? lockTile(t) : `<div class="tt${nowL(t) || isWk(t.id) ? ' wkon' : ''}"><b>Test ${t.test}${nowL(t) ? '<i class="wkt">Today</i>' : isWk(t.id) ? '<i class="wkt">This week</i>' : ''}</b>${['L', 'R'].filter(s => t[s]).map(s => cell(t, s)).join('')}${['L', 'R'].filter(s => openRow === t.id + s).map(s => drawer(t, s)).join('')}</div>`).join('')}</section>` : '');
  }
  /* ✍️ bài về nhà Writing 1 Task (cô 30/12): dữ liệu WRITING_HW, lớp WRITING_HW_CLASSES */
  function wst(id) { const st = state(id, 'W', 'full'); return st && st.phase === 'done' ? { k: 'done', badge: '✓ Submitted' } : st && st.startedAt ? { k: 'work', badge: 'In progress' } : { k: 'new', badge: 'New' }; }
  function hwRow(w) { const s = wst(w.id), on = isWk(w.id), mt = CHAM.tasks(w.id), rest = w.only == null && mt.length === 1 && s.k === 'new' ? 3 - mt[0] : 0; /* đã chấm 1 Task → nút chính mở Task còn lại */ return `<div class="tt${on ? ' wkon' : ''}"><b>${w.star ? '<i class="hst" role="img" aria-label="Do first">★</i> ' : ''}${MT.esc(w.name)}${on ? '<i class="wkt">This week</i>' : ''}</b><span class="hk">${w.wk || w.br ? MT.esc(w.kind).replace(' · ', '<br>') : MT.esc(w.kind)}</span><div class="ex"><a class="fu ${s.k}" href="writing.html?t=${w.id}${rest ? '&k=' + rest : ''}" aria-label="${MT.esc(w.name)}, ${MT.esc(w.kind)}">${{ new: rest ? 'Start Task ' + rest : 'Start', work: 'Continue', done: s.badge }[s.k]}</a>${markLinks(w.id)}</div></div>`; }
  /* 🧠 cụm từ Core (cô 27/12): cô 28/12 mở cho IE701. Mở thêm lớp = thêm mã lớp vào DRILL_CLASSES */
  const DRILL_CLASSES = ['IE701'], isTester = () => { const m = MT.YA() && MT.YA().me(); return !!m && String(m.user).toLowerCase() === 'thedukeofgamers'; };
  const inCls = list => { const m = MT.YA() && MT.YA().me(); return isTester() || (!!m && list.includes(String(m.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))); };
  /* ✍️ mục Writing (cô 31/12): mỗi bộ 1 bìa, bấm bìa nào chỉ hiện bài của bộ đó. Em chỉ thấy bộ của lớp mình */
  function mRow(w) {
    const s = wst(w.id), on = MOCKW.open(w.mock) || s.k === 'done', dm = MOCKW.dm(w.mock), now = on && s.k !== 'done' && MOCKW.today(w.mock), wk = !now && isWk(w.id);
    return `<div class="tt${now || wk ? ' wkon' : ''}"><b>${MT.esc(w.name)}${now ? '<i class="wkt">Today</i>' : wk ? '<i class="wkt">This week</i>' : ''}</b><span class="hk">${on ? 'Task 1 + Task 2<br>60 minutes' : `In class${dm ? ' · ' + dm : ''}<br>60 minutes`}</span><div class="ex">${on ? `<a class="fu ${s.k}" href="writing.html?t=${w.id}">${{ new: 'Start test', work: 'Continue', done: s.badge }[s.k]}</a>` : '<span class="fu lock">Locked</span>'}</div>${markLinks(w.id)}</div>`;
  }
  function drillRow() {
    const s = MT.get('ielts-drill-c5') || {}, n = Object.values(s.ph || {}).filter(x => x.lv).length;
    return `<div class="tt"><b>Core 5</b><span class="hk">Education · 24 phrases<br>10 min a day</span><div class="ex"><a class="fu ${n ? 'work' : 'new'}" href="drill.html?c=5">${n ? `Continue · ${n}/24` : 'Start'}</a></div></div>`;
  }
  /* Listen & Type (cô 1/1/2027): đáp án điền từ Cam 16, 17, 19, 20. Mở thêm lớp = sửa cả CLASSES trong js/dict.js; lớp đó phải làm xong 4 cuốn rồi */
  const DICT_CLASSES = ['IE701'], DICT_SETS = [20, 20, 20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 20, 20];
  function dictRow() {
    if (!inCls(DICT_CLASSES)) return '';
    const c = (MT.get('ielts-dict-1') || {}).c || {}, n = DICT_SETS.findIndex((z, i) => (c[i + 1] || 0) < z) + 1;
    return `<a class="dic" href="dictation.html">${ic('L')}<span><b>Listen & Type</b><small>${n ? `Set ${n} of ${DICT_SETS.length}${c[n] ? ` · ${c[n]}/${DICT_SETS[n - 1]} words` : ' · 10 minutes'}` : 'All sets done'}</small></span><i>${!n ? 'Review' : n > 1 || c[n] ? 'Continue' : 'Start'}</i></a>`;
  }
  function wShelf() {
    const G = assigned().filter(g => g.w).map(g => g.w), see = (A, C) => { const all = inCls(C || []); return (A || []).filter(w => all || G.includes(w)); };
    const hw = see(window.WRITING_HW, window.WRITING_HW_CLASSES), star = k => { const A = hw.filter(w => w.only === k); return A.filter(w => w.star).concat(A.filter(w => !w.star)); };
    const real = (window.WRITING || []).map(w => Object.assign({}, w, { name: w.date, kind: 'Task 1 + Task 2 · 60 minutes', wk: w.wk || 0, br: 1 }));
    const L = [
      { k: 201, col: 'b21', a: 'In class', b: 'Mock Test', d: DSP[2], L: see(window.WRITING_MOCK, window.WRITING_MOCK_CLASSES), row: mRow },
      { k: 202, col: 'b16', a: 'Homework', b: '5 Weeks', d: DOO[17], L: see(window.WRITING_WK, window.WRITING_WK_CLASSES) },
      { k: 203, col: 'b18', a: 'Homework', b: 'Task 1', d: DOO[18], L: star(0) },
      { k: 204, col: 'b17', a: 'Homework', b: 'Task 2', d: DOO[17], L: star(1) },
      { k: 205, col: 'b19', a: 'Extra', b: 'Phrases', d: DOO[19], L: inCls(DRILL_CLASSES) ? [{ id: 'drill' }] : [], row: drillRow, free: 1 },
      { k: 206, col: 'b20', a: 'Extra', b: 'Real Test', d: DOO[16], L: real },
    ].filter(g => g.L.length), on = L.find(g => g.k === openBook);
    return `<div class="shelf">${L.map(g => {
      const n = g.free ? 0 : g.L.filter(w => wst(w.id).k === 'done').length, wk = g.L.some(w => isWk(w.id)), now = g.k === 201 && g.L.some(w => MOCKW.open(w.mock) && MOCKW.today(w.mock) && wst(w.id).k !== 'done');
      return `<button type="button" class="bkv wg ${g.col}" data-b="${g.k}" aria-expanded="${g === on}" aria-label="${g.b}, ${g.a}${n ? `, ${n} of ${g.L.length} done` : ''}"><small>${g.a}</small><b>${g.b}</b>${svg('120 84', g.d, 'doo')}${n ? `<i class="rib">${n}/${g.L.length}</i>` : ''}${now ? '<i class="wkt">Today</i>' : wk ? '<i class="wkt">This week</i>' : ''}</button>`;
    }).join('')}${on ? `<section class="pan hw ${on.col}" aria-label="${on.b}, ${on.a}">${on.L.map(on.row || hwRow).join('')}</section>` : ''}</div>`;
  }
  /* 🎤 Speaking (cô 28/12): 15 đề Forecast + Core cho lớp sắp thi. Mở thêm lớp = thêm mã lớp vào SPEAK_CLASSES */
  const SPEAK_CLASSES = ['IE701', 'IE603', 'IEO602', 'IE503'], SPEAK_PART = ['IEO602', 'IE503']; // SPEAK_PART: luyện từng Part, mỗi Part cũng nộp cho cô (js/speaking.js PART_CLASSES)
  const canSpeak = () => inCls(SPEAK_CLASSES);
  // cô 29/12: 3 bìa, mỗi bìa 5 đề, bấm bìa → ô Test có sẵn Full test + P1–P3 (chia theo số, không theo chủ đề, để không lộ câu Part 2)
  function sTile(t) {
    const st = state(t.id, 'S', 'full'), k = !st ? 'new' : st.phase === 'done' ? 'done' : st.startedAt ? 'work' : 'new', href = `speaking.html?t=${t.id}`;
    return `<div class="tt"><b>Test ${t.n}</b><div class="ex"><a class="fu ${k}" href="${href}">${{ new: 'Full test', work: 'Continue', done: '✓ Submitted' }[k]}</a>` + [1, 2, 3].map(p => {
      const q = state(t.id, 'S', 'p' + p), d = q && (q.phase === 'done' || q.phase === 'review' && !inCls(SPEAK_PART));
      return `<a class="pn ${d ? 'done' : 'new'}" href="${href}&m=p${p}" aria-label="Test ${t.n} Part ${p}">${d ? '✓ ' : ''}P${p}</a>`;
    }).join('') + '</div></div>';
  }
  function sShelf() {
    const A = window.SPEAKING || [], o = [];
    for (let i = 0; i * 5 < A.length; i++) {
      const L = A.slice(i * 5, i * 5 + 5), k = 101 + i, on = openBook === k, r = `${L[0].n}–${L[L.length - 1].n}`, col = 'b' + [17, 18, 20, 16, 19, 21][i % 6];
      const done = L.filter(t => (state(t.id, 'S', 'full') || {}).phase === 'done').length;
      o.push(`<button type="button" class="bkv sp ${col}" data-b="${k}" aria-expanded="${on}" aria-label="Speaking tests ${r}${done ? `, ${done} of ${L.length} done` : ''}"><small>Test</small><b>${r}</b>${svg('120 84', DSP[i % 3], 'doo')}${done ? `<i class="rib" title="${done}/${L.length} done">${done}/${L.length}</i>` : ''}</button>` +
        (on ? `<section class="pan sp ${col}" aria-label="Speaking tests ${r}">${L.map(sTile).join('')}</section>` : ''));
    }
    return `<div class="shelf">${o.join('')}</div>`;
  }
  const SEG = () => `<div class="seg" id="skill">${['L', 'W'].concat(canSpeak() ? ['S'] : []).map(k => `<button type="button" data-k="${k}" class="${skill === k ? 'on' : ''}">${{ L: ic('B') + 'Listening + Reading', W: ic('W') + 'Writing', S: ic('S') + 'Speaking' }[k]}</button>`).join('')}</div>`;
  function testsView() {
    if (skill === 'S' && !canSpeak()) skill = 'L';
    if (skill === 'S') return `<div class="tool">${SEG()}</div>${sShelf()}
      <p class="note how">Forecast Q1 2027 · ${inCls(SPEAK_PART) ? 'Practise one part at a time, then press Submit.' : 'Your full test goes to your teacher.'}</p>`;
    if (skill === 'W') return `<div class="tool">${SEG()}</div>${wShelf()}`;
    const cat = visCat();
    if (!cat.length) return '<p class="empty">No tests yet.</p>';
    const books = [...new Set(cat.map(t => t.book))].sort((a, b) => b - a);
    return `<div class="tool">${SEG()}</div>${dictRow()}<div class="shelf${books.length === 7 ? ' s7' : ''}">${books.map(b => bookCard(b, cat.filter(t => t.book === b).sort((x, y) => x.test - y.test))).join('')}</div>`;
  }
  function hero() {
    const H = MT.get(MT.HIST) || [], cat = visCat();
    const best = s => { const b = H.filter(e => e.s === s && e.m === 'full' && e.b1 != null).map(e => Math.max(e.b1, e.b2 || 0)); return b.length ? MT.bandTxt(Math.max(...b)) : '–'; };
    const done = new Set(H.filter(e => e.m === 'full').map(e => e.id + e.s)).size, total = cat.reduce((a, t) => a + (t.L ? 1 : 0) + (t.R ? 1 : 0), 0);
    const me = MT.YA() && MT.YA().me(), nm = me && me.name;
    let cont = null; const wk = assigned().some(g => g.left);
    if (!wk) cat.some(t => ['L', 'R'].some(s => { if (!t[s]) return false; const st = status(t.id, s, 'full'); if (st.k === 'work' || st.k === 'fix') { cont = { t, s, st }; return true; } return false; }));
    $('#hero').innerHTML = `<div class="ht"><h2>Hi${nm ? ', ' + MT.esc(nm) : ''}!</h2>${cont || wk ? '' : '<p>Pick a book.</p>'}
      ${cont ? `<a class="cont" href="test.html?t=${cont.t.id}&s=${cont.s}&m=full">▶ ${cont.st.btn}: Cam ${cont.t.book} Test ${cont.t.test} ${cont.s === 'L' ? 'Listening' : 'Reading'}</a>` : ''}${window.PUSH ? PUSH.btn() : ''}</div>
      ${svg('248 108', DESK, 'desk')}
      ${done ? `<div class="hs">${[['done', `${done}<small>/${total}</small>`], ['Listening', best('L')], ['Reading', best('R')]].filter(x => x[1] !== '–').map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>` : ''}`;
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
    $('#week').innerHTML = tab === 'tests' ? weekCard() + markCard() : ''; hero();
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
    const c = e.target.closest('[data-b]');
    if (c) {
      const b = +c.dataset.b; openBook = openBook === b ? 0 : b; openRow = ''; sessionStorage.setItem('ielts-mt-open', openBook || '');
      $('#view').innerHTML = testsView(); $(`[data-b="${b}"]`).focus({ preventScroll: true });
      const p = $('.pan'); if (p) { p.classList.add('in'); const y = p.getBoundingClientRect(); if (y.bottom > innerHeight) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }
  };
  async function boot() {
    const YA = MT.YA();
    if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    who(); render(); loadGiao(); CHAM.load().then(render); MOCKW.load().then(render); MOCKL.load().then(render); if (window.PUSH) PUSH.check();
    // cô 30/12: cô đổi lớp cho em → yumi-auth tải lớp mới sau khi trang đã vẽ; thấy đổi thì vẽ lại, em không phải đăng nhập lại
    const cls = () => String((YA && YA.me() || {}).cls || ''); let c = cls(), n = 0;
    const t = setInterval(() => { if (cls() && cls() !== c) { c = cls(); who(); render(); } if (++n >= 20) clearInterval(t); }, 1000);
  }
  window.addEventListener('pageshow', e => { render(); if (e.persisted) loadGiao(); }); // back from a test → fresh status
  boot().then(() => setTimeout(() => document.body.classList.add('drawn'), 1800)); // nét vẽ chỉ chạy 1 lần lúc mở trang
})();
