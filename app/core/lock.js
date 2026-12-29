/* lock.js — khóa mật khẩu cho Nhật ký và Thế giới.
   - Còn ở trong app: mở một lần là đi lại thoải mái. Rời app quá 1 phút: phải nhập lại.
   - Không lưu mật khẩu, chỉ lưu dấu vết đã băm (PBKDF2) trong docs/app_lock/cfg nên iPhone và iPad dùng chung một mật khẩu.
   - Đây là lớp khóa màn hình: dữ liệu trên máy không bị mã hóa thêm.
   - Khung (iframe) không bị xóa khi khóa nên chữ đang viết dở vẫn còn nguyên. */
(function () {
  'use strict';
  // planner trên máy tính dùng tiếng Anh, app điện thoại giữ tiếng Việt
  const EN = /planner/.test(location.pathname) ? {"Face ID hoặc Touch ID":"Face ID or Touch ID","sinh trắc học":"biometrics","Nhật ký và My World":"Journal and My World","Chưa nhận ra bạn, thử lại hoặc nhập mật khẩu nhé.":"Didn't recognise you. Try again or enter your password.","Chưa mở được bằng ":"Couldn't unlock with ",". Bạn chạm lại hoặc nhập mật khẩu nhé.":". Tap again or enter your password.","Nhật ký":"Journal","Phần riêng tư":"Your private space","Chào Tessa":"Hi Tessa"," đang khóa. Dùng ":" is locked. Use "," hoặc mật khẩu nhé.":" or your password."," đang khóa. Nhập mật khẩu để vào nhé.":" is locked. Enter your password to come in.","<button type=\"button\" class=\"go\" data-k=\"face\">Mở bằng ":"<button type=\"button\" class=\"go\" data-k=\"face\">Unlock with ","Mật khẩu":"Password","Mở bằng mật khẩu":"Unlock with password","Mở khóa":"Unlock","Quên mật khẩu":"Forgot password","Bật ":"Turn on ","Lần sau chỉ cần nhìn hoặc chạm là vào. Máy sẽ hỏi lưu một khóa đăng nhập, bạn bấm đồng ý là xong.":"Next time, just look or touch to get in. Your device will ask to save a passkey. Accept it and you're done.","Để sau":"Later","Đặt mật khẩu":"Set a password","Dùng chung cho Nhật ký và My World, trên cả iPhone và iPad. Ít nhất ":"One password for Journal and My World, on iPhone and iPad too. At least "," ký tự.":" characters.","Mật khẩu mới":"New password","Nhập lại lần nữa":"Type it again","Lưu mật khẩu":"Save password","Nhập mật khẩu tài khoản, cái bạn dùng để đăng nhập app bằng email, rồi đặt mật khẩu mới.":"Enter your account password, the one you use to sign in with email, then set a new one.","Mật khẩu tài khoản":"Account password","Tiếp tục":"Continue","Quay lại":"Back","Đóng":"Close","Chưa bật được. Bạn thử lại, hoặc bấm Để sau.":"Couldn't turn it on. Try again, or choose Later.","Sai hơi nhiều lần rồi, đợi ":"Too many tries. Wait "," giây nhé.":" seconds.","Chưa đúng, bạn thử lại nhé.":"That's not it. Try again.","Mật khẩu cần ít nhất ":"Password needs at least ","Hai lần nhập chưa giống nhau.":"The two passwords don't match.","Bạn đã đặt mật khẩu ở máy khác rồi.":"You already set a password on another device.","Máy này chưa đăng nhập. Đăng nhập trong Cài đặt trước nhé.":"This device isn't signed in. Sign in from Settings first.","Mật khẩu tài khoản chưa đúng.":"Wrong account password.","Chưa kiểm tra được, xem lại mạng nhé.":"Couldn't check. Please check your internet.","Có lỗi, bạn thử lại nhé.":"Something went wrong. Please try again.","Tắt mật khẩu cho Nhật ký và My World?":"Turn off the password for Journal and My World?"} : {}, TR = s => EN[s] || s;
  const AWAY = 60 * 1000, ITER = 210000, LEFT = 'life-lock-left', FAIL = 'life-lock-fail', MIN = 4;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  const cfg = () => Life.docs('app_lock').find(x => x.id === 'cfg' && x.hash) || null;
  const recent = () => { const n = +ls.get(LEFT), d = Date.now() - n; return n > 0 && d >= 0 && d < AWAY; };
  let open = recent();          // vừa tải lại trang trong vòng 1 phút thì không hỏi lại
  let later = false;            // "Để sau" khi chưa đặt mật khẩu
  let onLock = () => {}, onOpen = () => {}, job = null, box, busy = false;
  ls.del(LEFT);

  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function digest(pw, salt, iter) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb(salt), iterations: iter }, k, 256));
  }
  async function check(pw) { const c = cfg(); return !!c && await digest(pw, c.salt, c.iter) === c.hash; }
  async function save(pw) {
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    await Life.db.doc('app_lock/cfg').set({ salt, iter: ITER, hash: await digest(pw, salt, ITER), at: new Date().toISOString() });
  }
  /* Face ID / Touch ID: dùng khóa sinh trắc học của chính máy (WebAuthn). Mỗi máy bật một lần, app không nhận được hình khuôn mặt. */
  const FACE = 'life-lock-face', NOFACE = 'life-lock-noface';
  const faceName = () => /iPhone/.test(navigator.userAgent) ? 'Face ID' : /iPad|Macintosh/.test(navigator.userAgent) ? TR('Face ID hoặc Touch ID') : TR('sinh trắc học');
  let canFace = false;
  try { if (window.PublicKeyCredential) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(v => { canFace = v; }).catch(() => {}); } catch (e) {}
  const hasFace = () => !!ls.get(FACE);
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  async function faceOn() {
    const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Lịch của tôi' }, user: { id: rnd(16), name: TR('Nhật ký và My World'), displayName: TR('Nhật ký và My World') },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], timeout: 60000, attestation: 'none',
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' } } });
    ls.set(FACE, b64(c.rawId)); ls.del(NOFACE);
  }
  async function faceCheck() {
    const ch = rnd(32), a = await navigator.credentials.get({ publicKey: { challenge: ch, timeout: 60000, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: unb(ls.get(FACE)), transports: ['internal'] }] } });
    const got = JSON.parse(new TextDecoder().decode(a.response.clientDataJSON)), want = b64(ch).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return b64(a.rawId) === ls.get(FACE) && got.challenge === want && !!(new Uint8Array(a.response.authenticatorData)[32] & 4);
  }
  async function byFace() {
    const j = job; if (busy || !j || j.mode !== 'unlock' || !hasFace()) return;
    busy = true;
    try {
      const ok = await faceCheck(); if (job !== j) return;
      if (ok) { ls.del(FAIL); open = true; done(); onOpen(); } else say(TR('Chưa nhận ra bạn, thử lại hoặc nhập mật khẩu nhé.'));
    } catch (e) { if (job === j) say(TR('Chưa mở được bằng ') + faceName() + TR('. Bạn chạm lại hoặc nhập mật khẩu nhé.')); }
    finally { busy = false; }
  }
  const locked = () => !!cfg() && !open;
  const pass = () => cfg() ? open : later;

  const CSS = `#lock{position:fixed;inset:0;z-index:65;overflow:auto;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 24px) 24px calc(env(safe-area-inset-bottom,0px) + 24px);background:#3a0f20;color:#fbe9e6;--a:#f0b9c6;--ai:#3a0f20;--f:#5b1730;--l:#a9657c}
#lock.tab{z-index:15;bottom:calc(var(--tabH) + var(--safeB))}
#lock.world{background:#070b16;color:#e6eefb;--a:#8fb8f0;--ai:#0c1531;--f:#13224a;--l:#3d68b5}
#lock .in{width:100%;max-width:330px;text-align:center;position:relative}
#lock svg{display:block;margin:0 auto 18px}
#lock h2{margin:0;font:500 32px/1.2 "Playfair Display",Georgia,serif;letter-spacing:-.01em}
#lock p{margin:8px 0 0;font-size:15px;line-height:1.5}
#lock form{margin-top:22px;display:flex;flex-direction:column;gap:10px}
#lock input{width:100%;height:54px;padding:0 18px;border-radius:27px;border:1.5px solid var(--l);background:var(--f);color:inherit;font-size:18px;text-align:center}
#lock input::placeholder{color:inherit;opacity:.72}
#lock input:focus-visible,#lock button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
#lock .go{height:54px;border-radius:27px;background:var(--a);color:var(--ai);font-weight:600;font-size:16px}
#lock .go.alt{background:transparent;color:inherit;border:1.5px solid var(--l)}
#lock .go:disabled{opacity:.55}
#lock .ln{min-height:44px;font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:4px}
#lock .er{min-height:22px;font-weight:600;color:var(--a)}`;
  const ART = '<svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="30" fill="#fdf3ee"/><circle cx="58" cy="36" r="26" fill="var(--f)"/><g fill="var(--a)"><path d="M72 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><circle cx="14" cy="22" r="2"/><circle cx="84" cy="66" r="2"/><circle cx="20" cy="80" r="1.600"/></g></svg>';

  function el() {
    if (box) return box;
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    box = document.createElement('div'); box.id = 'lock'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'lockH');
    box.addEventListener('submit', submit);
    box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) act(b.dataset.k); });
    document.body.appendChild(box); return box;
  }
  const field = (id, ph, auto) => '<input id="' + id + '" type="password" autocomplete="' + (auto || 'off') + '" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + ph + '" aria-label="' + ph + '">';
  const link = (k, t) => '<button type="button" class="ln" data-k="' + k + '">' + t + '</button>';
  function paint(mode, msg) {
    const j = job; if (!j) return;
    j.mode = mode;
    const world = j.kind === 'thegioi', b = el(), nm = world ? 'My World' : j.kind === 'nhatky' ? TR('Nhật ký') : TR('Phần riêng tư');
    b.className = (j.tab ? 'tab ' : '') + (world ? 'world' : '');
    const T = {
      unlock: [TR('Chào Tessa'), nm + (hasFace() ? TR(' đang khóa. Dùng ') + faceName() + TR(' hoặc mật khẩu nhé.') : TR(' đang khóa. Nhập mật khẩu để vào nhé.')), (hasFace() ? TR('<button type="button" class="go" data-k="face">Mở bằng ') + faceName() + '</button>' : '') + field('lkA', TR('Mật khẩu')), hasFace() ? TR('Mở bằng mật khẩu') : TR('Mở khóa'), link('forgot', TR('Quên mật khẩu'))],
      face: [TR('Bật ') + faceName() + '?', TR('Lần sau chỉ cần nhìn hoặc chạm là vào. Máy sẽ hỏi lưu một khóa đăng nhập, bạn bấm đồng ý là xong.'), '', TR('Bật ') + faceName(), link('noface', TR('Để sau'))],
      set: [TR('Đặt mật khẩu'), TR('Dùng chung cho Nhật ký và My World, trên cả iPhone và iPad. Ít nhất ') + MIN + TR(' ký tự.'), field('lkA', TR('Mật khẩu mới'), 'new-password') + field('lkB', TR('Nhập lại lần nữa'), 'new-password'), TR('Lưu mật khẩu'), j.change ? '' : link('later', TR('Để sau'))],
      forgot: [TR('Quên mật khẩu'), TR('Nhập mật khẩu tài khoản, cái bạn dùng để đăng nhập app bằng email, rồi đặt mật khẩu mới.'), field('lkA', TR('Mật khẩu tài khoản'), 'current-password'), TR('Tiếp tục'), link('back', TR('Quay lại'))]
    }[mode];
    b.innerHTML = '<div class="in">' + ART + '<h2 id="lockH">' + T[0] + '</h2><p>' + T[1] + '</p><form novalidate>' + T[2] + '<div class="er" role="status"></div><button class="go' + (mode === 'unlock' && hasFace() ? ' alt' : '') + '">' + T[3] + '</button></form>' + T[4] + (j.tab || mode === 'face' ? '' : link('cancel', TR('Đóng'))) + '</div>';
    if (msg) say(msg);
    b.hidden = false; seal(true);
  }
  const say = t => { const e = box && box.querySelector('.er'); if (e) e.textContent = t; };
  // che + chặn gõ vào hai khung riêng tư trong lúc khóa
  function seal(on) {
    ['v-nhatky', 'v-thegioi'].forEach(id => { const v = document.getElementById(id); if (!v) return; v.inert = on; v.style.visibility = on ? 'hidden' : ''; });
    const a = document.activeElement; if (on && a && a.tagName === 'IFRAME') a.blur();
  }
  function close() { job = null; if (box) { box.hidden = true; box.innerHTML = ''; } seal(false); }
  function done() { const j = job; close(); if (j && j.then) j.then(); }

  // vừa mở bằng mật khẩu: rủ bật Face ID một lần
  function finish() { if (canFace && !hasFace() && !ls.get(NOFACE)) paint('face'); else { done(); onOpen(); } }

  function ask(o) {
    job = o;
    if (cfg()) { paint('unlock'); if (hasFace() && navigator.userActivation && navigator.userActivation.isActive) byFace(); return; }
    paint('set');
    // máy mới có thể chưa kịp nhận mật khẩu đã đặt ở máy kia
    if (Life.pull) Promise.resolve(Life.pull()).then(() => { if (job === o && o.mode === 'set' && !o.change && cfg()) paint('unlock'); }).catch(() => {});
  }
  function act(k) {
    if (!job || busy) return;
    if (k === 'face') byFace();
    else if (k === 'noface') { ls.set(NOFACE, '1'); done(); onOpen(); }
    else if (k === 'forgot') paint('forgot');
    else if (k === 'back') paint('unlock');
    else if (k === 'later') { later = true; done(); }
    else if (k === 'cancel') { close(); if (locked()) lock(); }
  }
  const fails = () => { try { return JSON.parse(ls.get(FAIL)) || { n: 0, t: 0 }; } catch (e) { return { n: 0, t: 0 }; } };
  async function submit(e) {
    e.preventDefault(); if (busy || !job) return;
    const j = job, go = e.submitter || box.querySelector('form .go:not([data-k])');
    if (j.mode === 'face') {
      busy = true; go.disabled = true;
      try { await faceOn(); if (job === j) { done(); onOpen(); } } catch (err) { if (job === j) say(TR('Chưa bật được. Bạn thử lại, hoặc bấm Để sau.')); }
      finally { busy = false; go.disabled = false; }
      return;
    }
    const A = box.querySelector('#lkA'), B = box.querySelector('#lkB'), v = A.value;
    if (!v) { A.focus(); return; }
    busy = true; go.disabled = true;
    try {
      if (j.mode === 'unlock') {
        const f = fails(), left = Math.ceil((f.t + 30000 - Date.now()) / 1000);
        if (f.n >= 5 && left > 0 && left <= 30) { say(TR('Sai hơi nhiều lần rồi, đợi ') + left + TR(' giây nhé.')); return; }
        const ok = await check(v);
        if (job !== j) return;
        if (!ok) { ls.set(FAIL, JSON.stringify({ n: f.n + 1, t: Date.now() })); A.value = ''; say(TR('Chưa đúng, bạn thử lại nhé.')); A.focus(); return; }
        ls.del(FAIL); open = true; finish();
      } else if (j.mode === 'set') {
        if (v.length < MIN) { say(TR('Mật khẩu cần ít nhất ') + MIN + TR(' ký tự.')); return; }
        if (v !== B.value) { say(TR('Hai lần nhập chưa giống nhau.')); return; }
        if (cfg() && !j.change) { paint('unlock', TR('Bạn đã đặt mật khẩu ở máy khác rồi.')); return; }
        await save(v); ls.del(FAIL); open = true; finish();
      } else {
        const s = Life.sb && (await Life.sb.auth.getSession()).data.session, em = s && s.user.email;
        if (!em) { say(TR('Máy này chưa đăng nhập. Đăng nhập trong Cài đặt trước nhé.')); return; }
        const { error } = await Life.sb.auth.signInWithPassword({ email: em, password: v });
        if (job !== j) return;
        if (error) { A.value = ''; say(/invalid login/i.test(error.message) ? TR('Mật khẩu tài khoản chưa đúng.') : TR('Chưa kiểm tra được, xem lại mạng nhé.')); return; }
        j.change = true; paint('set');
      }
    } catch (err) { console.warn('lock', err); say(TR('Có lỗi, bạn thử lại nhé.')); }
    finally { busy = false; if (box) box.querySelectorAll('.go').forEach(g => { g.disabled = false; }); }
  }

  function lock() { open = false; seal(true); onLock(); }
  // rời app: ghi giờ và che ngay; quay lại: quá 1 phút thì khóa, chưa tới thì mở lại như cũ
  let left = 0;
  function leave() { if (!cfg() || !open || left) return; left = Date.now(); ls.set(LEFT, String(left)); seal(true); }
  function back() {
    if (!left) return;
    const d = Date.now() - left; left = 0; ls.del(LEFT);
    if (d < 0 || d >= AWAY) lock(); else if (!job) seal(false);
  }
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : back());
  addEventListener('pagehide', leave);
  addEventListener('pageshow', () => { if (!document.hidden) back(); });

  window.Lock = {
    mount(o) { onLock = o.onLock; onOpen = o.onOpen; },
    has: () => !!cfg(), locked, pass, close,
    active: () => !!job,
    tab: (kind, then) => ask({ kind, tab: true, then }),
    // chạy fn nếu đang mở, không thì hỏi mật khẩu trước
    need(fn) { if (!locked()) return fn(); ask({ kind: '', then: fn }); },
    change() { this.need(() => { job = { kind: '', change: true }; paint('set'); }); },
    canFace: () => canFace, hasFace, faceName,
    face() { if (hasFace()) { this.need(() => { ls.del(FACE); ls.set(NOFACE, '1'); onOpen(); }); return; } this.need(() => { job = { kind: '' }; if (hasFace()) { close(); return; } paint('face'); }); },
    now() { if (cfg()) lock(); },
    off() { this.need(async () => { if (!confirm(TR('Tắt mật khẩu cho Nhật ký và My World?'))) return; await Life.db.doc('app_lock/cfg').delete(); ls.del(FACE); ls.del(NOFACE); later = true; onOpen(); }); }
  };
})();
