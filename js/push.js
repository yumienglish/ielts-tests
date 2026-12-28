// Nhắc bài bằng thông báo (cô 28/12): nút "Reminders" trong khung chào của trang danh sách, bật / tắt / bật lại bất cứ lúc nào.
// Máy đăng ký nhận tin nằm ở khoá ielts-push-<máy> → đồng bộ theo tài khoản (yumi-auth) → kho site-check/push.mjs đọc rồi gửi lúc ~19h.
window.PUSH = (function () {
  'use strict';
  const PUB = 'BD5_0S_ttQjgqUYKSXHZ5HQk5wB9ry-BAnfS_1b2H9zUiKEyY9Xt7M1OyOWuGTZPcMhs0BR4nFFBEVfl-oGxCOQ';
  const LK = 'yumi-push', ua = navigator.userAgent, get = MT.get, sleep = ms => new Promise(r => setTimeout(r, ms));
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const user = () => { const m = MT.YA() && MT.YA().me(); return m ? m.user : ''; };
  const mine = () => { const o = get(LK); return o && o.u === user() ? o : null; };
  const key = o => 'ielts-push-' + o.dev;
  const state = () => !can ? (ios && !app ? 'ios' : 'none') : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && mine() ? 'on' : 'off';
  const sync = () => { try { const p = MT.YA() && MT.YA().syncNow(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
  const bytes = s => Uint8Array.from(atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const reg = async () => { await navigator.serviceWorker.register('sw.js'); return navigator.serviceWorker.ready; };
  function store(sub, dev) {
    const o = { u: user(), dev: dev || Math.random().toString(36).slice(2, 10), at: Date.now() };
    localStorage.setItem(LK, JSON.stringify(o)); MT.set(key(o), { sub: sub.toJSON(), at: o.at, on: android || ios ? 'phone' : 'computer' });
  }
  async function turnOn() {
    if (await Notification.requestPermission() !== 'granted') return false;
    const r = await reg(), old = mine(), opt = { userVisibleOnly: true, applicationServerKey: bytes(PUB) };
    let s = await r.pushManager.getSubscription(); if (s && !old) { await s.unsubscribe(); s = null; } // máy từng đăng ký cho bạn khác → xin mã mới
    try { s = s || await r.pushManager.subscribe(opt); } catch (e) { const x = await r.pushManager.getSubscription(); if (x) await x.unsubscribe(); s = await r.pushManager.subscribe(opt); }
    store(s, old && old.dev); sync(); return true;
  }
  async function turnOff() {
    const o = mine(); if (o) MT.del(key(o)); localStorage.removeItem(LK); sync();
    const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe();
  }
  const test = async () => (await reg()).showNotification('Reminders are on', { body: 'This is a test. You will see messages like this one.', icon: 'img/icon-192.png', badge: 'img/badge-96.png', tag: 'test', renotify: true, data: { url: './' } });
  /* mỗi lần mở trang: bạn khác đăng nhập trên máy này → huỷ đăng ký cũ; đang bật → làm mới mã nhận tin, mỗi ngày 1 lần */
  async function check() {
    if (!can || !user()) return; const o = get(LK);
    try {
      if (o && o.u !== user()) { localStorage.removeItem(LK); const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); }
      else if (state() === 'on') { const r = await reg(), s = await r.pushManager.getSubscription(), k = get(key(o));
        if (!s) await turnOn(); else if (!k || k.sub.endpoint !== s.endpoint || Date.now() - k.at > 864e5) store(s, o.dev); }
    } catch (_) {}
    paint();
  }

  const BELL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/></svg>';
  const btn = () => { const s = state(); return s === 'none' ? '' : `<button type="button" class="rem ${s}" id="rem">${BELL}<span>Reminders: <b>${s === 'on' ? 'on' : 'off'}</b></span></button>`; };
  const paint = () => { const b = document.getElementById('rem'); if (b) b.outerHTML = btn(); };
  const li = (en, vi) => `<ol>${en.map(x => `<li>${x}</li>`).join('')}</ol><p class="vi">${vi}</p>`;
  const HELP = () => ios ? li(['Open iPhone <b>Settings</b> → <b>Notifications</b>.', 'Choose <b>IELTS Tests</b> → turn on <b>Allow Notifications</b>.', 'Open the app again.'], 'Vào Cài đặt → Thông báo → IELTS Tests → bật Cho phép thông báo, rồi mở lại.')
    : android ? li(['Tap the icon <b>left of the web address</b>.', 'Tap <b>Permissions</b> → <b>Notifications</b> → <b>Allow</b>.', 'Reload this page.'], 'Bấm biểu tượng bên trái địa chỉ web → Quyền → Thông báo → Cho phép, rồi tải lại trang.')
    : li(['Click the icon <b>left of the web address</b>.', 'Set <b>Notifications</b> to <b>Allow</b>.', 'Reload this page.'], 'Bấm biểu tượng bên trái địa chỉ web → Thông báo → Cho phép, rồi tải lại trang.');
  function view(msg) {
    const s = state();
    return s === 'on' ? `<h3>Reminders are on</h3><p>You get a message on this ${android || ios ? 'phone' : 'computer'} when phrases are ready to review or a new lesson opens.</p><button class="btn" data-a="test">Send a test</button><button class="btn ghost" data-a="off">Turn off</button>`
      : s === 'blocked' ? `<h3>Notifications are blocked</h3>${HELP()}`
      : s === 'ios' ? `<h3>Add this site to your Home Screen first</h3>${li(['Tap <b>Share</b> → <b>Add to Home Screen</b>.', 'Open <b>IELTS Tests</b> from the Home Screen and log in.', 'Tap <b>Reminders</b> → <b>Turn on</b>.'], 'iPhone chỉ cho gửi thông báo khi web nằm ở Màn hình chính (iOS 16.4 trở lên): Chia sẻ → Thêm vào MH chính → mở từ biểu tượng mới, đăng nhập rồi bật.')}`
      : `<h3>Turn on reminders?</h3><p>We send a short message when phrases are ready to review or a new lesson opens. You can turn it off any time.</p>${msg ? `<p class="er">${msg}</p>` : ''}<button class="btn" data-a="on">Turn on</button>`;
  }
  function open() {
    const d = document.createElement('dialog'); d.className = 'remd'; const draw = m => { d.innerHTML = `<div>${view(m)}<button class="btn ghost" data-a="x">Close</button></div>`; }; draw(); document.body.append(d); d.showModal();
    d.onclose = () => { d.remove(); paint(); };
    d.onclick = async e => {
      if (e.target === d) return d.close(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') return d.close();
      b.disabled = true; let m = ''; if (a === 'on') b.textContent = 'Turning on…'; // lần đầu có máy mất 5–30 giây
      try { if (a === 'on') { if (await turnOn()) await test(); else m = 'Please tap “Allow” when your browser asks.'; } else if (a === 'off') await turnOff(); else { await test(); await sleep(1500); } }
      catch (_) { m = 'It did not work. Check your internet and try again.'; }
      draw(m); paint();
    };
  }
  document.addEventListener('click', e => { if (e.target.closest('#rem')) open(); });
  return { btn, check, state };
})();
