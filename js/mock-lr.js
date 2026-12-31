// 🔒 Đề L + R để dành thi thử TRÊN LỚP (cô 31/12): Cam 15. Lớp chưa có ngày thì không thấy bìa; có ngày thì thấy tên đề, khoá tới đúng ngày.
// Ngày mở theo lớp: data/mock-lr.json {lớp: {mã đề: 'yyyy-mm-dd'}}, tự lấy từ giáo án (ô tài liệu có "Cam 15 T2 (L + R)") hoặc giao_de.py --mo IE701 "Cam 15 T2" [d/m | nay | khoa]. Tài khoản mẫu mở hết.
window.MOCKL = (function () {
  let D = {}; const cls = () => String(((MT.YA() && MT.YA().me()) || {}).cls || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const pad = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  async function load() { for (let i = 0; i < 2; i++) { try { const r = await fetch('data/mock-lr.json?x=' + Date.now(), { cache: 'no-store' }); if (r.ok) { D = (await r.json()) || {}; return; } } catch (_) {} } }
  const is = id => /^c15t\d$/.test(id), day = id => (D[cls()] || {})[id] || '';
  const begun = id => ['L', 'R'].some(s => ['full', 'p1', 'p2', 'p3', 'p4'].some(m => { const x = MT.get(MT.key(id, s, m)); return !!x && !!(x.phase !== 'work' || x.startedAt || x.started); }));
  const open = id => !is(id) || MT.tester() || !!day(id) && day(id) <= today() || begun(id);
  return { load, is, open, show: id => open(id) || !!day(id), today: id => is(id) && day(id) === today(), dm: id => day(id) ? `${+day(id).slice(8)}/${+day(id).slice(5, 7)}` : '' };
})();
