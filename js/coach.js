// IELTS Mock Tests – lời nhắc vui + chọn chế độ (cô 27/12, sửa 28/12). Dùng chung: test.html (Reading, Listening) và writing.html.
// Thêm / sửa câu: chỉ sửa LINES. {q} câu số · {p} Part / Passage đang làm · {nx} Part kế · {k} số câu trống · {n} số từ.
// Mỗi câu = 1 ý đùa + 1 kỹ thuật làm bài. Không gợi ý đáp án, không chê năng lực.
window.COACH = (function () {
  'use strict';
  const LINES = {
    // — Reading
    stuck: ['🐢 Câu {q} giữ em hơn 2 phút rồi, chắc nó thích em! Gắn cờ 🚩, chia tay tạm, lát quay lại.',
      '☕ Câu {q} cũng chỉ 1 điểm như mấy câu khác thôi. Đoán tạm, gắn cờ 🚩, đi tiếp nào!',
      '🚦 Kẹt xe ở câu {q}! Rẽ sang câu kế tiếp, cuối giờ vòng lại sau.'],
    idle: ['👀 Cô thấy em ngồi im hơi lâu. Đang suy nghĩ hay đang ngủ đó? Câu khó thì gắn cờ 🚩, làm câu khác trước.',
      '🧘 Thiền xong chưa em? Chọn câu dễ nhất còn lại, làm liền cho có đà.',
      '🦥 Có con lười vừa bò ngang bài của em. Đuổi nó đi bằng một câu trả lời nhé!'],
    hl: ['🖍 Bài đọc sắp thành tranh tô màu rồi! Chỉ tô tên riêng, con số và từ khóa thôi.',
      '🌈 Đẹp như cầu vồng, nhưng tô hết thì cũng như không tô. Mỗi câu hỏi chỉ cần 1–3 từ khóa.'],
    chg: ['🎢 Câu {q} bị đổi đáp án 3 lần, nó chóng mặt rồi! Tìm đúng câu chứng cứ trong bài rồi hãy chọn.',
      '🪙 Em đang tung đồng xu với câu {q} hả? Tìm chứng cứ rồi chốt một lần thôi.'],
    pace: ['⏰ Passage {p} ăn hết 20 phút rồi! Đoán nhanh mấy câu còn lại, chạy sang Passage {nx} nào.',
      '🚌 Chuyến xe Passage {nx} sắp chạy, đừng để lỡ! Đoán nốt rồi lên xe thôi em.'],
    // — cả ba kỹ năng
    away: ['🕵️ Ủa, em vừa đi đâu vậy? Cô vẫn ngồi đây nè. Làm tiếp nhé!',
      '🚪 Bên kia không có đáp án đâu em ơi. Vào đây làm tiếp nào!',
      '🐈 Đi dạo về rồi hả? Đọc lại câu đang làm dở rồi mình tiếp tục.'],
    half: ['🏃 Qua nửa đường rồi! Hít một hơi, chạy tiếp thôi.', '🍜 Được nửa tô rồi, ăn nốt cho nóng! Còn một nửa nữa thôi.'],
    done: ['🎉 Đủ câu hết rồi! Khoan ăn mừng: soát câu có cờ 🚩 và chính tả đã.', '🏁 Về đích phần này rồi! Còn giờ thì xem lại câu nào em đoán nhé.'],
    // — bấm Ctrl + F (cả 2 chế độ, đã chặn)
    find: ['🔍 Ctrl + F đi nghỉ mát rồi! Thi thật cũng không có đâu em. Dùng mắt lướt tìm tên riêng, con số trước nhé.',
      '🕵️ Thám tử giỏi không cần Ctrl + F! Nhớ rằng bài đọc hay thay keyword bằng từ đồng nghĩa.',
      '🙈 Bắt quả tang ngón tay bấm Ctrl + F! Đọc câu đầu mỗi đoạn để đoán đáp án nằm ở đâu nào.'],
    // — chưa bấm Focus (lúc vào phòng; Reading nhắc thêm 1 lần ở phút 5)
    focus: ['⛶ Bấm Focus cho bài làm phóng to hết màn hình nhé! Zalo với YouTube hết cửa rủ rê em.',
      '⛶ Em chưa bật Focus nè! Bật lên cho màn hình chỉ còn em với bài thi thôi.'],
    // — Listening: tô quá 5 cụm 1 Part (Part 3: 10 cụm)
    hlL: ['🖍 {k} cụm rồi đó em! Tô nhiều quá là mắt chạy không kịp tai. Mỗi câu chỉ cần 1–2 từ khóa thôi.',
      '🎨 Part {p} sắp thành tranh tô màu rồi! Chừa lại từ khóa quan trọng nhất, lát nghe mới dễ dò.'],
    // — Listening (chỉ hiện khi audio dừng hoặc vừa hết 1 Part)
    pause: ['⏸ Audio đứng chờ em nãy giờ, buồn thiu luôn. Bấm ▶ nghe tiếp nhé!', '🎧 Im lặng quá, cô tưởng mất điện! Bấm ▶ nghe tiếp nào.'],
    gaps: ['🕳 Part {p} còn {k} câu trống. Đoán đi, sai không bị trừ điểm! Rồi đọc trước câu hỏi Part {nx}.',
      '🎯 {k} câu của Part {p} còn trống trơn. Điền đại một đáp án hợp nghĩa, rồi nhìn sang Part {nx} ngay.'],
    full: ['🎉 Part {p} đủ câu, giỏi! Đọc trước câu hỏi Part {nx} liền tay nhé.', '🙌 Part {p} xong gọn gàng! Gạch từ khóa Part {nx} trước khi người ta nói.'],
    endgap: ['🎯 Audio hết rồi mà còn {k} câu trống. Đoán đi em, sai không bị trừ điểm!'],
    end: ['🔎 Audio xong rồi! Soát chính tả và chữ "s" số nhiều. Quên một chữ s là bay luôn 1 điểm đó.'],
    // — Writing
    w1: ['📊 Con trỏ nhấp nháy nãy giờ, nó đợi em đó! Tìm số lớn nhất và nhỏ nhất, viết ngay một câu so sánh.',
      '🧊 Bí hả? Viết câu overview trước: nhìn chung cái gì nhiều nhất, cái gì thay đổi nhiều nhất?'],
    w2: ['🧊 Bí ý hả? Viết "For example, …" rồi nghĩ tiếp. Câu ví dụ hay kéo ý ra lắm!',
      '✍️ Con trỏ nhấp nháy mãi rồi, nó đợi em đó! Viết một câu đơn giản trước, sửa cho hay sau.'],
    wt1: ['⏰ Task 1 ăn hết 20 phút rồi! Task 2 nặng điểm gấp đôi, sang bên đó thôi em.'],
    wmin: ['🎉 Đủ {n} từ rồi! Giờ viết cho trọn ý, thôi đếm từ nhé.', '💪 {n} từ, qua mốc rồi! Viết nốt câu kết là đẹp.'],
    wend: ['🔎 Còn 5 phút! Soát 3 thứ: chữ "s", thì của động từ, a / the. Đừng viết thêm ý mới nữa.'],
  };
  const NAMES = { stuck: 'kẹt lâu', idle: 'ngồi yên lâu', hl: 'tô nhiều', hlL: 'tô nhiều', chg: 'đổi đáp án nhiều', pace: 'quá 20 phút 1 Passage', away: 'rời trang', pause: 'dừng audio lâu', w1: 'bí Task 1', w2: 'bí Task 2', wt1: 'Task 1 quá 20 phút' };
  const MODES = { coach: 'Có cô hỗ trợ kế bên (có nhắc)', real: 'Thi thật, tự làm (không nhắc)' };
  const HI = { coach: '👩‍🏫 Cô đã vào phòng!', real: '🤫 Thi thật: chỉ có em và đồng hồ. Chúc em may mắn!', time: '👀 Web ghi lại thời gian từng câu để em và cô cùng xem.', flag: '🚩 Câu khó: bấm vào ô số câu để gắn cờ, cuối giờ quay lại.' };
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
  function choose() { // full test: chọn trước khi đồng hồ chạy
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'modal cmode';
      m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>Hôm nay em muốn làm kiểu nào?</h3><div class="cm">
        <button type="button" data-m="coach"><i>👩‍🏫</i><b>Làm có cô hỗ trợ kế bên</b><span>Cô nhắc vui khi em kẹt, rời trang hay quên giờ. Hợp để luyện.</span></button>
        <button type="button" data-m="real"><i>🤫</i><b>Thi thật, tự làm</b><span>Không ai nhắc, tự canh giờ. Hợp để đo band thật.</span></button></div></div>`;
      m.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { m.remove(); res(b.dataset.m); } };
      document.body.appendChild(m); m.querySelector('button').focus();
    });
  }
  return { LINES, NAMES, MODES, HI, line, tip, tour, bar, choose };
})();
