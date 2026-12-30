// IELTS Mock Tests – shared helpers (lobby + test page)
window.MT = (function () {
  'use strict';
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyAom9bBpL0ms0VD7_bz5w691011llkFzttYSjKDyRyMCjLLeUZ4EZGGJLtLMFWuiV4sA/exec';
  const YA_OPTS = { mascot: '🎧', title: 'IELTS Mock Tests 📝', sub: 'Log in to do your tests ✍️',
    theme: { bg: 'linear-gradient(160deg,#e4ecff,#f7f9ff 55%,#fff1e6)', card: '#fff', text: '#26314f', acc: '#5567d8', acc2: '#8a98ee',
      font: 'Figtree,system-ui,sans-serif', head: 'Figtree,system-ui,sans-serif' } };
  // localStorage keys start with "ielts-" → synced per account by /yumi-auth.js (group ielts)
  const key = (id, s, m) => `ielts-mt-${id}-${s}-${m}`;
  const HIST = 'ielts-mt-hist';
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const del = k => { try { localStorage.removeItem(k); } catch (_) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = sec => { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  // IELTS Academic band tables (raw score /40)
  const BANDS = {
    L: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]],
    R: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]],
  };
  const band = (s, score) => { for (const [min, b] of BANDS[s]) if (score >= min) return b; return 0; };
  const bandTxt = b => b ? (b % 1 ? b.toFixed(1) : b + '.0') : '–';
  function deobf(x, id) {
    const bin = atob(x), k = new TextEncoder().encode('yumi-' + id), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) ^ k[i % k.length];
    return JSON.parse(new TextDecoder().decode(u));
  }
  // answer normaliser for gap questions
  const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[£$€]/g, '')
    .replace(/(\d),(\d{3})\b/g, '$1$2').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').replace(/^[\s.,;:!?"']+|[\s.,;:!?"']+$/g, '').trim();
  function variants(alt) { // "(the) river" → ["the river", "river"]
    const out = new Set([alt.replace(/[()]/g, '')]);
    out.add(alt.replace(/\([^)]*\)/g, ' '));
    return [...out].map(norm).filter(Boolean);
  }
  function gapOk(ans, key) {
    const a = norm(ans); if (!a) return false;
    return String(key).split('/').some(alt => variants(alt).includes(a));
  }
  const modeName = (s, m) => m === 'full' ? 'Full test' : (s === 'L' ? 'Part ' : 'Passage ') + m.slice(1);
  const skillName = s => s === 'L' ? 'Listening' : 'Reading';
  const YA = () => (window.YumiAuth && YumiAuth.ready() ? YumiAuth : null);
  const tester = () => { const y = YA(), m = y && y.me(); return !!m && String(m.user || '').toLowerCase() === 'thedukeofgamers'; }; // 👁 cô 30/12: tester thấy mọi câu, không khoá
  const testerKit = f => { const s = document.createElement('script'); s.src = '/tester.js?v=' + Math.floor(Date.now() / 6e4); /* luôn bản mới, máy không giữ bản cũ */ s.onload = f; document.body.appendChild(s); };
  return { tester, testerKit, SCRIPT_URL, YA_OPTS, key, HIST, get, set, del, esc, fmt, band, bandTxt, deobf, norm, gapOk, modeName, skillName, YA, V: '3' };
})();
