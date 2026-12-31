// IELTS Mock Tests – Speaking (28/12/2026): giám khảo hỏi bằng giọng nói, em thu âm từng câu, nộp 3 file mp3 (Part 1, 2, 3) cho cô.
// Đề: js/speaking-data.js (tạo bởi _src/speaking/build.cjs). Bản thu từng câu nằm trong IndexedDB của máy → tải lại trang vẫn còn.
(function () {
  'use strict';
  const $ = s => document.querySelector(s), P = new URLSearchParams(location.search), esc = MT.esc;
  const T = (window.SPEAKING || []).find(x => x.id === P.get('t')) || (window.SPEAKING || [])[0], card = $('#card');
  if (!T) { card.innerHTML = '<p>Test not found. <a href="./">All tests</a></p>'; return; }
  const M = /^p[123]$/.test(P.get('m')) ? P.get('m') : 'full', KEY = MT.key(T.id, 'S', M), MAX = { 1: 60, 2: 120, 3: 90 }, PREP = 60;
  const FAST = +P.get('fast') || 1; // chỉ để kiểm tra trang: đồng hồ chạy nhanh hơn
  const fresh = () => ({ i: 0, phase: 'work', md: null, job: null, startedAt: null, el: 0, leaves: 0, st: {}, at: null, sent: false, notes: '' });
  let S = MT.get(KEY) || fresh();
  const save = () => MT.set(KEY, S);
  /* Lớp luyện từng Part ở nhà (cô 31/12): P1, P2, P3 cũng nộp cho cô. Lớp sắp thi chỉ nộp full test. AI vẫn chỉ chấm full test. */
  const PART_CLASSES = ['IEO602', 'IE503'];
  const canSub = () => { if (M === 'full' || MT.tester()) return true; const m = MT.YA() && MT.YA().me(); return !!m && PART_CLASSES.includes(String(m.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); };
  const hasWork = T.p1.some(x => x.st) && (M === 'full' || M === 'p1');

  /* ---------- AI chấm (máy chủ riêng apps-script/speaking-ai). '' = tắt. Ai được chấm, có hiện điểm hay không: máy chủ quyết (USERS, SHOW) */
  const AI_URL = P.get('ai') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? P.get('ai') : 'https://script.google.com/macros/s/AKfycby_8qCFDFRZUjx9wDAph2VCV7bqVGi89v9OxARrZz7_h0vu7WblRR2QMlDwg6-lH2dr/exec';

  /* ---------- các bước của bài thi */
  function steps() {
    const out = [];
    if (M === 'full' || M === 'p1') T.p1.forEach(t => (t.qs || t[S.job || 'st']).forEach(q => out.push({ p: 1, q: q[0], a: q[1], kw: t.kw, tp: t.tp })));
    if (M === 'full' || M === 'p2') out.push({ p: 2, q: T.p2.t, a: T.v.card });
    if (M === 'full' || M === 'p3') T.p3.forEach(q => out.push({ p: 3, q: q[0], a: q[1], fn: q[2], fr: q[3], kw: q[4] }));
    const c = {}; out.forEach(s => { c[s.p] = (c[s.p] || 0) + 1; s.n = c[s.p]; }); out.forEach(s => { s.of = c[s.p]; });
    return out;
  }
  let ST = steps();

  /* ---------- bản thu trong máy */
  const dbp = new Promise(r => { try { const o = indexedDB.open('ielts-spk', 1); o.onupgradeneeded = () => o.result.createObjectStore('c'); o.onsuccess = () => r(o.result); o.onerror = () => r(null); } catch (_) { r(null); } });
  const mem = {}, uid = () => { const m = MT.YA() && MT.YA().me(); return (m && m.user) || 'guest'; }, ck = i => `${uid()}|${T.id}|${M}|${i}`;
  const tx = async (mode, f) => { const db = await dbp; if (!db) return null; return new Promise(r => { try { const t = db.transaction('c', mode), q = f(t.objectStore('c')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => r(null); } catch (_) { r(null); } }); };
  const putClip = (i, c) => { mem[i] = c; return tx('readwrite', s => s.put(c, ck(i))); };
  const getClip = async i => mem[i] || (mem[i] = (await tx('readonly', s => s.get(ck(i)))) || undefined);
  const wipe = async () => { for (let i = 0; i < 30; i++) { delete mem[i]; await tx('readwrite', s => s.delete(ck(i))); } };

  /* ---------- micro */
  let stream = null, actx = null, an = null, mr = null, chunks = [], recAt = 0, recSec = 0;
  const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  async function openMic() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state !== 'running') actx.resume().catch(() => {});
    if (stream && stream.getAudioTracks().some(t => t.readyState === 'live')) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    an = actx.createAnalyser(); an.fftSize = 1024; actx.createMediaStreamSource(stream).connect(an);
  }
  const closeMic = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
  function level() { if (!an) return 0; const b = new Uint8Array(an.fftSize); an.getByteTimeDomainData(b); let s = 0; for (const x of b) s += (x - 128) * (x - 128); return Math.min(1, Math.sqrt(s / b.length) / 28); }
  function startRec() {
    const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x));
    mr = new MediaRecorder(stream, mt ? { mimeType: mt, audioBitsPerSecond: 48000 } : {}); chunks = [];
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.start(1000); recAt = performance.now();
  }
  const stopRec = () => new Promise(r => {
    const m = mr, ch = chunks; recSec = (performance.now() - recAt) / 1000; mr = null; if (!m) return r(null);
    const fin = () => r(new Blob(ch, { type: m.mimeType || (ch[0] && ch[0].type) || 'audio/webm' }));
    if (m.state === 'inactive') return fin(); m.onstop = fin; m.stop();
  });

  /* ---------- nén mp3 + đo chỗ im lặng */
  let wk = null, jid = 0; const jobs = {};
  function encode(pcm, rate) {
    if (!wk) { wk = new Worker('js/mp3-worker.js?v=1'); wk.onmessage = e => { const j = jobs[e.data.id]; delete jobs[e.data.id]; if (j) e.data.err ? j[1](new Error(e.data.err)) : j[0](e.data.mp3); }; wk.onerror = () => { Object.keys(jobs).forEach(k => { jobs[k][1](new Error('worker')); delete jobs[k]; }); wk = null; }; }
    return new Promise((a, b) => { const id = ++jid; jobs[id] = [a, b]; wk.postMessage({ id, pcm, rate }, [pcm.buffer]); });
  }
  function to16k(buf) { // gộp 1 kênh, 16 kHz (trung bình từng cụm mẫu)
    const n = buf.numberOfChannels, L = buf.length, r = buf.sampleRate / 16000, out = new Float32Array(Math.floor(L / r)), ch = []; for (let c = 0; c < n; c++) ch.push(buf.getChannelData(c));
    for (let i = 0; i < out.length; i++) { const a = Math.floor(i * r), b = Math.max(a + 1, Math.min(L, Math.floor((i + 1) * r))); let s = 0; for (let j = a; j < b; j++) for (let c = 0; c < n; c++) s += ch[c][j]; out[i] = s / ((b - a) * n); }
    return out;
  }
  function measure(p) { // khung 30ms: tổng giây có tiếng, số quãng im ≥ 2 giây ở GIỮA câu, chờ bao lâu mới nói
    const F = 480, e = []; for (let i = 0; i + F <= p.length; i += F) { let s = 0; for (let j = i; j < i + F; j++) s += p[j] * p[j]; e.push(Math.sqrt(s / F)); }
    if (!e.length) return { say: 0, gaps: 0, lead: 0 };
    const so = e.slice().sort((a, b) => a - b), lo = so[Math.floor(so.length * 0.1)], hi = so[Math.floor(so.length * 0.95)], th = Math.max(0.006, lo * 2.2, lo + (hi - lo) * 0.12), v = e.map(x => x > th);
    const on = v.reduce((a, b) => a + b, 0) * 0.03; if (on < 0.4) return { say: 0, gaps: 0, lead: 0 };
    const a = v.indexOf(true), z = v.lastIndexOf(true); let g = 0, run = 0; for (let i = a; i <= z; i++) { if (v[i]) { if (run * 0.03 >= 2) g++; run = 0; } else run++; }
    return { say: Math.round((z - a) * 0.03), gaps: g, lead: Math.round(a * 0.3) / 10 };
  }
  async function process(i, blob, sec) {
    let c, st;
    try {
      const ab = await blob.arrayBuffer(), buf = await new Promise((a, b) => { const p = actx.decodeAudioData(ab, a, b); if (p && p.catch) p.catch(b); });
      const pcm = to16k(buf); st = measure(pcm); st.dur = Math.round(buf.duration * 10) / 10; c = { mp3: await encode(pcm, 16000), dur: st.dur };
    } catch (_) { c = { raw: blob, mime: (blob && blob.type) || 'audio/webm', dur: sec }; st = { dur: Math.round(sec), say: null }; } // máy không nén được → giữ file gốc
    await putClip(i, c); S.st[i] = Object.assign(S.st[i] || {}, st); save();
  }
  const pend = new Set(); const later = pr => { pend.add(pr); pr.finally(() => pend.delete(pr)); };

  /* ---------- giọng giám khảo */
  const au = new Audio(); let auEnd = null;
  function play(k) { return new Promise(r => { auEnd = () => { au.onended = au.onerror = null; auEnd = null; r(); }; au.onended = au.onerror = auEnd; au.src = `audio/spk/${k}.mp3`; au.play().catch(() => { if (auEnd) auEnd(); }); }); }
  const hush = () => { au.pause(); if (auEnd) auEnd(); };

  /* ---------- hộp thoại */
  function modal(html, btns) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox"><div class="mmsg">${html}</div><div class="mbtns">${btns.map((b, i) => `<button type="button" class="btn ${b[1]}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
    m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.remove(); const f = btns[+b.dataset.i][2]; if (f) f(); }; document.body.appendChild(m);
  }
  function toast(t) { document.querySelectorAll('.stoast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'stoast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 4000); }
  const mmss = s => MT.fmt(Math.floor(s));
  function bar() {
    const ps = [...new Set(ST.map(s => s.p))], cur = ST[S.i];
    $('#stp').innerHTML = ps.map(p => { const on = S.phase === 'work' && cur && cur.p === p, ok = S.phase !== 'work' || (cur && cur.p > p); return `<span class="${on ? 'on' : ok ? 'ok' : ''}">${ok ? '✓ ' : ''}Part ${p}${on && cur.of > 1 ? ` · ${cur.n}/${cur.of}` : ''}</span>`; }).join('');
  }
  function hint(s) {
    if (s.p === 1) return `<div class="hintb"><b>💡 Core – ${esc(s.tp)}:</b> ${esc(s.kw)}</div>`;
    if (s.p === 2) return `<div class="hintb"><b>💡 Core ${esc(T.p2.core)}</b><ul>${T.p2.notes.map(x => `<li><b>${esc(x[0])}</b> ${esc(x[1])}</li>`).join('')}</ul>${T.p2.tw ? `<p><b>For this card:</b> ${esc(T.p2.tw)}</p>` : ''}</div>`;
    return `<div class="hintb"><b>💡 ${esc(s.fn)}</b><ul>${s.fr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${s.kw ? `<p><b>Ideas:</b> ${esc(s.kw)}</p>` : ''}</div>`;
  }
  const cue = () => `<div class="cue"><b>${esc(T.p2.t)}</b>You should say:<ul>${T.p2.say.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;

  /* ---------- 1. chọn chế độ + thử micro */
  function intro() {
    bar();
    if (!canRec()) { card.innerHTML = '<h2>🎤 This browser cannot record</h2><p>Em mở trang này bằng <b>Chrome</b> (Android, máy tính) hoặc <b>Safari</b> (iPhone, iPad) nhé.</p>'; return; }
    if (S.md && S.i > 0) { card.innerHTML = `<h2>Welcome back</h2><p>Em đang làm dở ở Part ${ST[S.i] ? ST[S.i].p : 3}. Các câu đã nói vẫn còn.</p><div class="sbt"><button type="button" class="btn green big" id="go">Continue ▶</button><button type="button" class="btn ghost" id="re">Start again</button></div>`; $('#go').onclick = () => mic(true); $('#re').onclick = () => modal('Xóa các câu đã nói và làm lại từ đầu?', [['Không', 'ghost', null], ['Làm lại', 'green', restart]]); return; }
    const time = { full: '11–14 minutes', p1: '4–5 minutes', p2: '3–4 minutes', p3: '4–5 minutes' }[M];
    card.innerHTML = `<h2>Speaking Test ${T.n}${M === 'full' ? '' : ' · Part ' + M[1]}</h2><p class="soft">${time} · em cần chỗ yên tĩnh và tai nghe (nếu có)</p>
      ${hasWork ? '<p><b>Em đang:</b> <label><input type="radio" name="jb" value="st" checked> đi học</label> &nbsp; <label><input type="radio" name="jb" value="wk"> đi làm</label></p>' : ''}
      <div class="cm"><button type="button" data-m="coach"><i>💡</i><b>Luyện có gợi ý Core</b><span>Thấy câu hỏi, mở được gợi ý Core, được nói lại câu vừa rồi.</span></button>
      <button type="button" data-m="real"><i>🤫</i><b>Thi thật</b><span>Chỉ nghe câu hỏi như phòng thi, không gợi ý, mỗi câu nói 1 lần.</span></button></div>`;
    card.querySelector('.cm').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.md = b.dataset.m; const j = card.querySelector('[name=jb]:checked'); S.job = j ? j.value : 'st'; ST = steps(); save(); mic(false); };
    if (MT.tester()) allQs();
  }
  /* 👁 tester (cô 30/12): mọi câu của đề + gợi ý trên 1 trang, bấm 🔊 nghe từng câu */
  function allQs() {
    const row = (q, k, h) => `<li style="margin:.35rem 0"><button type="button" class="btn ghost" data-pl="${esc(k)}" aria-label="Listen" style="padding:.15rem .6rem">🔊</button> ${esc(q)}${h || ''}</li>`;
    let o = ''; if (M === 'full' || M === 'p1') o += '<h3>Part 1</h3>' + T.p1.map(t => `<p><b>${esc(t.tp)}</b></p>` + (t.qs ? `<ol>${t.qs.map(q => row(q[0], q[1])).join('')}</ol>` : [['st', 'đi học'], ['wk', 'đi làm']].map(j => `<p>${j[1]}</p><ol>${(t[j[0]] || []).map(q => row(q[0], q[1])).join('')}</ol>`).join('')) + hint({ p: 1, tp: t.tp, kw: t.kw })).join('');
    if (M === 'full' || M === 'p2') o += '<h3>Part 2</h3>' + cue() + hint({ p: 2 });
    if (M === 'full' || M === 'p3') o += '<h3>Part 3</h3><ol>' + T.p3.map(q => row(q[0], q[1], hint({ p: 3, fn: q[2], fr: q[3], kw: q[4] }))).join('') + '</ol>';
    const d = document.createElement('div'); d.id = 'tAll'; d.style.cssText = 'text-align:left;margin-top:1.4rem;border-top:2px solid #d8def0'; d.innerHTML = `<h2>👁 All questions</h2>${o}`; card.appendChild(d);
    d.onclick = e => { const b = e.target.closest('[data-pl]'); if (b) { hush(); play(b.dataset.pl); } };
  }
  async function mic(resume) {
    card.innerHTML = '<h2>🎤 Turn on your microphone</h2><p>Bấm <b>Allow / Cho phép</b> khi máy hỏi.</p>';
    try { await openMic(); } catch (_) {
      card.innerHTML = '<h2>🎤 We cannot use your microphone</h2><p>Em bấm vào biểu tượng ổ khóa cạnh địa chỉ trang → <b>Micro → Cho phép</b>, rồi thử lại.</p><div class="sbt"><button type="button" class="btn green" id="tr">Try again</button></div>'; $('#tr').onclick = () => mic(resume); return;
    }
    if (resume) return run();
    card.innerHTML = '<h2>Check your microphone</h2><p>Say: <b>“Hello, I am ready for my speaking test.”</b></p><div class="mic rec" id="mic"><i>🎤</i><span id="mt">4</span></div><p class="soft" id="mm">Đang thu thử 4 giây…</p><div class="sbt" id="mb"></div>';
    let peak = 0; startRec(); const t0 = performance.now(); const my = card.querySelector('#mic');
    await new Promise(r => { const f = () => { const l = level(), left = 4 - (performance.now() - t0) / 1000 * FAST; peak = Math.max(peak, l); my.style.setProperty('--lv', l); $('#mt').textContent = Math.max(0, Math.ceil(left)); left > 0 ? setTimeout(f, 60) : r(); }; f(); });
    const b = await stopRec(), url = URL.createObjectURL(b); my.className = 'mic'; my.style.setProperty('--lv', 0); $('#mt').textContent = '';
    $('#mm').innerHTML = peak > 0.08 ? '✅ Máy đã nghe thấy em. Bấm nghe lại cho chắc.' : '<span class="warn">Chưa nghe thấy tiếng em.</span> Nói to hơn hoặc kiểm tra micro.';
    $('#mb').innerHTML = '<button type="button" class="btn ghost" id="ml">▶ Listen</button><button type="button" class="btn ghost" id="ma">↺ Try again</button><button type="button" class="btn green" id="ms">Start the test ▶</button>';
    $('#ml').onclick = () => { au.onended = au.onerror = null; au.src = url; au.play().catch(() => {}); }; $('#ma').onclick = () => { au.pause(); mic(false); };
    $('#ms').onclick = () => { au.pause(); URL.revokeObjectURL(url); S.startedAt = S.startedAt || Date.now(); save(); run(); };
  }

  /* ---------- 2. hỏi – trả lời */
  let live = 0, tick = 0; // live = mã của bước đang chạy (bước cũ tự dừng)
  function run() {
    clearInterval(tick); bar(); const s = ST[S.i]; if (!s) return finish();
    window.scrollTo(0, 0); s.p === 2 ? part2(s) : ask(s);
  }
  async function next(i, sec) {
    clearInterval(tick); live++; const b = await stopRec(); if (b) later(process(i, b, sec == null ? recSec : sec)); S.i = i + 1; save(); run();
  }
  function count(max, onEnd, warnAt) {
    const m = $('#mic'), t = $('#mt'), t0 = performance.now(), id = live;
    clearInterval(tick); tick = setInterval(() => { if (id !== live) return clearInterval(tick); const el = (performance.now() - t0) / 1000 * FAST; m.style.setProperty('--lv', m.classList.contains('rec') ? level() : 0); t.textContent = warnAt ? mmss(Math.max(0, Math.ceil(max - el))) : mmss(el); if (el >= max) { clearInterval(tick); onEnd(); } }, 100);
  }
  function lost() { return !stream || !stream.getAudioTracks().some(t => t.readyState === 'live'); }
  async function begin(i) { // mở lại micro nếu máy vừa ngắt (cuộc gọi tới, khóa màn hình)
    if (lost()) { try { await openMic(); } catch (_) { mic(true); return false; } }
    if (actx.state !== 'running') actx.resume().catch(() => {});
    startRec(); return S.i === i;
  }
  async function ask(s) {
    const id = ++live, i = S.i, coach = S.md === 'coach';
    card.innerHTML = `<p class="who2" id="w">🔊 The examiner is speaking…</p><p class="sq" id="q">${coach ? esc(s.q) : '🎧 Listen to the question'}</p>
      <div class="mic" id="mic"><i>🔊</i><span id="mt"></span></div>
      <div class="sbt" id="b" hidden><button type="button" class="btn ghost" id="rp">🔁 Repeat the question</button>${coach ? '<button type="button" class="btn ghost" id="ag">↺ Say it again</button>' : '<button type="button" class="btn ghost" id="sh">👁 Show the question</button>'}<button type="button" class="btn green big" id="nx">I’ve finished ▶</button></div>
      ${coach ? '<div class="sbt"><button type="button" class="btn ghost" id="hb">💡 Core hint</button></div><div id="hx"></div>' : ''}`;
    const inf = S.st[i] = {}; save();
    if (coach) $('#hb').onclick = () => { const o = $('#hx'); o.innerHTML = o.innerHTML ? '' : hint(s); if (o.innerHTML) { inf.h = 1; save(); } };
    const talk = async () => { if (!await begin(i) || id !== live) return; $('#mic').className = 'mic rec'; $('#mic i').textContent = '🎤'; $('#w').textContent = '🎤 Your turn – speak now'; if ($('#sh')) $('#q').textContent = 'Answer the question'; $('#b').hidden = false; count(MAX[s.p], () => { toast('Time for this answer is up.'); next(i); }); };
    await play(s.a); if (id !== live) return; await talk(); if (id !== live) return;
    $('#nx').onclick = () => { if (!mr) return; if ((performance.now() - recAt) / 1000 * FAST < 2) { toast('Em nói câu trả lời trước đã nhé.'); return; } next(i); };
    const redo = async cnt => { if (!mr) return; clearInterval(tick); await stopRec(); inf[cnt] = (inf[cnt] || 0) + 1; save(); if (id !== live) return; $('#b').hidden = true; if (cnt === 'rp') { $('#mic').className = 'mic'; $('#mic i').textContent = '🔊'; $('#mt').textContent = ''; $('#w').textContent = '🔊 The examiner is speaking…'; await play(s.a); if (id !== live) return; } await talk(); };
    $('#rp').onclick = () => { if ((performance.now() - recAt) / 1000 * FAST > 8 && !coach) { toast('Chỉ hỏi lại được lúc chưa trả lời.'); return; } redo('rp'); };
    if (coach) $('#ag').onclick = () => redo('ag'); else $('#sh').onclick = () => { $('#q').textContent = s.q; $('#sh').remove(); inf.sh = 1; save(); };
  }
  async function part2(s) {
    const id = ++live, i = S.i, coach = S.md === 'coach', inf = S.st[i] = {}; save();
    card.innerHTML = `<p class="who2" id="w">🔊 The examiner is speaking…</p>${cue()}<div class="mic" id="mic"><i>🔊</i><span id="mt"></span></div>
      <textarea class="notes" id="nt" placeholder="Your notes (1 minute)…" spellcheck="false">${esc(S.notes)}</textarea>
      <div class="sbt" id="b"></div>${coach ? '<div class="sbt"><button type="button" class="btn ghost" id="hb">💡 Core hint</button></div><div id="hx"></div>' : ''}`;
    $('#nt').oninput = e => { S.notes = e.target.value; save(); };
    if (coach) $('#hb').onclick = () => { const o = $('#hx'); o.innerHTML = o.innerHTML ? '' : hint(s); if (o.innerHTML) { inf.h = 1; save(); } };
    await play(s.a); if (id !== live) return;
    $('#w').textContent = '✏️ Prepare – make short notes'; $('#mic').className = 'mic prep'; $('#mic i').textContent = '⏳'; $('#b').innerHTML = '<button type="button" class="btn green big" id="nw">I’m ready – start speaking ▶</button>';
    let gone = false; const speak = async () => {
      if (gone || id !== live) return; gone = true; clearInterval(tick); $('#b').innerHTML = ''; $('#w').textContent = '🔊 The examiner is speaking…'; await play(T.v.go); if (id !== live || !await begin(i) || id !== live) return;
      $('#w').textContent = '🎤 Speak for 1–2 minutes'; $('#mic').className = 'mic rec'; $('#mic i').textContent = '🎤';
      $('#b').innerHTML = `${coach ? '<button type="button" class="btn ghost" id="ag">↺ Say it again</button>' : ''}<button type="button" class="btn green big" id="nx">I’ve finished ▶</button>`;
      count(MAX[2], () => { toast('Two minutes are up. Well done!'); next(i); });
      $('#nx').onclick = () => { if (!mr) return; const t = (performance.now() - recAt) / 1000 * FAST; if (t < 60) modal(`Em mới nói ${Math.round(t)} giây.<small>Part 2 nên nói đủ 1–2 phút. Bài vẫn đang thu.</small>`, [['Nói tiếp', 'green', null], ['Dừng ở đây', 'ghost', () => { if (id === live) next(i); }]]); else next(i); };
      if (coach) $('#ag').onclick = async () => { if (!mr) return; clearInterval(tick); await stopRec(); inf.ag = (inf.ag || 0) + 1; save(); if (id === live) { gone = false; speak(); } };
    };
    $('#nw').onclick = speak; count(PREP, speak, true);
  }

  /* ---------- 3. nghe lại + nộp */
  async function finish() {
    clearInterval(tick); live++; S.phase = 'review'; save(); bar(); closeMic();
    card.innerHTML = '<h2>Saving your answers…</h2><p class="soft">Đang lưu bản thu, em chờ vài giây.</p>'; if (M !== 'p1' && M !== 'p2') play(T.v.end);
    while (pend.size) await Promise.all([...pend]); review();
  }
  const quiet = () => ST.map((s, i) => i).filter(i => S.st[i] && S.st[i].say === 0);
  async function review() {
    bar(); const done = S.phase === 'done', q = quiet(), has = await Promise.all(ST.map((_, i) => getClip(i)));
    const sub = canSub(), head = !sub ? '<p class="done2">✅ Practice finished. Bấm ▶ nghe lại, rồi mở 💡 để so với Core.</p>'
      : done ? (S.sent || P.has('nosend') ? '<p class="done2">✅ Submitted. Your teacher will listen and give you feedback.</p>' : '<p class="done2 wait">⏳ Sending your recording to your teacher… Em đừng đóng trang nhé.</p>')
        : `<p>Em nghe lại rồi bấm nộp cho cô.</p>${q.length ? `<p class="warn">Có ${q.length} câu máy chưa nghe thấy tiếng em.</p>` : ''}`;
    let html = `<h2>${done || !sub ? 'Your answers' : 'You’ve finished! 🎉'}</h2>${head}<div class="sbt">${!done && sub ? '<button type="button" class="btn green big" id="sb">Submit ➤</button>' : ''}<button type="button" class="btn ghost" id="ra">🔄 Do it again</button></div><div id="aibox"></div><div class="rv">`, lp = 0;
    ST.forEach((s, i) => {
      if (s.p !== lp) { lp = s.p; html += `<h3>Part ${s.p}</h3>`; } const x = S.st[i] || {};
      html += `<div class="ra"><button type="button" data-i="${i}" ${has[i] ? '' : 'disabled title="The recording is on the device you used"'} aria-label="Listen to this answer">▶</button><p><b>${esc(s.q)}</b><br><span class="soft">${x.say === 0 ? '<span class="warn">No voice heard</span>' : mmss(x.say || x.dur || 0) + (x.gaps ? ` · ${x.gaps} long pause${x.gaps > 1 ? 's' : ''}` : '')}</span></p><details><summary>💡 Core</summary>${hint(s)}</details></div>`;
    });
    card.innerHTML = html + '</div>'; aiUi();
    if ($('#sb')) $('#sb').onclick = () => modal(`Em chắc chắn muốn nộp bài chưa?${q.length ? `<small>⚠️ ${q.length} câu chưa nghe thấy tiếng em.</small>` : ''}<small>Nộp xong vẫn làm lại được.</small>`, [['Chưa', 'ghost', null], ['Nộp bài', 'green', () => { S.phase = 'done'; S.at = Date.now(); S.sid = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); save(); review(); send().then(aiGo); }]]);
    $('#ra').onclick = () => { if (done && !S.sent && !P.has('nosend')) { toast('Wait – your recording is still being sent.'); return; } modal(`Em muốn làm lại từ đầu?<small>${done ? 'Bài đã nộp cô vẫn giữ.' : sub ? 'Bản thu này chưa nộp, sẽ bị xóa.' : 'Bản thu cũ sẽ bị xóa.'}</small>`, [['Không', 'ghost', null], ['Làm lại', 'green', restart]]); };
    card.querySelectorAll('.ra>button').forEach(b => { b.onclick = async () => {
      const on = b.classList.contains('on'); card.querySelectorAll('.ra>button').forEach(x => { x.classList.remove('on'); x.textContent = '▶'; }); au.pause(); if (on) return;
      const c = await getClip(+b.dataset.i); if (!c) return; if (au._u) URL.revokeObjectURL(au._u); au._u = URL.createObjectURL(c.raw || new Blob([c.mp3], { type: 'audio/mpeg' })); au.src = au._u;
      b.classList.add('on'); b.textContent = '⏸'; au.onended = au.onerror = () => { b.classList.remove('on'); b.textContent = '▶'; }; au.play().catch(() => {});
    }; });
  }
  async function restart() { hush(); live++; clearInterval(tick); if (mr) await stopRec(); const redo = (S.redo || 0) + (S.sent ? 1 : 0); await wipe(); S = fresh(); if (redo) S.redo = redo; ST = steps(); save(); sendState = ''; sendUi(); intro(); }

  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  async function files() { // mỗi Part 1 file mp3; câu không nén được thì gửi file riêng
    const out = [];
    for (const p of [1, 2, 3]) {
      const ix = ST.map((s, i) => i).filter(i => ST[i].p === p), cs = await Promise.all(ix.map(getClip)), mp = cs.filter(c => c && c.mp3);
      if (mp.length) { const u = new Uint8Array(mp.reduce((a, c) => a + c.mp3.byteLength, 0)); let o = 0; mp.forEach(c => { u.set(new Uint8Array(c.mp3), o); o += c.mp3.byteLength; }); out.push({ code: 'Part' + p, label: `Part ${p}`, mime: 'audio/mpeg', ext: 'mp3', dur: mp.reduce((a, c) => a + c.dur + 0.5, 0), b64: b64(u) }); }
      for (let k = 0; k < cs.length; k++) if (cs[k] && cs[k].raw) out.push({ code: `P${p}Q${k + 1}`, label: `Part ${p} – câu ${k + 1}`, mime: cs[k].mime, ext: /mp4/.test(cs[k].mime) ? 'm4a' : 'webm', dur: cs[k].dur, b64: b64(new Uint8Array(await cs[k].raw.arrayBuffer())) });
    }
    return out.slice(0, 20);
  }
  async function payload() {
    const m = (MT.YA() && MT.YA().me()) || {}, au3 = await files(), at = {}; if (!au3.length) throw new Error('no recording');
    const items = ST.map((s, i) => { const x = S.st[i] || {}, a = at[s.p] || 0; at[s.p] = a + (x.dur || 0) + 0.5; return { sec: 'Part ' + s.p, n: s.n, q: s.q, ans: x.say === 0 ? '(không nghe thấy tiếng)' : `nói ${mmss(x.say || x.dur || 0)}${x.gaps ? ` · ${x.gaps} quãng im ≥ 2 giây` : ''}${x.lead >= 3 ? ` · chờ ${Math.round(x.lead)} giây mới nói` : ''}${x.rp ? ' · nghe lại câu hỏi' : ''}${x.ag ? ` · nói lại ${x.ag} lần` : ''}${x.h ? ' · mở gợi ý Core' : ''}${x.sh ? ' · mở chữ câu hỏi' : ''}`, correct: `phút ${mmss(a)} trong file Part ${s.p}`, ok: null }; });
    return { app: 'btvn', unit: M === 'full' ? 'IELTS Mock' : 'IELTS Speaking', title: `${M === 'full' ? `IELTS Mock – Speaking Test ${T.n}` : `IELTS Speaking – Test ${T.n} · Part ${M[1]} (luyện)`}${S.redo ? ` – LÀM LẠI lần ${S.redo + 1}` : ''}`, name: m.name || '', cls: m.cls || '', attempt: 1, canRetry: false,
      startedAt: S.startedAt ? new Date(S.startedAt).toISOString() : null, submittedAt: new Date(S.at).toISOString(), timeTakenSec: S.el, leaves: S.leaves, score: 0, total: 0, wantsAudio: true,
      sections: [1, 2, 3].filter(p => M === 'full' || p === +M[1]).map(p => ({ id: 'Part ' + p, title: 'Part ' + p, score: 0, total: 1, pending: true })), items, audios: au3,
      extras: [{ label: '🎤 Đề', text: `Speaking Test ${T.n}${M === 'full' || M === 'p2' ? ` · Part 2: ${T.p2.t}\nCore: ${T.p2.core}` : ` · Part ${M[1]}`}\nChế độ: ${S.md === 'coach' ? 'Luyện có gợi ý Core' : 'Thi thật'}` }].concat(S.notes.trim() ? [{ label: 'Ghi chú Part 2 của em', text: S.notes.trim().slice(0, 2900) }] : []) };
  }
  let sending = false, sendState = '';
  async function post(p) {
    const YA = MT.YA(), tk = YA && YA.token(); if (tk) p.token = tk;
    const r = await fetch(MT.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) }), j = await r.json();
    if (!j.ok && j.auth && YA) { await YA.authFailed(MT.YA_OPTS); return post(p); } if (!j.ok) throw new Error(j.error || 'server error');
  }
  async function send() {
    if (sending || !canSub() || S.phase !== 'done' || S.sent || P.has('nosend')) return; sending = true; sendState = 'sending'; sendUi();
    try { await post(await payload()); S.sent = true; save(); sendState = 'ok'; } catch (e) { sendState = /no recording/.test(e.message) ? 'none' : 'err'; }
    sending = false; sendUi(); if (S.sent) review();
  }
  function sendUi() {
    const s = $('#sendst'); s.className = 'sendst' + (/err|none/.test(sendState) ? ' err' : '');
    s.innerHTML = sendState === 'sending' ? 'Sending to your teacher…' : sendState === 'none' ? 'Bản thu nằm ở máy em đã làm bài. Em mở lại trang trên máy đó để gửi.' : sendState === 'err' ? 'Not sent to your teacher <button type="button" id="resend">Send again</button>' : ''; const b = $('#resend'); if (b) b.onclick = send;
  }

  /* ---------- AI chấm: gửi 3 file mp3, hỏi lại mỗi 5 giây; đóng trang thì lần sau mở lại vẫn lấy được kết quả (S.ai.job) */
  const wait = ms => new Promise(r => setTimeout(r, ms / FAST)); let aiOn = false, aiSt = '';
  async function ai(p) {
    const YA = MT.YA(); p.token = (YA && YA.token()) || '';
    const r = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) }); return r.json();
  }
  async function aiGo() {
    if (!AI_URL || aiOn || M !== 'full' || S.phase !== 'done' || !S.sid || (S.ai && (S.ai.res || S.ai.end))) return; aiOn = true; const sid = S.sid, same = () => S.sid === sid;
    const end = why => { if (same()) { S.ai = { end: why }; save(); aiSt = ''; aiUi(); } };
    try {
      if (!(S.ai && S.ai.job)) {
        const me = await ai({ action: 'me' }).catch(() => ({})); if (!same()) return; // máy chủ AI chưa bật / đang lỗi → im lặng, bài vẫn về cô if (!me.ok || !me.on) return; if (!me.left) return end('week');
        aiSt = me.show ? 'wait' : ''; aiUi();
        const parts = [1, 2, 3].map(p => ({ p, items: ST.map((s, i) => [s, S.st[i] || {}]).filter(x => x[0].p === p).map(([s, x]) => ({ q: s.q, say: x.say || 0, gaps: x.gaps || 0 })) }));
        const audios = (await files()).filter(a => a.mime === 'audio/mpeg').map(a => ({ p: +a.code.slice(-1), b64: a.b64 }));
        let j = null; for (let k = 0; k < 4 && same(); k++) { j = await ai({ action: 'start', sid, n: T.n, parts, audios }); if (j.code !== 'busy') break; await wait(5000); }
        if (!same()) return; if (!j.ok) { if (/week|month|short|long/.test(j.code)) return end(j.code); throw new Error(j.code || j.error); } S.ai = { job: j.job }; save();
      }
      aiSt = aiSt || 'wait'; aiUi();
      for (let k = 0; k < 90 && same(); k++) {
        const j = await ai({ action: 'result', job: S.ai.job }).catch(() => ({ ok: true, state: 'wait' })); if (!same()) return;
        if (!j.ok) return end('fail'); if (j.state === 'fail') return end('fail'); if (j.state === 'done') { if (j.hidden) return end('hidden'); S.ai = { res: j.res }; save(); aiSt = ''; return aiUi(); }
        await wait(5000);
      }
      aiSt = 'late'; aiUi();
    } catch (_) { if (same()) { aiSt = 'err'; aiUi(); } } finally { aiOn = false; }
  }
  const CN = { fc: 'Fluency & coherence', lr: 'Vocabulary', gra: 'Grammar', p: 'Pronunciation' };
  function aiUi() {
    const b = $('#aibox'); if (!b) return; const a = S.ai || {}, r = a.res, f1 = x => Number(x).toFixed(1);
    const note = { wait: '🤖 AI đang nghe bài của em… khoảng 1–3 phút. Em có thể nghe lại bài trong lúc chờ.', late: '🤖 AI chấm lâu hơn bình thường. Em mở lại trang này sau 10 phút nhé.', err: '🤖 Chưa kết nối được với AI. Bài của em vẫn đã gửi cho cô. <button type="button" id="air">Try again</button>' }[aiSt]
      || { week: '🤖 Tuần này em đã dùng hết lượt AI chấm. Cô vẫn nhận được bài của em.', month: '🤖 Tháng này AI đã hết lượt chấm. Cô vẫn nhận được bài của em.', short: '🤖 Bài nói quá ngắn nên AI chưa chấm được.', long: '🤖 Bài nói quá dài nên AI chưa chấm được.', fail: '🤖 AI chưa chấm được bài này. Cô vẫn nhận được bài, em không bị trừ lượt.' }[a.end];
    if (!r) { b.innerHTML = note ? `<p class="ainote">${note}</p>` : ''; const t = $('#air'); if (t) t.onclick = () => { aiSt = ''; aiGo(); }; return; }
    if (!r.audible) { b.innerHTML = '<p class="ainote">🤖 AI không nghe rõ tiếng Anh trong bản thu, nên chưa chấm được. Em kiểm tra micro rồi làm lại nhé.</p>'; return; }
    const li = (l, f) => l.map(f).join('');
    b.innerHTML = `<div class="aib"><p class="aiband"><small>Estimated band</small><b>${r.overall ? f1(r.overall) : f1(r.lo) + '–' + f1(r.hi)}</b></p><p class="soft">AI ước lượng để em luyện tập, không phải điểm thi thật.${r.confidence === 'low' ? ' Lần này bản thu ngắn hoặc nhiều tiếng ồn nên điểm chưa chắc.' : ''}</p>
      <div class="aic">${li(['fc', 'lr', 'gra', 'p'], k => `<div><b>${CN[k]}</b><i>${Math.floor(r.show[k])}</i><span>${esc(r[k].vi)}</span></div>`)}</div>
      <p class="ainx"><b>✅ Làm tốt:</b> ${esc(r.good)}</p><p class="ainx go2"><b>🎯 Next step:</b> ${esc(r.next)}</p>
      ${r.errors.length ? `<h3>Fix these first</h3><ul class="aie">${li(r.errors, x => `<li><s>${esc(x.said)}</s> → <b>${esc(x.better)}</b><span>${esc(x.vi)}</span></li>`)}</ul>` : ''}
      ${r.pron.length ? `<h3>Pronunciation</h3><ul class="aie">${li(r.pron, x => `<li><b>${esc(x.word)}</b> <span class="in">nghe như “${esc(x.heard)}”</span><span>${esc(x.vi)}</span></li>`)}</ul>` : ''}
      ${r.upgrade.better ? `<h3>Say it better</h3><p><b>${esc(r.upgrade.question)}</b></p><p class="aiup">${esc(r.upgrade.better)}</p>` : ''}</div>`;
  }

  setInterval(() => { if (S.phase === 'work' && S.startedAt && !document.hidden && live) { S.el++; if (S.el % 10 === 0) save(); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.phase === 'work' && live) { S.leaves++; save(); } });
  addEventListener('beforeunload', e => { if (mr || pend.size || sending) { e.preventDefault(); e.returnValue = ''; } });
  async function boot() {
    $('#tTitle').textContent = `IELTS Speaking · Test ${T.n}`; document.title = `IELTS Speaking – Test ${T.n}`;
    const YA = MT.YA(); if (YA && !YA.me()) await YA.require(MT.YA_OPTS);
    if (S.phase === 'work') return intro(); await review(); if (S.phase === 'done') { if (!S.sent) await send(); aiGo(); }
  }
  // cô theo dõi trực tiếp (cô 29/12): chỉ xem, không nhắc (đang thu âm)
  if (window.LIVE) LIVE.start({ id: T.id, s: 'S', m: M, title: `Speaking Test ${T.n}`, me: () => MT.YA() && MT.YA().me(), get: () => ({ el: S.startedAt ? S.el : 0, ph: S.phase, md: S.md, cur: ST[S.i] ? ST[S.i].p : 3, act: Date.now(), aw: document.hidden, lv: S.leaves, w: S.i + '/' + ST.length }) });
  boot();
})();
