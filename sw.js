// Nhận thông báo nhắc bài (cô 28/12). KHÔNG lưu trang trong máy: không có 'fetch' nên web luôn tải bản mới như trước.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'IELTS Mock Tests', { body: d.body || 'Open the site.', icon: 'img/icon-192.png', badge: 'img/badge-96.png', tag: d.tag || 'yumi', renotify: true, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let u = new URL((e.notification.data || {}).url || './', self.registration.scope); if (!u.href.startsWith(self.registration.scope)) u = new URL(self.registration.scope);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => { // đang làm bài ở thẻ khác thì không đổi trang của thẻ đó
    const same = w.find(c => c.url.split('#')[0] === u.href); return same ? same.focus() : self.clients.openWindow(u.href); }));
});
