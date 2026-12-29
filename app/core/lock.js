/* lock.js — khóa mật khẩu cho Nhật ký và Thế giới.
   - Còn ở trong app: mở một lần là đi lại thoải mái. Rời app quá 1 phút: phải nhập lại.
   - Không lưu mật khẩu, chỉ lưu dấu vết đã băm (PBKDF2) trong docs/app_lock/cfg nên iPhone và iPad dùng chung một mật khẩu.
   - Đây là lớp khóa màn hình: dữ liệu trên máy không bị mã hóa thêm.
   - Khung (iframe) không bị xóa khi khóa nên chữ đang viết dở vẫn còn nguyên. */
(function () {
  'use strict';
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
    const world = j.kind === 'thegioi', b = el(), nm = world ? 'My World' : j.kind === 'nhatky' ? 'Nhật ký' : 'Phần riêng tư';
    b.className = (j.tab ? 'tab ' : '') + (world ? 'world' : '');
    const T = {
      unlock: ['Chào Tessa', nm + ' đang khóa. Nhập mật khẩu để vào nhé.', field('lkA', 'Mật khẩu'), 'Mở khóa', link('forgot', 'Quên mật khẩu')],
      set: ['Đặt mật khẩu', 'Dùng chung cho Nhật ký và My World, trên cả iPhone và iPad. Ít nhất ' + MIN + ' ký tự.', field('lkA', 'Mật khẩu mới', 'new-password') + field('lkB', 'Nhập lại lần nữa', 'new-password'), 'Lưu mật khẩu', j.change ? '' : link('later', 'Để sau')],
      forgot: ['Quên mật khẩu', 'Nhập mật khẩu tài khoản, cái bạn dùng để đăng nhập app bằng email, rồi đặt mật khẩu mới.', field('lkA', 'Mật khẩu tài khoản', 'current-password'), 'Tiếp tục', link('back', 'Quay lại')]
    }[mode];
    b.innerHTML = '<div class="in">' + ART + '<h2 id="lockH">' + T[0] + '</h2><p>' + T[1] + '</p><form novalidate>' + T[2] + '<div class="er" role="status"></div><button class="go">' + T[3] + '</button></form>' + T[4] + (j.tab ? '' : link('cancel', 'Đóng')) + '</div>';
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

  function ask(o) {
    job = o;
    if (cfg()) { paint('unlock'); return; }
    paint('set');
    // máy mới có thể chưa kịp nhận mật khẩu đã đặt ở máy kia
    if (Life.pull) Promise.resolve(Life.pull()).then(() => { if (job === o && o.mode === 'set' && !o.change && cfg()) paint('unlock'); }).catch(() => {});
  }
  function act(k) {
    if (!job || busy) return;
    if (k === 'forgot') paint('forgot');
    else if (k === 'back') paint('unlock');
    else if (k === 'later') { later = true; done(); }
    else if (k === 'cancel') { close(); if (locked()) lock(); }
  }
  const fails = () => { try { return JSON.parse(ls.get(FAIL)) || { n: 0, t: 0 }; } catch (e) { return { n: 0, t: 0 }; } };
  async function submit(e) {
    e.preventDefault(); if (busy || !job) return;
    const j = job, A = box.querySelector('#lkA'), B = box.querySelector('#lkB'), v = A.value, go = box.querySelector('.go');
    if (!v) { A.focus(); return; }
    busy = true; go.disabled = true;
    try {
      if (j.mode === 'unlock') {
        const f = fails(), left = Math.ceil((f.t + 30000 - Date.now()) / 1000);
        if (f.n >= 5 && left > 0 && left <= 30) { say('Sai hơi nhiều lần rồi, đợi ' + left + ' giây nhé.'); return; }
        const ok = await check(v);
        if (job !== j) return;
        if (!ok) { ls.set(FAIL, JSON.stringify({ n: f.n + 1, t: Date.now() })); A.value = ''; say('Chưa đúng, bạn thử lại nhé.'); A.focus(); return; }
        ls.del(FAIL); open = true; done(); onOpen();
      } else if (j.mode === 'set') {
        if (v.length < MIN) { say('Mật khẩu cần ít nhất ' + MIN + ' ký tự.'); return; }
        if (v !== B.value) { say('Hai lần nhập chưa giống nhau.'); return; }
        if (cfg() && !j.change) { paint('unlock', 'Bạn đã đặt mật khẩu ở máy khác rồi.'); return; }
        await save(v); ls.del(FAIL); open = true; done(); onOpen();
      } else {
        const s = Life.sb && (await Life.sb.auth.getSession()).data.session, em = s && s.user.email;
        if (!em) { say('Máy này chưa đăng nhập. Đăng nhập trong Cài đặt trước nhé.'); return; }
        const { error } = await Life.sb.auth.signInWithPassword({ email: em, password: v });
        if (job !== j) return;
        if (error) { A.value = ''; say(/invalid login/i.test(error.message) ? 'Mật khẩu tài khoản chưa đúng.' : 'Chưa kiểm tra được, xem lại mạng nhé.'); return; }
        j.change = true; paint('set');
      }
    } catch (err) { console.warn('lock', err); say('Có lỗi, bạn thử lại nhé.'); }
    finally { busy = false; const g = box && box.querySelector('.go'); if (g) g.disabled = false; }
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
    now() { if (cfg()) lock(); },
    off() { this.need(async () => { if (!confirm('Tắt mật khẩu cho Nhật ký và My World?')) return; await Life.db.doc('app_lock/cfg').delete(); later = true; onOpen(); }); }
  };
})();
