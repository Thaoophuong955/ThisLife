/* eng-voice.js — phần giọng nói của tab Tiếng Anh
   - Voice.say      : đọc câu mẫu (Azure, có cảm xúc; chưa có key thì dùng giọng của máy)
   - Voice.record   : thu một câu ngắn, đo số giây thật sự có tiếng nói
   - Voice.assess   : chấm từng âm bằng Azure Pronunciation Assessment
   - Voice.call     : gọi nói chuyện với AI qua OpenAI Realtime (WebRTC)
   Key chỉ nằm trong localStorage của từng máy. Không đồng bộ, không nằm trong code. */
(function () {
  'use strict';
  const SDK = 'https://cdn.jsdelivr.net/npm/microsoft-cognitiveservices-speech-sdk@1.53.0/distrib/browser/microsoft.cognitiveservices.speech.sdk.bundle-min.js';
  const LS = { okey: 'eng-openai-key', akey: 'eng-azure-key', cfg: 'eng-voice-cfg', use: 'eng-usage' };
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const DEF = { model: 'gpt-realtime-2.1-mini', voice: 'marin', region: 'southeastasia', tts: 'en-US-JennyNeural', maxMin: 13, cap: 10 };
  const cfg = () => { try { return Object.assign({}, DEF, JSON.parse(get(LS.cfg) || '{}')); } catch (e) { return Object.assign({}, DEF); } };
  const setCfg = o => put(LS.cfg, JSON.stringify(Object.assign(cfg(), o)));
  const err = (m, code) => Object.assign(new Error(m), { code });

  /* ---------- chi phí ước tính (USD / 1 triệu token, bảng giá OpenAI 12/2026) ---------- */
  const PRICE = {
    'gpt-realtime-2.1-mini': { ai: 10, ac: .3, ao: 20, ti: .6, tc: .06, to: 2.4 },
    'gpt-realtime-2.1': { ai: 32, ac: .4, ao: 64, ti: 4, tc: .4, to: 24 }
  };
  const month = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const usage = () => { try { return JSON.parse(get(LS.use) || '{}')[month()] || { usd: 0, sec: 0, calls: 0 }; } catch (e) { return { usd: 0, sec: 0, calls: 0 }; } };
  function addUse(o) {
    let all = {}; try { all = JSON.parse(get(LS.use) || '{}'); } catch (e) {}
    const m = month(), x = all[m] || { usd: 0, sec: 0, calls: 0 };
    for (const k in o) x[k] = (x[k] || 0) + o[k];
    all[m] = x; put(LS.use, JSON.stringify(all));
  }
  function costOf(model, u) {
    if (!u) return 0;
    const p = PRICE[model] || PRICE[DEF.model], i = u.input_token_details || {}, o = u.output_token_details || {}, c = i.cached_tokens_details || {};
    const ca = c.audio_tokens || 0, ct = c.text_tokens || 0, ia = i.audio_tokens || 0, it = i.text_tokens || 0;
    return (Math.max(0, ia - ca) * p.ai + ca * p.ac + Math.max(0, it - ct) * p.ti + ct * p.tc + (o.audio_tokens || 0) * p.ao + (o.text_tokens || 0) * p.to) / 1e6;
  }

  /* ---------- Azure SDK (chỉ tải khi cần) ---------- */
  let sdkP = null;
  function sdk() {
    if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
    if (!sdkP) sdkP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = SDK;
      s.onload = () => (window.SpeechSDK ? res(window.SpeechSDK) : rej(err('Không tải được bộ chấm phát âm.', 'network')));
      s.onerror = () => { sdkP = null; rej(err('Không tải được bộ chấm phát âm. Kiểm tra mạng.', 'network')); }; setTimeout(() => { if (!window.SpeechSDK) { sdkP = null; rej(err('Mạng chậm, chưa tải được bộ chấm phát âm. Thử lại nhé.', 'network')); } }, 20000);
      document.head.appendChild(s);
    });
    return sdkP;
  }
  const timeout = (p, ms, m) => { let t; return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(err(m, 'timeout')), ms); })]).finally(() => clearTimeout(t)); };
  function azErr(d) {
    d = String(d || '');
    if (/401|403|Authentication|forbidden|1006/i.test(d)) return err('Azure không nhận key này. Kiểm tra lại key và vùng (region) trong ⚙️.', 'bad_key');
    if (/429|quota/i.test(d)) return err('Azure báo hết lượt miễn phí hoặc gọi quá nhanh. Thử lại sau.', 'quota');
    return err('Azure chưa trả lời được. Thử lại nhé.', 'azure');
  }

  /* ---------- đọc mẫu ---------- */
  const xml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  // 273 nhãn cảm xúc trong giáo trình → các kiểu giọng Azure có sẵn
  const STYLE = [
    [/hào hứng|phấn|háo hức|mừng|rộn|tưng bừng|hân hoan|hồ hởi|nồng nhiệt|hứng khởi|hiếu thắng|kịch tính|sửng sốt|ngạc nhiên|bất ngờ|ngỡ ngàng|sững sờ/i, 'excited'],
    [/vui|tinh nghịch|hóm|đùa|trêu|cười|thích thú|dí dỏm|hài hước|nghịch|tươi|đắc ý|tự hào|rủ|niềm nở|chào đón|rao hàng/i, 'cheerful'],
    [/tiếc|áy náy|mệt|buồn|ân hận|hối lỗi|thất vọng|chùng|bồi hồi|hoài niệm|nhớ nhung|man mác|bâng khuâng|ngán/i, 'sad'],
    [/hy vọng|lạc quan|mong|biết ơn|xúc động|cảm động|quyết tâm|khích lệ|động viên|khuyến khích|tin tưởng|nhẹ nhõm|yên tâm/i, 'hopeful'],
    [/bí mật|bí ẩn|bật mí|tiết lộ/i, 'whispering']
  ];
  const styleOf = e => { for (const [r, s] of STYLE) if (r.test(e || '')) return s; return 'friendly'; };
  let adb = null;
  const cache = {
    open() { return adb || (adb = new Promise((res, rej) => { const q = indexedDB.open('eng-audio', 1); q.onupgradeneeded = () => q.result.createObjectStore('a'); q.onsuccess = () => { q.result.onclose = () => { adb = null; }; res(q.result); }; q.onerror = () => { adb = null; rej(q.error); }; })); },
    async get(k, ms) { try { return await timeout((async () => { const d = await this.open(); return await new Promise(r => { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); })(), ms || 6000, 'cache'); } catch (e) { adb = null; return null; } },
    async set(k, v) { try { const d = await timeout(this.open(), 4000, 'cache'); d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch (e) { adb = null; } }
  };
  // bản thu của người học: chỉ nằm trên máy này, tự xóa sau 60 ngày
  const keep = (k, buf, type) => cache.set(k, { buf, type, at: Date.now() }), kept = k => cache.get(k);
  setTimeout(async () => { try { const d = await cache.open(), t = d.transaction('a', 'readwrite').objectStore('a'), q = t.openCursor(IDBKeyRange.bound('me|', 'me|\uffff')); q.onsuccess = () => { const c = q.result; if (!c) return; if (Date.now() - (c.value.at || 0) > 60 * 864e5) c.delete(); c.continue(); }; } catch (e) {} }, 4000);
  // cuộc gọi: bỏ khoảng lặng, chỉ giữ tiếng người học, tối đa 3 phút, để Azure chấm
  async function squeeze(buf) {
    const pcm = await new OfflineAudioContext(1, 16000, 16000).decodeAudioData(buf.slice(0)), x = pcm.getChannelData(0), F = 320, n = Math.floor(x.length / F), e = new Float32Array(n); let pk = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < F; j++) { const v = x[i * F + j]; s += v * v; } e[i] = Math.sqrt(s / F); if (e[i] > pk) pk = e[i]; }
    const th = Math.max(.006, pk * .1), on = new Uint8Array(n); for (let i = 0; i < n; i++) if (e[i] > th) for (let k = Math.max(0, i - 12); k < Math.min(n, i + 22); k++) on[k] = 1;
    let m = 0; for (const v of on) m += v; m = Math.min(m, 180 * 50); if (!m) throw err('Không nghe thấy tiếng bạn trong bản thu.', 'empty'); const o = new Float32Array(m * F); let p = 0; for (let i = 0; i < n && p < m; i++) if (on[i]) { o.set(x.subarray(i * F, i * F + F), p * F); p++; } return wav(o);
  }
  // chép lời theo ý, để so với bản Azure nghe theo âm
  async function scribe(buf, about) {
    const key = get(LS.okey); if (!key) return ''; const f = new FormData(); f.append('file', new File([buf], 'a.wav', { type: 'audio/wav' })); f.append('model', 'gpt-transcribe');
    f.append('prompt', 'A Vietnamese learner speaks English, with an accent, hesitations and grammar mistakes. Keep the mistakes exactly as spoken. They are answering: ' + about);
    const r = await timeout(fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: f }), 45000, 'OpenAI chép lời quá lâu.'); if (!r.ok) return ''; return String((await r.json()).text || '').trim();
  }
  // lines: [['A'|'B', 'câu nói'], ...] → podcast hai giọng; chuỗi thường → một giọng
  const MATE = { 'en-US-JennyNeural': 'en-US-GuyNeural', 'en-US-AriaNeural': 'en-US-DavisNeural', 'en-US-GuyNeural': 'en-US-JennyNeural', 'en-US-DavisNeural': 'en-US-AriaNeural' };
  async function long(src) {
    if (!get(LS.akey)) return null;
    const c = cfg(), seg = Array.isArray(src) ? src.map(([w, t]) => [w === 'B' ? MATE[c.tts] || 'en-US-GuyNeural' : c.tts, t]) : String(src).split(/\n+/).filter(Boolean).map(t => [c.tts, t]);
    const inn = g => g.map(([v, t]) => '<voice name="' + v + '"><mstts:express-as style="friendly">' + xml(t) + '</mstts:express-as><break time="' + (Array.isArray(src) ? 250 : 550) + 'ms"/></voice>').join('');
    // Azure giới hạn mỗi lần đọc: bài dài thì chia khúc rồi nối lại
    const parts = []; let g = [], n = 0; for (const x of seg) { if (g.length && (n + x[1].length > 2600 || g.length >= 40)) { parts.push(g); g = []; n = 0; } g.push(x); n += x[1].length; } if (g.length) parts.push(g);
    const out = []; for (const p of parts) out.push(await synth(null, null, inn(p), 'L|' + JSON.stringify(p))); return new Blob(out, { type: 'audio/mpeg' });
  }
  // câu đã tải nằm sẵn trong bộ nhớ để chạm là phát ngay; câu đang tải thì dùng chung, không tải hai lần
  const mem = new Map(), wait = new Map(), sid = (t, e) => cfg().tts + '|' + styleOf(e) + '|' + t;
  function synth(text, emotion, inner, lid) {
    const id = lid || sid(text, emotion); if (mem.has(id)) return Promise.resolve(mem.get(id)); if (wait.has(id)) return wait.get(id);
    const p = synth0(text, emotion, inner, id).then(b => { if (!lid) { mem.set(id, b); if (mem.size > 60) mem.delete(mem.keys().next().value); } return b; }).finally(() => wait.delete(id)); wait.set(id, p); return p;
  }
  async function synth0(text, emotion, inner, id) {
    const c = cfg(), key = get(LS.akey), st = styleOf(emotion);
    const hit = await cache.get(id, 1500); if (hit) return hit;
    const S = await sdk(), sc = S.SpeechConfig.fromSubscription(key, c.region);
    sc.speechSynthesisOutputFormat = S.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
    const sy = new S.SpeechSynthesizer(sc, null);
    const ssml = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="en-US">' + (inner || '<voice name="' + c.tts + '"><mstts:express-as style="' + st + '">' + xml(text) + '</mstts:express-as></voice>') + '</speak>';
    try {
      const buf = await timeout(new Promise((res, rej) => sy.speakSsmlAsync(ssml, r => {
        if (r.reason === S.ResultReason.SynthesizingAudioCompleted && r.audioData && r.audioData.byteLength) res(r.audioData);
        else rej(azErr(r.errorDetails));
      }, e => rej(azErr(e)))), inner ? 60000 : 10000, 'Azure đọc mẫu quá lâu. Kiểm tra mạng.');
      cache.set(id, buf); return buf;
    } finally { try { sy.close(); } catch (e) {} }
  }
  const newEl = () => { const a = new Audio(); a.preload = 'auto'; a.playsInline = true; return a; };
  let player = newEl();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  let unlocked = false, lastUrl = null, playTok = 0, node = null;
  // 'playback': iPhone để im lặng vẫn phát ra loa ngoài; thu âm thì trả về 'auto'
  const sess = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };
  // iPhone chỉ cho phát tiếng sau một lần chạm: mở khóa ngay trong lần chạm đầu
  function unlock() {
    try { const c = ac(); if (c.state !== 'running') c.resume().catch(() => {}); } catch (e) {}
    if (unlocked) return; unlocked = true; try { player.src = SILENT; const p = player.play(); p && p.catch(() => { unlocked = false; }); } catch (e) {}
  }
  function playBlob(blob, rate, on) {
    const tok = ++playTok, me = player; if (node) { try { node.stop(); } catch (e) {} node = null; }
    if (lastUrl) URL.revokeObjectURL(lastUrl); sess('playback');
    lastUrl = URL.createObjectURL(blob); me.src = lastUrl; me.playbackRate = rate || 1; me.preservesPitch = true;
    return new Promise((res, rej) => {
      let live = false, over = false; const fin = f => { if (over) return; over = true; clearTimeout(wd); f(); };
      const go = () => { if (!live) { live = true; clearTimeout(wd); on && on(); } };
      // trình phát của iPhone thỉnh thoảng đứng im: chuyển sang đường phát thứ hai
      const alt = async () => { if (over || live || tok !== playTok) return fin(res); unlocked = false; try { me.onpause = me.onended = me.onerror = null; me.pause(); } catch (e) {} player = newEl();
        try { const c = ac(); if (c.state !== 'running') await timeout(c.resume(), 1500, 'ctx'); const b = await c.decodeAudioData(await blob.arrayBuffer()); if (tok !== playTok) return fin(res); const n = node = c.createBufferSource(); n.buffer = b; n.playbackRate.value = rate || 1; n.connect(c.destination); n.onended = () => fin(res); n.start(); go(); }
        catch (e) { fin(() => rej(err('iPhone chưa cho phát tiếng. Chạm nút nghe thêm lần nữa nhé.', 'gesture'))); } };
      const wd = setTimeout(alt, 2500);
      me.onplaying = go; me.ontimeupdate = () => { if (me.currentTime > 0) go(); };
      me.onended = () => fin(res); me.onpause = () => { if (tok !== playTok || me.ended) fin(res); }; me.onerror = alt;
      const p = me.play(); p && p.catch(() => { clearTimeout(wd); alt(); });
    });
  }
  async function device(text, rate, on) {
    const tok = ++playTok, parts = String(text).match(/[^.!?…]+[.!?…]*[”"']?\s*/g) || [text]; sess('playback');
    for (const p of parts) { if (tok !== playTok) return; await device1(p, rate, on); }
  }
  let utt = null; // giữ tham chiếu, không thì Safari dọn mất giữa chừng
  function device1(text, rate, on) {
    return new Promise((res, rej) => {
      const s = window.speechSynthesis; if (!s) return rej(err('Máy này chưa có giọng đọc. Thêm Azure key trong ⚙️.', 'no_tts'));
      const u = utt = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate || 1;
      const v = s.getVoices().filter(v => /en[-_]US/i.test(v.lang)); u.voice = v.find(x => /premium|enhanced|samantha|ava|google/i.test(x.name)) || v[0] || null;
      const wd = setTimeout(() => { try { s.cancel(); } catch (e) {} rej(err('Giọng của máy không chạy. Tắt chế độ im lặng của iPhone, hoặc thêm Azure key trong ⚙️.', 'no_tts')); }, 4000);
      u.onstart = () => { clearTimeout(wd); on && on(); }; u.onend = () => { clearTimeout(wd); res(); }; u.onerror = e => { clearTimeout(wd); /interrupted|canceled/.test(e.error) ? res() : rej(err('Máy chưa đọc được câu này.', 'no_tts')); };
      try { s.resume(); } catch (e) {} s.speak(u);
    });
  }
  let sayTok = 0;
  async function say(text, emotion, rate, on) {
    const t = ++sayTok; hush();
    if (!get(LS.akey)) return device(text, rate === 1 ? .95 : rate, on);
    const m = mem.get(sid(text, emotion)); if (m) { try { const c = ac(); if (c.state !== 'running') c.resume().catch(() => {}); } catch (e) {} unlocked = true; return playBlob(new Blob([m], { type: 'audio/mpeg' }), rate, on); }
    unlock();
    let buf; try { buf = await synth(text, emotion); } catch (e) { if (t !== sayTok) return; if (e.code === 'bad_key') throw e; return device(text, rate, on); }
    if (t !== sayTok) return; return playBlob(new Blob([buf], { type: 'audio/mpeg' }), rate, on);
  }
  function hush() { playTok++; if (node) { try { node.stop(); } catch (e) {} node = null; } try { if (!player.paused && player.src !== SILENT) player.pause(); } catch (e) {} try { const s = window.speechSynthesis; if (s && (s.speaking || s.pending)) s.cancel(); } catch (e) {} }
  function stopSay() { sayTok++; hush(); }
  let preTok = 0; const prefetch = async lines => { if (!get(LS.akey)) return; const t = ++preTok; for (const l of lines) { if (t !== preTok) return; try { await synth(l[0], l[1]); } catch (e) { return; } } };

  /* ---------- thu âm ---------- */
  async function mic() {
    sess('auto');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw err('Trình duyệt này không cho dùng micro. Mở app bằng Safari hoặc Chrome qua địa chỉ https.', 'no_mic');
    try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { throw err(e && e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : 'Chưa được phép dùng micro. Vào cài đặt trình duyệt, cho phép Micro cho trang này.', 'no_mic'); }
  }
  let AC = null; const ac = () => (AC || (AC = new (window.AudioContext || window.webkitAudioContext)()));
  async function record(opt) {
    opt = opt || {}; stopSay();
    const ctx = ac(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const stream = await mic(), chunks = [];
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    const an = ctx.createAnalyser(); an.fftSize = 512; const src = ctx.createMediaStreamSource(stream); src.connect(an);
    const b = new Uint8Array(512); let raf = 0, dead = false;
    const loop = () => { an.getByteTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v - 128)); opt.onLevel && opt.onLevel(Math.min(1, m / 60)); raf = requestAnimationFrame(loop); };
    loop(); mr.start(250);
    const done = new Promise(r => { mr.onstop = r; });
    const clean = () => { cancelAnimationFrame(raf); clearTimeout(to); try { src.disconnect(); } catch (e) {} stream.getTracks().forEach(t => t.stop()); };
    const to = setTimeout(() => { if (!dead) opt.onLimit && opt.onLimit(); }, (opt.max || 15) * 1000);
    return {
      cancel() { dead = true; clean(); try { mr.stop(); } catch (e) {} },
      async stop() {
        dead = true; if (mr.state !== 'inactive') mr.stop(); await done; clean();
        const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/mp4' });
        const pcm = await ctx.decodeAudioData(await blob.arrayBuffer()).catch(() => { throw err('Bản thu bị trống. Thử lại nhé.', 'empty'); });
        const n = Math.max(1, Math.ceil(pcm.duration * 16000)), off = new OfflineAudioContext(1, n, 16000), s = off.createBufferSource();
        s.buffer = pcm; s.connect(off.destination); s.start();
        const x = (await off.startRendering()).getChannelData(0), sec = voiced(x);
        if (sec < .25) throw err('Chưa nghe thấy tiếng. Đưa máy gần hơn rồi thử lại nhé.', 'empty');
        return { blob, wav: wav(x), sec };
      }
    };
  }
  function voiced(x) { // số giây có tiếng, cho phép ngắt nhẹ dưới 0,3 giây
    const F = 320; let peak = 0, on = 0, hang = 0; const rms = [];
    for (let i = 0; i + F <= x.length; i += F) { let s = 0; for (let j = 0; j < F; j++) s += x[i + j] * x[i + j]; const r = Math.sqrt(s / F); rms.push(r); peak = Math.max(peak, r); }
    const th = Math.max(.006, peak * .12);
    for (const r of rms) { if (r > th) { on += 1; hang = 15; } else if (hang > 0) { on += 1; hang--; } }
    return on * F / 16000;
  }
  function wav(x) {
    const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
    for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
    return b;
  }

  /* ---------- chấm từng âm ---------- */
  const VOW = /[aeiouæɑɒɔəɚɛɜɝɪʊʌ]/;
  async function assess(wavBuf, ref) {
    const c = cfg(), key = get(LS.akey); if (!key) throw err('Chưa có Azure key.', 'no_key');
    const S = await sdk(), sc = S.SpeechConfig.fromSubscription(key, c.region); sc.speechRecognitionLanguage = 'en-US'; try { sc.setProperty('SPEECH-TransmitLengthBeforThrottleMs', '150000'); } catch (e) {}
    if (ref) try { sc.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, '2500'); } catch (e) {} // ngắt hơi giữa câu không bị coi là đọc xong
    const au = S.AudioConfig.fromWavFileInput(new File([wavBuf], 'a.wav', { type: 'audio/wav' }));
    const rec = new S.SpeechRecognizer(sc, au);
    const pa = S.PronunciationAssessmentConfig.fromJSON(JSON.stringify({ referenceText: ref ? ref.replace(/’/g, "'") : '', gradingSystem: 'HundredMark', granularity: 'Phoneme', phonemeAlphabet: 'IPA', nBestPhonemeCount: 3, enableMiscue: !!ref }));
    try { pa.enableProsodyAssessment = true; } catch (e) {}
    pa.applyTo(rec);
    if (!ref) {
      const all = [];
      try {
        await timeout(new Promise((res, rej) => {
          rec.recognized = (_, e) => { if (e.result.reason === S.ResultReason.RecognizedSpeech) { try { all.push(JSON.parse(e.result.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult))); } catch (x) {} } };
          rec.canceled = (_, e) => { e.reason === S.CancellationReason.Error ? rej(azErr(e.errorDetails)) : res(); };
          rec.sessionStopped = () => res();
          rec.startContinuousRecognitionAsync(() => {}, e => rej(azErr(e)));
        }), 60000 + (wavBuf.byteLength || 0) / 32, 'Chấm quá lâu. Kiểm tra mạng rồi thử lại.');
      } finally { try { rec.stopContinuousRecognitionAsync(() => rec.close(), () => rec.close()); } catch (e) {} }
      const ps = all.map(parse).filter(x => x.words.length); if (!ps.length) throw err('Azure chưa nghe ra. Nói rõ hơn một chút rồi thử lại.', 'nomatch');
      return merge(ps);
    }
    try {
      const j = await timeout(new Promise((res, rej) => rec.recognizeOnceAsync(r => {
        if (r.reason === S.ResultReason.RecognizedSpeech) res(JSON.parse(r.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult)));
        else if (r.reason === S.ResultReason.Canceled) rej(azErr(S.CancellationDetails.fromResult(r).errorDetails));
        else rej(err('Azure chưa nghe ra câu này. Nói rõ hơn một chút rồi thử lại.', 'nomatch'));
      }, e => rej(azErr(e)))), 20000, 'Chấm quá lâu. Kiểm tra mạng rồi thử lại.');
      return parse(j);
    } finally { try { rec.close(); } catch (e) {} }
  }
  function merge(ps) {
    const n = ps.reduce((a, x) => a + x.words.length, 0), av = k => { const q = ps.filter(x => x[k] != null); return q.length ? Math.round(q.reduce((a, x) => a + x[k] * x.words.length, 0) / q.reduce((a, x) => a + x.words.length, 0)) : null; };
    return { text: ps.map(x => x.text).join(' '), score: av('score'), acc: av('acc'), flu: av('flu'), pro: av('pro'), words: ps.flatMap(x => x.words), n };
  }
  function parse(j) {
    const n = (j.NBest || [])[0] || {}, P = n.PronunciationAssessment || {};
    const words = (n.Words || []).map(w => {
      const wp = w.PronunciationAssessment || {}, ph = (w.Phonemes || []).map(p => {
        const q = p.PronunciationAssessment || {}, nb = (q.NBestPhonemes || [])[0];
        return { p: p.Phoneme, s: Math.round(q.AccuracyScore == null ? 100 : q.AccuracyScore), as: nb && nb.Phoneme !== p.Phoneme ? nb.Phoneme : '' };
      });
      for (let i = ph.length - 1; i >= 0 && !VOW.test(ph[i].p); i--) ph[i].end = 1;
      const ps = (wp.Feedback || {}).Prosody || {}, et = (o, t) => ((o || {}).ErrorTypes || []).includes(t) ? 1 : 0;
      return { mt: et(ps.Intonation, 'Monotone'), ub: et(ps.Break, 'UnexpectedBreak'), o: (w.Offset || 0) / 1e7, du: (w.Duration || 0) / 1e7, w: w.Word, s: Math.round(wp.AccuracyScore || 0), e: wp.ErrorType || 'None', ph };
    });
    const zz = words.filter(w => w.du), dur = zz.length > 1 ? zz[zz.length - 1].o + zz[zz.length - 1].du - zz[0].o : 0;
    return { dur, text: n.Display || j.DisplayText || '', score: Math.round(P.PronScore || 0), acc: Math.round(P.AccuracyScore || 0), flu: Math.round(P.FluencyScore || 0), pro: P.ProsodyScore == null ? null : Math.round(P.ProsodyScore), words };
  }

  /* ---------- gọi AI ---------- */
  async function openai(path, body, key) {
    let r; try { r = await fetch('https://api.openai.com/v1/' + path, { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { throw err('Không nối được tới OpenAI. Kiểm tra mạng, hoặc trình duyệt đang chặn.', 'network'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw oaErr(r.status, j.error && j.error.message);
    return j;
  }
  function oaErr(st, m) {
    if (st === 401) return err('OpenAI không nhận key này. Kiểm tra lại trong ⚙️.', 'bad_key');
    if (st === 429 || /quota|billing|credit/i.test(m || '')) return err('Tài khoản OpenAI API hết tiền hoặc chưa nạp. Gói ChatGPT Plus không dùng được cho API.', 'quota');
    return err('OpenAI báo lỗi: ' + (m || st), 'api');
  }
  const session = (o, tr) => {
    const c = cfg(), input = { noise_reduction: { type: 'near_field' }, turn_detection: { type: 'semantic_vad', eagerness: 'low', create_response: true, interrupt_response: true } };
    if (tr) input.transcription = { model: tr, language: 'en' };
    return { type: 'realtime', model: c.model, instructions: o.instructions, output_modalities: ['audio'], audio: { input, output: { voice: c.voice, speed: o.speed || 1 } } };
  };
  async function secret(o) {
    const key = get(LS.okey); if (!key) throw err('Chưa có OpenAI key. Thêm trong ⚙️ để gọi.', 'no_key');
    let last;
    for (const tr of ['gpt-live-transcribe', 'gpt-transcribe', null]) { // model ghi lời đổi tên thì vẫn gọi được
      try { return await openai('realtime/client_secrets', { session: session(o, tr) }, key); }
      catch (e) { last = e; if (e.code !== 'api') throw e; }
    }
    throw last;
  }
  const JSON_ASK = 'The call is over. Step out of character. Look back at everything the learner (user) actually said. Reply with ONE JSON object and nothing else: {"understood":"1 short Vietnamese sentence: what you understood from the learner","good":"1 short Vietnamese sentence praising one specific thing, quoting their English words","fixes":[{"said":"exact learner phrase","better":"natural corrected version","why":"short Vietnamese reason"}],"sounds":[{"word":"English word that sounded unclear in the audio","tip":"short Vietnamese tip"}],"natural":["1 more natural English phrase they could use next time"]}. At most 2 fixes, at most 2 sounds. Only list a sound if you truly heard it was unclear; otherwise use []. Never invent quotes. If the learner barely spoke, say so kindly in "understood" and leave arrays empty.';

  async function call(o) {
    stopSay(); unlock();
    if (!window.RTCPeerConnection) throw err('Trình duyệt này không gọi được. Dùng Safari hoặc Chrome bản mới.', 'no_rtc');
    const stream = await mic(); // xin micro trước, ngay trong lần chạm
    const st = { log: [], turns: 0, sec: 0, usd: 0, muted: false }, model = cfg().model;
    let mr = null; const mc = []; try { mr = new MediaRecorder(stream); mr.ondataavailable = e => e.data.size && mc.push(e.data); mr.start(1000); } catch (e) { mr = null; }
    let pc, dc, audio, ended = false, t0 = 0, spAt = 0, twisted = false, fb = null, busyResp = false, started = false;
    const on = (n, v) => { try { o['on' + n] && o['on' + n](v); } catch (e) { console.warn(e); } };
    const send = m => { if (dc && dc.readyState === 'open') dc.send(JSON.stringify(m)); };
    const sys = t => send({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: t }] } });
    const close = () => { if (ended) return; ended = true; stream.getTracks().forEach(t => t.stop()); try { dc && dc.close(); } catch (e) {} try { pc && pc.close(); } catch (e) {} if (audio) audio.srcObject = null; };
    function speechEnd(ms) { if (!spAt) return; const s = Math.min(120, Math.max(0, (ms != null ? ms : performance.now() - t0) - spAt) / 1000); spAt = 0; st.sec += s; on('sec', st.sec); }
    function onEvent(m) {
      switch (m.type) {
        case 'input_audio_buffer.speech_started': spAt = m.audio_start_ms != null ? Math.max(1, m.audio_start_ms) : performance.now() - t0; on('state', 'you'); break;
        case 'input_audio_buffer.speech_stopped': speechEnd(m.audio_end_ms); on('state', 'think'); break;
        case 'input_audio_buffer.committed':
          st.turns++; on('turn', st.turns);
          st.log.push({ r: 'you', t: '', id: m.item_id });
          if (!twisted && o.twist && st.turns >= (o.twistAfter || 2)) { twisted = true; sys('Before your next question, naturally introduce this complication in English, in character, without reading it as a script: ' + o.twist); on('twist'); }
          break;
        case 'conversation.item.input_audio_transcription.completed': { const x = st.log.find(l => l.id === m.item_id); if (x) x.t = (m.transcript || '').trim(); on('log', st.log); break; }
        case 'response.created': busyResp = true; break;
        case 'response.output_audio_transcript.delta': on('state', 'ai'); break;
        case 'response.output_audio_transcript.done': st.log.push({ r: 'ai', t: (m.transcript || '').trim() }); on('log', st.log); break;
        case 'output_audio_buffer.stopped': on('state', 'listen'); break;
        case 'response.done': {
          busyResp = false; const r = m.response || {}, usd = costOf(model, r.usage); st.usd += usd; addUse({ usd }); on('usd', st.usd);
          if (r.metadata && r.metadata.kind === 'feedback' && fb) { const t = (r.output || []).map(i => (i.content || []).map(c => c.text || '').join('')).join(''); fb(t); }
          else if (r.status === 'failed') { const e = r.status_details && r.status_details.error; on('error', oaErr(0, e && e.message)); }
          break;
        }
        case 'error': if (fb) fb(''); else if (m.error && !/active response|cancel/i.test(m.error.message || '')) on('error', oaErr(0, m.error.message)); break;
      }
    }
    try {
      const sec = await secret(o);
      const ek = sec.value || (sec.client_secret && sec.client_secret.value);
      pc = new RTCPeerConnection();
      audio = o.audioEl || new Audio(); audio.autoplay = true; audio.setAttribute('playsinline', '');
      pc.ontrack = e => { audio.srcObject = e.streams[0]; audio.play && audio.play().catch(() => {}); };
      stream.getAudioTracks().forEach(t => pc.addTrack(t, stream));
      dc = pc.createDataChannel('oai-events');
      dc.onmessage = e => { try { onEvent(JSON.parse(e.data)); } catch (x) { console.warn(x); } };
      const opened = new Promise((res, rej) => { dc.onopen = res; pc.onconnectionstatechange = () => { if (/failed|disconnected/.test(pc.connectionState)) { const e = err('Cuộc gọi bị rớt mạng.', 'drop'); started ? (!ended && on('drop', e)) : rej(e); } }; });
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      const r = await fetch('https://api.openai.com/v1/realtime/calls', { method: 'POST', headers: { Authorization: 'Bearer ' + ek, 'Content-Type': 'application/sdp' }, body: offer.sdp }).catch(() => { throw err('Không nối được cuộc gọi. Kiểm tra mạng.', 'network'); });
      if (!r.ok) { let m = ''; try { m = (JSON.parse(await r.text()).error || {}).message; } catch (e) {} throw oaErr(r.status, m); }
      await pc.setRemoteDescription({ type: 'answer', sdp: await r.text() });
      await timeout(opened, 20000, 'Chờ nối máy quá lâu. Thử lại nhé.');
      started = true; t0 = performance.now(); addUse({ calls: 1 });
      send({ type: 'response.create', response: { instructions: 'Open the call by saying exactly this line, in character, then stop and wait: "' + o.opening + '"' } });
      on('state', 'ai');
    } catch (e) { close(); throw e; }
    return {
      st,
      mute(v) { st.muted = v; stream.getAudioTracks().forEach(t => { t.enabled = !v; }); },
      nudge(kind) {
        const T = {
          stuck: 'The learner is stuck for words. In one short friendly sentence, in character, offer ONE useful word, then ask an easier question. Do not ask them to repeat anything.',
          slow: 'The learner did not catch that. Say your last message again, slower, with simpler words. Keep speaking a bit slower from now on.',
          say: 'The learner wants a model line. Say ONE natural sentence they could answer with right now, starting with: You could say. Then go straight back to the conversation as your character.'
        };
        if (busyResp) { send({ type: 'response.cancel' }); send({ type: 'output_audio_buffer.clear' }); }
        sys(T[kind]); send({ type: 'response.create' });
      },
      async finish(want) {
        speechEnd(); addUse({ sec: st.sec }); if (mr && mr.state !== 'inactive') { const dn = new Promise(r => { mr.onstop = r; setTimeout(r, 1500); }); try { mr.stop(); await dn; st.blob = new Blob(mc, { type: mr.mimeType || 'audio/mp4' }); } catch (e) {} } stream.getAudioTracks().forEach(t => { t.enabled = false; }); audio.muted = true;
        let out = null;
        if (want && !ended && dc.readyState === 'open' && st.turns > 0) {
          if (busyResp) { send({ type: 'response.cancel' }); await new Promise(r => setTimeout(r, 500)); }
          const txt = await timeout(new Promise(res => { fb = res; send({ type: 'response.create', response: { output_modalities: ['text'], instructions: JSON_ASK, metadata: { kind: 'feedback' } } }); }), 25000, '').catch(() => '');
          out = pickJson(txt);
        }
        audio.muted = false; close(); return out;
      },
      drop: close
    };
  }
  function pickJson(t) { const a = String(t || '').indexOf('{'), b = String(t || '').lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; } }

  /* ---------- Jarvis: đọc và nghe tiếng Việt ---------- */
  const dayK = () => 'J|' + new Date().toISOString().slice(0, 10) + '|';
  setTimeout(async () => { try { const d = await cache.open(), t = d.transaction('a', 'readwrite').objectStore('a'), q = t.openKeyCursor(IDBKeyRange.bound('J|', 'J|\uffff')), k0 = dayK(); q.onsuccess = () => { const c = q.result; if (!c) return; if (!String(c.key).startsWith(k0)) t.delete(c.key); c.continue(); }; } catch (e) {} }, 6000);
  async function sayVi(text, voice, o) {
    o = o || {}; const t = ++sayTok; hush();
    unlock(); let buf, oa = /^oa:/.test(voice) && get(LS.okey), rate = o.rate || 1;
    if (oa) try { buf = await synthOa(text, voice.slice(3)); } catch (e) { if (t !== sayTok) return; o.warn && o.warn(e); oa = null; }
    if (t !== sayTok) return;
    if (!buf && !get(LS.akey)) return deviceVi(text, t, o);
    if (/^oa:/.test(voice)) voice = 'vi-VN-NamMinhNeural';
    // Azure: mỗi câu một cao độ và tốc độ hơi khác nhau, nghỉ giữa các câu, để bớt đều đều
    const PR = [['+7%', '+6%'], ['-2%', '+10%'], ['+4%', '+3%'], ['-4%', '+8%']], lines = text.split(/\n+|(?<=[.!?…])\s+/).filter(Boolean).map((s, i) => '<prosody pitch="' + PR[i % 4][0] + '" rate="' + PR[i % 4][1] + '">' + xml(s) + '</prosody>').join('<break time="420ms"/>'), body = /^vi-/.test(voice) ? lines : '<lang xml:lang="vi-VN">' + lines + '</lang>';
    if (!buf) try { buf = await synth(null, null, '<voice name="' + voice + '">' + body + '</voice>', dayK() + voice + '|' + text); }
    catch (e) { if (t !== sayTok) return; if (e.code === 'bad_key') throw e; return deviceVi(text, t, o); }
    if (t !== sayTok) return;
    // đo độ to từng 40ms để quả cầu nhịp theo giọng
    let env = [], dur = 0; try { const b = await timeout(new OfflineAudioContext(1, 24000, 24000).decodeAudioData(buf.slice(0)), 3000, 'x'), x = b.getChannelData(0), F = Math.round(b.sampleRate * .04); dur = b.duration; let pk = .01; for (let i = 0; i + F <= x.length; i += F) { let s = 0; for (let j = 0; j < F; j += 2) s += x[i + j] * x[i + j]; const v = Math.sqrt(s / F * 2); env.push(v); if (v > pk) pk = v; } env = env.map(v => v / pk); } catch (e) {}
    if (t !== sayTok) return; let iv = 0;
    try { if (oa) addUse({ usd: dur / 60 * .015 }); await playBlob(new Blob([buf], { type: 'audio/mpeg' }), rate, () => { const t0 = performance.now(); o.start && o.start((dur || text.length * .07) / rate); if (o.level && env.length) iv = setInterval(() => o.level(env[Math.floor((performance.now() - t0) * rate / 40)] || 0), 40); }); }
    finally { clearInterval(iv); o.level && o.level(0); }
  }
  // OpenAI: ra lệnh được cách nói (vùng miền, nhịp, lên xuống)
  const HANOI = `Ngôn ngữ: tiếng Việt. Giọng: người Hà Nội gốc, phát âm chuẩn miền Bắc từ chữ đầu tới chữ cuối. Phân biệt rõ dấu hỏi và dấu ngã; "v" đọc là v, không đọc thành "d"; "d", "gi", "r" đọc là z; giữ rõ âm cuối n và ng, t và c. Tuyệt đối không dùng giọng miền Nam hay giọng người nước ngoài.
Nhân vật: trợ lý riêng thông minh, ngoài 30 tuổi, thân với người nghe, điềm tĩnh mà có duyên.
Cách nói: như đang trò chuyện trực tiếp, không phải đọc văn bản. Nhịp nhanh, gọn. Ngữ điệu lên xuống rõ: nhấn vào tên việc và con số, lên giọng ở ý mới, hạ giọng ở cuối câu, chữ "nhé", "đấy", "nhỉ" nhẹ và tự nhiên.
Ngắt nghỉ: mỗi dòng là một ý riêng. Hết dòng thì nghỉ một nhịp lấy hơi, khoảng nửa giây, rồi vào ý sau bằng cao độ khác. Từ tiếng Anh đọc tự nhiên như dân văn phòng Hà Nội.`;
  async function synthOa(text, v) {
    const id = dayK() + 'oa2|' + v + '|' + text, hit = await cache.get(id, 1500); if (hit) return hit; let r;
    try { r = await timeout(fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { Authorization: 'Bearer ' + get(LS.okey), 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: v, input: text, instructions: HANOI, response_format: 'mp3' }) }), 20000, 'OpenAI đọc quá lâu.'); }
    catch (e) { throw e.code ? e : err('Không nối được tới OpenAI.', 'network'); }
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw oaErr(r.status, j.error && j.error.message); }
    const b = await r.arrayBuffer(); cache.set(id, b.slice(0)); return b;
  }
  function deviceVi(text, t, o) {
    return new Promise((res, rej) => {
      const s = window.speechSynthesis, v = s && s.getVoices().find(x => /^vi/i.test(x.lang)); if (!s || (!v && s.getVoices().length)) return rej(err('Chưa có giọng đọc. Mở tab Tiếng Anh, vào cài đặt để thêm Azure key cho máy này.', 'no_tts'));
      sess('playback'); const u = utt = new SpeechSynthesisUtterance(text); u.lang = 'vi-VN'; if (v) u.voice = v; let iv = 0; const wd = setTimeout(() => { try { s.cancel(); } catch (e) {} rej(err('Giọng của máy không chạy. Thêm Azure key ở tab Tiếng Anh nhé.', 'no_tts')); }, 4000), end = f => { clearTimeout(wd); clearInterval(iv); o.level && o.level(0); f(); };
      u.onstart = () => { clearTimeout(wd); if (t !== sayTok) { s.cancel(); return; } o.start && o.start(text.length * .07); iv = setInterval(() => o.level && o.level(.35 + .35 * Math.abs(Math.sin(performance.now() / 130))), 50); }; u.onend = () => end(res); u.onerror = e => end(() => /interrupted|canceled/.test(e.error) ? res() : rej(err('Máy chưa đọc được câu này.', 'no_tts'))); s.speak(u);
    });
  }
  // nghe một câu, chữ hiện dần; tự dừng khi im lặng. Tiếng nói được giữ lại trong lúc chờ tải bộ nhận giọng nên không mất đầu câu
  async function hear(o) {
    stopSay(); const ctx = ac(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!get(LS.akey)) return hearDevice(o);
    const stream = await mic(); let ps = null, rec = null, over = false; const wait = [];
    const src = ctx.createMediaStreamSource(stream), pr = ctx.createScriptProcessor(4096, 1, 1), step = ctx.sampleRate / 16000; let pos = 0, tail = new Float32Array(0);
    pr.onaudioprocess = e => {
      if (over) return; const a = e.inputBuffer.getChannelData(0), x = new Float32Array(tail.length + a.length); x.set(tail); x.set(a, tail.length); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); o.onLevel && o.onLevel(Math.min(1, m * 2.4));
      const out = []; while (pos + step + 1 < x.length) { let s = 0, n = 0; for (let i = Math.floor(pos); i < pos + step; i++) { s += x[i]; n++; } out.push(Math.max(-1, Math.min(1, s / n)) * 32767); pos += step; }
      const k = Math.floor(pos); tail = x.slice(k); pos -= k; const b = new Int16Array(out).buffer; if (ps) ps.write(b); else if (wait.length < 200) wait.push(b);
    };
    src.connect(pr); pr.connect(ctx.destination);
    const clean = () => { if (over) return; over = true; clearTimeout(cap); pr.onaudioprocess = null; try { src.disconnect(); pr.disconnect(); } catch (e) {} stream.getTracks().forEach(t => t.stop()); };
    const cap = setTimeout(() => ctl.stop(), 45000); let dead = false, ended = false;
    const ctl = { stop() { ended = true; clean(); if (ps) ps.close(); }, cancel() { dead = true; clean(); try { ps && ps.close(); rec && rec.close(); } catch (e) {} } };
    ctl.done = (async () => {
      try {
        const S = await sdk(); if (dead) return ''; const sc = S.SpeechConfig.fromSubscription(get(LS.akey), cfg().region); sc.speechRecognitionLanguage = o.lang || 'vi-VN';
        try { sc.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, '1100'); sc.setProperty(S.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs, '7000'); } catch (e) {}
        const p = S.AudioInputStream.createPushStream(S.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)); wait.forEach(b => p.write(b)); wait.length = 0; ps = p; if (ended) p.close();
        rec = new S.SpeechRecognizer(sc, S.AudioConfig.fromStreamInput(p)); try { const g = S.PhraseListGrammar.fromRecognizer(rec); (o.words || []).slice(0, 80).forEach(w => g.addPhrase(w)); } catch (e) {}
        rec.recognizing = (_, e) => { if (!dead && e.result.text) o.onText && o.onText(e.result.text); };
        return await timeout(new Promise((res, rej) => rec.recognizeOnceAsync(r => { if (r.reason === S.ResultReason.RecognizedSpeech) res(r.text); else if (r.reason === S.ResultReason.Canceled) { const c = S.CancellationDetails.fromResult(r); c.reason === S.CancellationReason.Error ? rej(azErr(c.errorDetails)) : rej(err('', 'nomatch')); } else rej(err('', 'nomatch')); }, e => rej(azErr(e)))), 60000, 'Nghe quá lâu, bạn thử lại nhé.');
      } finally { clean(); try { rec && rec.close(); } catch (e) {} }
    })(); ctl.done.catch(() => {});
    return ctl;
  }
  function hearDevice(o) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) throw err('Máy này chưa có Azure key để nghe. Mở tab Tiếng Anh, vào cài đặt để thêm nhé.', 'no_key');
    const r = new R(); r.lang = o.lang || 'vi-VN'; r.interimResults = true; r.maxAlternatives = 1; let t = '';
    const done = new Promise((res, rej) => { r.onresult = e => { t = [...e.results].map(x => x[0].transcript).join(' '); o.onText && o.onText(t); }; r.onend = () => t ? res(t) : rej(err('', 'nomatch')); r.onerror = e => /not-allowed|service/.test(e.error) ? rej(err('Chưa được phép dùng micro, hoặc máy chưa bật đọc chính tả.', 'no_mic')) : e.error === 'no-speech' || e.error === 'aborted' ? rej(err('', 'nomatch')) : rej(err('Máy chưa nghe được, thử lại nhé.', 'mic')); });
    done.catch(() => {}); r.start(); return { done, stop: () => r.stop(), cancel: () => r.abort() };
  }

  window.Voice = {
    sayVi, hear, warm: () => sdk().catch(() => {}),
    post: (path, body) => { const k = get(LS.okey); return k ? openai(path, body, k) : Promise.reject(err('Chưa có OpenAI key. Thêm trong ⚙️.', 'no_key')); },
    voice: (t, e) => get(LS.akey) ? synth(t, e) : Promise.resolve(null), decode: b => ac().decodeAudioData(b.slice(0)),
    cfg, setCfg, usage, long, keep, kept, scribe, squeeze, merge, say, stopSay, prefetch, unlock, record, playBlob, assess, call, pickJson, styleOf, parse, costOf,
    hasOpenAI: () => !!get(LS.okey), hasAzure: () => !!get(LS.akey),
    setOpenAI: k => put(LS.okey, k.trim()), setAzure: k => put(LS.akey, k.trim()),
    testOpenAI: () => secret({ instructions: 'test' }), testAzure: () => { unlock(); return synth('Hi! Your voice coach is ready.', 'Vui').then(b => playBlob(new Blob([b], { type: 'audio/mpeg' }))); }
  };
})();
