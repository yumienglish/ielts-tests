// ✅ Bài Writing cô đã chấm (cô 31/12): data/cham.json {mã em: {mã đề: {task: nội dung che}}}, tạo bằng _src/cham/build.cjs. Em nào chỉ thấy bài em đó; tài khoản mẫu thấy hết.
window.CHAM = (function () {
  'use strict';
  let D = {}; const esc = MT.esc, me = () => (MT.YA() && MT.YA().me()) || {};
  const maEm = u => { let h = 2166136261; for (const c of String(u || '').toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
  async function load() { try { const r = await fetch('data/cham.json?x=' + Date.now(), { cache: 'no-store' }); if (r.ok) D = (await r.json()) || {}; } catch (_) {} }
  // 'cho' = bài bot chấm đang chờ cô duyệt (cô 1/1): chỉ tài khoản mẫu thấy, xếp sau cùng để đè bản cũ
  const all = () => { const o = {}; for (const k of Object.keys(D).sort((a, b) => (a === 'cho') - (b === 'cho'))) for (const id in D[k]) o[id] = { ...o[id], ...D[k][id] }; return o; };
  const mine = () => String(me().user || '').toLowerCase() === 'thedukeofgamers' ? all() : D[maEm(me().user)] || {};
  const raw = (id, t) => (mine()[id] || {})[t];
  function get(id, t) { const x = raw(id, t); try { return x ? MT.deobf(x, id) : null; } catch (_) { return null; } } // t = 1 | 2
  const tasks = id => Object.keys(mine()[id] || {}).map(Number);
  const SEEN = 'ielts-mt-seen', key = (id, t) => id + '-' + t, seenAll = () => MT.get(SEEN) || {};
  function seen(id, t) { const m = get(id, t), s = seenAll(); if (m && s[key(id, t)] !== m.at) { s[key(id, t)] = m.at; MT.set(SEEN, s); } }
  const fresh = () => Object.keys(mine()).flatMap(id => tasks(id).map(t => ({ id, t, m: get(id, t) }))).filter(x => x.m && seenAll()[key(x.id, x.t)] !== x.m.at);
  const mk = s => esc(s).replace(/\[\[(\d+)\|([^\]]*)\]\]/g, '<mark>$2<sup>$1</sup></mark>'), bold = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  function html(m) {
    return `${m.cho ? '<p class="mcho">Waiting for your approval · the student cannot see this yet</p>' : ''}<div class="mtop"><div class="mall"><small>Band</small><b>${MT.bandTxt(m.all)}</b></div>
      <table class="mband"><tbody>${m.band.map(b => `<tr><th>${esc(b[0])}<small>${esc(b[2])}</small></th><td>${b[1]}</td></tr>`).join('')}</tbody></table></div>
      ${m.key ? `<section class="mkey"><h3>Most important</h3><p class="mkl">${bold(m.key.lead)}</p>${typeof m.key.items[0] === 'string' ? `<ul>${m.key.items.map(k => `<li>${bold(k)}</li>`).join('')}</ul>` : `<ol>${m.key.items.map(k => `<li><b>${esc(k[0])}</b><span>${bold(k[1])}</span></li>`).join('')}</ol>`}</section>` : ''}<h3>What you did well</h3><ul class="mgood">${m.good.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3>Your answer <small>${m.n} words</small></h3><div class="mans">${m.ans.map(p => `<p>${mk(p)}</p>`).join('')}</div>
      <h3>What to fix</h3><ol class="mfix">${m.fix.map(f => `<li><p><s>${esc(f[0])}</s>${f[1] ? ` → <b>${esc(f[1])}</b>` : ''}</p><p>${esc(f[2])}</p></li>`).join('')}</ol>
      <h3>Corrected version <small>${m.nb} words</small></h3><div class="mbet">${m.better.map(p => `<p>${bold(p)}</p>`).join('')}</div>
      <h3>Next time</h3><ul class="mnext">${m.next.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  return { load, get, tasks, seen, fresh, html, maEm };
})();
