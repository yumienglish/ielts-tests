// IELTS Mock Tests – lời nhắc vui + chọn chế độ (cô 27/12). Dùng chung: test.html (Reading, Listening) và writing.html.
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
  const NAMES = { stuck: 'kẹt lâu', idle: 'ngồi yên lâu', hl: 'tô nhiều', chg: 'đổi đáp án nhiều', pace: 'quá 20 phút 1 Passage', away: 'rời trang', pause: 'dừng audio lâu', w1: 'bí Task 1', w2: 'bí Task 2', wt1: 'Task 1 quá 20 phút' };
  const MODES = { coach: 'Cô giám sát (có nhắc)', real: 'Thi thật (không nhắc)' };
  const HI = { coach: '👩‍🏫 Cô giám sát đã vào phòng! Kẹt lâu hay trốn sang tab khác là cô nhắc đó.', real: '🤫 Phòng thi thật: không ai nhắc, chỉ có em và đồng hồ. Chúc em may mắn!', part: '👩‍🏫 Cô ngồi kế bên nè! Em kẹt lâu thì cô nhắc nhẹ, còn lại cô im.' };
  const next = {}; // mỗi loại: bắt đầu ngẫu nhiên rồi xoay vòng → không lặp lại câu vừa hiện
  function line(kind, v) {
    const L = LINES[kind]; if (!L) return ''; if (next[kind] == null) next[kind] = Math.floor(Math.random() * L.length);
    return L[next[kind]++ % L.length].replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  }
  function tip(html, kind, onOff) { // onOff: có nút "Tắt nhắc"
    document.querySelectorAll('.tip').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'tip'; d.dataset.kind = kind || ''; d.setAttribute('role', 'status');
    d.innerHTML = `<p>${html}</p><div>${onOff ? '<button type="button" data-off>Tắt nhắc</button>' : ''}<button type="button" class="k">OK cô!</button></div>`;
    d.onclick = e => { if (e.target.closest('[data-off]')) onOff(); if (e.target.closest('button')) d.remove(); };
    document.body.appendChild(d); setTimeout(() => d.remove(), 15000);
  }
  function choose() { // full test: chọn trước khi đồng hồ chạy
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'modal cmode';
      m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>Hôm nay em muốn làm kiểu nào?</h3><div class="cm">
        <button type="button" data-m="coach"><i>👩‍🏫</i><b>Cô giám sát</b><span>Cô nhắc vui khi em kẹt, rời trang hay quên giờ. Hợp để luyện.</span></button>
        <button type="button" data-m="real"><i>🤫</i><b>Thi thật</b><span>Không ai nhắc, tự canh giờ. Hợp để đo band thật.</span></button></div>
        <p>Đồng hồ chỉ chạy sau khi em chọn. Cô sẽ thấy em chọn kiểu nào.</p></div>`;
      m.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { m.remove(); res(b.dataset.m); } };
      document.body.appendChild(m); m.querySelector('button').focus();
    });
  }
  return { LINES, NAMES, MODES, HI, line, tip, choose };
})();
