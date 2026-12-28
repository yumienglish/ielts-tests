// Nén giọng nói thành mp3 (mono 16 kHz, 32 kbps) ngoài luồng chính để trang không bị đứng
importScripts('lame.min.js');
onmessage = e => {
  const { id, pcm, rate } = e.data;
  try {
    const n = pcm.length, s = new Int16Array(n + Math.round(rate * 0.5)); // + 0,5 giây im giữa 2 câu
    for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, pcm[i])); s[i] = v < 0 ? v * 32768 : v * 32767; }
    const enc = new lamejs.Mp3Encoder(1, rate, 32), out = [];
    for (let i = 0; i < s.length; i += 1152) { const b = enc.encodeBuffer(s.subarray(i, i + 1152)); if (b.length) out.push(new Uint8Array(b)); }
    const f = enc.flush(); if (f.length) out.push(new Uint8Array(f));
    const u = new Uint8Array(out.reduce((a, b) => a + b.length, 0)); let p = 0; out.forEach(b => { u.set(b, p); p += b.length; });
    postMessage({ id, mp3: u.buffer }, [u.buffer]);
  } catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
};
