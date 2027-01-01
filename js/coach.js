// IELTS Mock Tests – lời nhắc vui + chọn chế độ (cô 27/12, sửa 28/12). Dùng chung: test.html (Reading, Listening) và writing.html.
// Thêm / sửa câu: chỉ sửa LINES ({n} = số từ Writing). Câu ngắn, giọng cô; không gợi ý đáp án.
window.COACH = (function () {
  'use strict';
  const LINES = { // câu do cô viết 28/12
    // — chưa bấm Focus (lúc vào phòng + 1 lần sau phút 5)
    focus: ['⛶ Bấm vào đây em ơi!', '⛶ Bật Focus lên em!'],
    // — Reading: kẹt 1 câu 2 phút · ngồi yên 90 giây · tô nhiều ở đề bài · đổi đáp án 3 lần
    stuck: ['🐢 Gắn cờ 🚩, chia tay câu này đi em.', '☕ Dừng lâu quá rồi, chốt đơn em ơi!', '🚦 Kẹt xe! Đi tiếp câu khác em ơi.'],
    idle: ['🧘 Lâu thế em? Chọn câu dễ nhất làm trước đã', '🦥 Ko biết làm? Bỏ qua luôn tí quay xe sau!'],
    hl: ['🖍 Bài sắp thành tranh tô màu rồi!', '🌈 Tô ít thôi em ơi! Tập trung đọc thôi.', '🔑 Từ nào cũng là từ khóa thế?'],
    chg: ['🎢 Tìm đúng dẫn chứng chưa?', '🪙 Chú ý bẫy nhá!'],
    // — Reading full: Passage 1 quá 15 phút · Passage 2 quá 25 phút
    pace1: ['⏰ Passage 1 hết giờ rồi, qua bài 2 thôi em!'],
    pace2: ['🚌 Chốt nhanh còn qua bài tiếp theo em ơi'],
    half: ['🏃 Hít thở sâu làm tiếp nha!'],
    done: ['🏁 Còn gì cần check lại ko em?'],
    // — cả 3 kỹ năng
    away: ['🕵️ Làm bài liên tục nha e!', '🚪 Cố gắng lên!', '🐈 Sắp được 9.0 rùi!'],
    // — Listening: tô quá 5 cụm 1 Part (Part 3: 10 cụm) · dừng audio 45 giây · hết Part còn câu trống · hết audio
    hlL: ['🖍 Highlight ít, hiểu nhiều', '🎨 Chỉ highlight từ quan trọng nhất thôi nhé'],
    pause: ['⏸ Ủa mất điện hả?!', '🎧 Hít 1 hơi rồi làm tiếp nà'],
    gaps: ['🕳 Nhanh nhanh điền đại đi em', '🎯 Thà viết lầm hơn bỏ trống!'],
    end: ['🔎 Check chính tả và danh từ thêm "s".'],
    // — Writing: 2 phút rưỡi không gõ (w1 = Task 1, w2 = Task 2)
    w1: ['📊 Gõ đi em!', '🧊 Zô bài!'],
    w2: ['🧊 Bí ý viết đại luôn em ơi! Đủ chữ là được', '✍️ Viết đại gì đã, còn giờ sửa sau'],
    // — Writing: theo phút trên đồng hồ (mốc ở WT)
    m7: ['✍️ Chốt nhanh Intro và overview đi em'],
    m12: ['⏰ Xong body 1 chưa, nhảy luôn body 2 đi em'],
    m18: ['🏁 Viết hết câu này là finish nha!'],
    m30: ['🎯 Chú ý cái thesis đúng dạng bài là được'],
    m35: ['✍️ Viết body 1 đi em ơi'],
    m45: ['🏃 Giờ sang body 2 được rồi nè!'],
    m55: ['⏰ Kết bài luôn!!'],
    wmin: ['🎉 Đủ {n} từ rồi em ơi!'],
  };
  const WT = [[7, 0], [12, 0], [18, 0], [30, 1], [35, 1], [45, 1], [55, 1]]; // [phút, đang ở Task 1 (0) / Task 2 (1)]
  const NAMES = { stuck: 'kẹt lâu', idle: 'ngồi yên lâu', hl: 'tô nhiều', hlL: 'tô nhiều', chg: 'đổi đáp án nhiều', pace1: 'Passage 1 quá 15 phút', pace2: 'Passage 2 quá 25 phút', away: 'rời trang', pause: 'dừng audio lâu', w1: 'bí Task 1', w2: 'bí Task 2' };
  const MODES = { coach: 'Có cô hỗ trợ kế bên (có nhắc)', real: 'Thi thật, tự làm (không nhắc)' };
  const HI = { coach: '👩‍🏫 Cô đã vào phòng!', real: '🤫 Thi thật: chỉ có em và đồng hồ. Chúc em may mắn!', flag: '🚩 Câu khó: bấm vào ô số câu để gắn cờ, cuối giờ quay lại.' };
  // nhắc bấm Focus: điện thoại không phóng to được (iPhone) thì thôi
  const FOCUS = { act: ['⛶ Focus', () => document.querySelector('#focusBtn').click()], when: () => !document.body.classList.contains('focus') && (innerWidth > 820 || !!document.documentElement.requestFullscreen) };
  function focusBtn(after) { // nút Focus của trang Writing (test.html đã có trong engine.js)
    const k = document.body.classList;
    document.querySelector('#focusBtn').onclick = () => {
      const on = !k.contains('focus'); k.toggle('focus', on);
      try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (_) {}
      if (after) after();
    };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) k.remove('focus'); });
  }
  const next = {}; // mỗi loại: bắt đầu ngẫu nhiên rồi xoay vòng → không lặp lại câu vừa hiện
  function line(kind, v) {
    const L = LINES[kind]; if (!L) return ''; if (next[kind] == null) next[kind] = Math.floor(Math.random() * L.length);
    return L[next[kind]++ % L.length].replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  }
  /* Mọi thông báo nằm trên cùng (cô 28/12): có cô = 1 dòng cố định đầu trang, chữ thay ngay trong dòng đó nên không che, không đẩy bài;
     thi thật = dòng nổi tạm đè lên phần tiêu đề. o.off: nút "Tắt nhắc" · o.act: [chữ, hàm] nút làm luôn */
  let queue = [], timer = 0;
  const box = () => document.querySelector('.cbar');
  function bar(on, off) {
    let b = box(); document.body.classList.toggle('coached', !!on);
    if (!on) { if (b) { b.remove(); queue = []; } return; }
    if (!b) { b = document.createElement('div'); b.className = 'cbar'; b.setAttribute('role', 'status'); b.innerHTML = '<p class="st">👩‍🏫 Cô đã vào phòng</p>'; document.body.prepend(b); if (off) muted(); }
  }
  function muted() { const st = document.querySelector('.cbar .st'); if (st) st.textContent = '🔕 Em đã tắt nhắc. Cô vẫn ở đây nhé!'; }
  function close(d) { if (!d.isConnected) return; clearTimeout(timer); d.remove(); const n = queue.shift(); if (n) put(...n); }
  function put(html, kind, o, ms) {
    if (o && o.when && !o.when()) { const n = queue.shift(); if (n) put(...n); return; }
    o = o || {}; clearTimeout(timer); document.querySelectorAll('.tip').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'tip'; d.dataset.kind = kind || '';
    d.innerHTML = `<p>${html}</p><div>${o.off ? '<button type="button" data-off>Tắt nhắc</button>' : ''}${o.act ? `<button type="button" class="k" data-act>${o.act[0]}</button>` : '<button type="button" class="k">OK</button>'}</div>`;
    d.onclick = e => { if (e.target.closest('[data-off]')) { o.off(); muted(); } if (e.target.closest('[data-act]')) o.act[1](); if (e.target.closest('button')) close(d); };
    const b = box(); if (b) b.prepend(d); else document.body.appendChild(d);
    timer = setTimeout(() => close(d), ms || 20000);
  }
  function tip(html, kind, o) { queue = []; put(html, kind, o); }
  function tour(list) { queue = list.map(x => [x[0], x[1], x[2], 9000]); const n = queue.shift(); if (n) put(...n); } // lời chào: hiện lần lượt từng dòng
  const RULE = { R: ['Đồng hồ 60 phút chạy ngay khi bấm Bắt đầu.', '60 phút'], W: ['Đồng hồ chạy ngay khi bấm Bắt đầu.', 'giờ'], L: ['Audio chỉ phát 1 lần, không dừng, không tua. Nghe xong có 2 phút kiểm tra.', 'giờ'] };
  function choose(sk) { // full test: chọn trước khi đồng hồ chạy. Thi thật (cô 1/1/2027): không dừng được, hết giờ tự nộp → hỏi lại 1 lần
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'modal cmode';
      m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>Hôm nay em muốn làm kiểu nào?</h3><div class="cm">
        <button type="button" data-m="coach"><i>👩‍🏫</i><b>Làm có cô hỗ trợ kế bên</b><span>Cô nhắc vui khi em kẹt, rời trang hay quên giờ. Hợp để luyện.</span></button>
        <button type="button" data-m="real"><i>🤫</i><b>Thi thật, tự làm</b><span>Không dừng được, hết giờ web tự nộp. Hợp để đo band thật.</span></button></div><p class="cmn">👩‍🏫 Cô có thể vào xem lúc em đang làm.</p></div>`;
      const box = m.firstElementChild, home = box.innerHTML;
      m.onclick = e => { const b = e.target.closest('[data-m],[data-z]'); if (!b) return;
        if (b.dataset.z === 'back') { box.innerHTML = home; return; }
        if (b.dataset.m === 'real') { box.innerHTML = `<h3>🤫 Thi thật</h3><ul class="cmr"><li>${(RULE[sk] || RULE.R)[0]}</li><li>Không dừng được. Thoát trang thì giờ vẫn chạy.</li><li>Hết giờ, web tự nộp bài.</li></ul><div class="mbtns"><button class="btn ghost" type="button" data-z="back">Quay lại</button><button class="btn" type="button" data-z="go" disabled>Bắt đầu</button></div>`; const g = box.querySelector('[data-z="go"]'); setTimeout(() => { g.disabled = false; }, 700); return; } // bấm đúp không lỡ tay bắt đầu
        m.remove(); res(b.dataset.z ? 'real' : 'coach'); };
      document.body.appendChild(m); m.querySelector('button').focus();
    });
  }
  return { LINES, WT, FOCUS, focusBtn, NAMES, MODES, HI, line, tip, tour, bar, choose };
})();
