// 📝 MOCK TEST Writing (cô 31/12): 4 đề forecast làm TRÊN LỚP (Task 1 + Task 2, 60 phút), khoá tới ngày thi. Hình: _src/writing-mock/figs.cjs.
// Ngày mở theo lớp: data/mock-w.json {lớp: {số đề: 'yyyy-mm-dd'}}, tự lấy từ giáo án (ô nội dung có "MOCK WRITING 1") hoặc giao_de.py --mo IE603 1 [d/m | nay | khoa]. Tài khoản mẫu mở hết.
window.WRITING_MOCK_CLASSES = ['IE603', 'IE701'];
window.WRITING_MOCK = [
  { id: 'w-mock1', mock: 1, img: 'img/w/mock1.webp',
    t1: { lead: 'The plans below show the South Wing of Walton Museum in 2008 and in 2012.' },
    t2: { topic: 'Some people believe that they should be able to keep all the money they earn and should not have to pay tax to the state.', q: 'To what extent do you agree or disagree?' } },
  { id: 'w-mock2', mock: 2, img: 'img/w/mock2.webp',
    t1: { lead: 'The diagrams below compare the layout of a typical Japanese office and a typical American office.' },
    t2: { topic: 'Some people welcome cheap air travel because it offers more freedom for people to travel. Others think that it adds to environmental problems, so it should be made more expensive.', q: 'Discuss both views and give your own opinion.' } },
  { id: 'w-mock3', mock: 3, img: 'img/w/mock3.webp',
    t1: { lead: 'The diagram below shows the process of growing and preparing pineapples and pineapple products.' },
    t2: { topic: 'Nowadays, more and more people want to get things done instantly (goods, services, news).', q: 'Why is this? Do you think this is a positive or negative development?' } },
  { id: 'w-mock4', mock: 4, img: 'img/w/mock4.webp',
    t1: { lead: 'The chart below shows the percentage of the adult population in different employment categories in one city in 2003 and 2013.' },
    t2: { topic: 'Doctors recommend that older people should exercise regularly. However, many older people do not get enough exercise.', q: 'What are the reasons for this? What can be done to encourage them to exercise more?' } },
].map(w => Object.assign(w, { name: 'Mock Test ' + w.mock, kind: 'Task 1 + Task 2 · 60 min' }));
window.MOCKW = (function () {
  let D = {}; const me = () => (MT.YA() && MT.YA().me()) || {}, cls = () => String(me().cls || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const pad = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  async function load() { try { const r = await fetch('data/mock-w.json?x=' + Date.now(), { cache: 'no-store' }); if (r.ok) D = (await r.json()) || {}; } catch (_) {} }
  const day = n => (D[cls()] || {})[n] || '';
  return { load, day, open: n => MT.tester() || !!day(n) && day(n) <= today(), today: n => day(n) === today(), dm: n => day(n) ? `${+day(n).slice(8)}/${+day(n).slice(5, 7)}` : '' };
})();
