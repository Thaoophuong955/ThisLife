/* fresh.js — trình duyệt mở lại tab cũ thường lấy bản lưu sẵn. File này hỏi máy chủ bản mới nhất và tự tải lại nếu đang xem bản cũ. */
(function () {
  'use strict';
  const sig = h => [...new Set(h.match(/core\/[\w-]+\.(?:js|css)\?v=\d+/g) || [])].sort().join('|');
  // tính sau khi trang đọc xong, vì còn file nằm sau file này
  let mine = '';
  const own = () => sig([...document.querySelectorAll('script[src],link[href]')].map(x => x.getAttribute('src') || x.getAttribute('href')).join('\n'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { mine = own(); }); else mine = own();
  let last = 0;
  async function check() {
    if (Date.now() - last < 6e4 || !/^https?:/.test(location.protocol)) return; last = Date.now();
    try {
      const r = await fetch(location.pathname, { cache: 'no-store' }); if (!r.ok) return; const now = sig(await r.text());
      if (!now || !mine || now === mine || sessionStorage.getItem('fresh') === now) return;
      const go = () => { try { if (window.PL && PL.flush) PL.flush(); } catch (e) {} sessionStorage.setItem('fresh', now); setTimeout(() => location.reload(), 400); };
      // màn chào đang chạy: chưa bấm thì tải lại rồi chào từ đầu, đang có nhạc thì đợi xong mới tải lại
      const it = window.Intro && Intro.state ? Intro.state() : '';
      if (it === 'play') { last = 0; setTimeout(check, 5e3); return; } if (it === 'wait') Intro.again();
      const a = document.activeElement, dr = document.getElementById('drawer');
      if ((a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || (dr && !dr.hidden) || document.body.classList.contains('hand')) { last = 0; setTimeout(check, 9e4); return; }
      go();
    } catch (e) {}
  }
  if (document.readyState === 'complete') check(); else addEventListener('load', check);
  addEventListener('pageshow', e => { if (e.persisted) { last = 0; check(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
