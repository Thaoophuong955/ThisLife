/* ui26.js — lớp giao diện mới (12/2026) cho Nhật ký, My World, Vision, Shadow.
   Chỉ đổi phần nhìn, không đụng dữ liệu. Đổi về giao diện cũ trong Cài đặt (localStorage life-ui = 'old').
   Gọi UI26.skin(kiểu) ngay sau <style>: màu viết cứng trong trang được đổi sang bảng màu mới. */
(function () {
  'use strict';
  let old = false; try { old = localStorage.getItem('life-ui') === 'old'; } catch (e) {}
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, Math.min(1, s), l]; };
  const TONE = {
    // kem + xanh navy → hồng phấn + đỏ mận, giữ nguyên độ sáng
    plum: (h, s, l) => l > .86 ? [14, .5, l] : l > .6 ? [345, Math.max(.35, s * .8), l] : [338, Math.max(.32, s * .8), l],
    // nền sáng → vũ trụ: đảo sáng tối, chỉ giữ họ màu xanh
    cosmos: (h, s, l) => { const n = .06 + (1 - l) * .9; return [218, n > .7 ? .6 : n < .2 ? .5 : .45, n]; },
    // đã tối sẵn, chỉ kéo tím và vàng về xanh
    blue: (h, s, l) => [217, s < .08 ? s : Math.min(.75, s), l]
  };
  function one(c, f) {
    let r, g, b, a = 1;
    if (c[0] === '#') { let x = c.slice(1); if (x.length < 5) x = [...x].map(y => y + y).join(''); r = parseInt(x.slice(0, 2), 16); g = parseInt(x.slice(2, 4), 16); b = parseInt(x.slice(4, 6), 16); if (x.length === 8) a = parseInt(x.slice(6), 16) / 255; }
    else { const p = c.match(/[\d.]+/g).map(Number); [r, g, b] = p; if (p[3] != null) a = p[3]; }
    const [h, s, l] = f(...hsl(r, g, b)); return 'hsl(' + Math.round(h) + ' ' + Math.round(s * 100) + '% ' + (l * 100).toFixed(1) + '%' + (a < 1 ? ' / ' + a : '') + ')';
  }
  const RE = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\([\d.,\s]+\)/gi;
  const map = (t, f) => t.replace(RE, c => one(c, f));
  const UI = window.UI26 = {
    on: !old,
    skin(tone, live) {
      if (old) return;
      const f = TONE[tone], root = document.documentElement; root.classList.add('n26', 'n26-' + tone);
      document.querySelectorAll('style').forEach(s => { s.textContent = map(s.textContent, f).replace(/'?Fraunces'?/g, '"Playfair Display"'); });
      if (!live) return;
      const seen = new WeakSet(), AT = ['style', 'fill', 'stroke', 'stop-color'];
      const fix = el => { if (seen.has(el) || el.tagName === 'IMG' || el.closest('[data-n]')) return; seen.add(el); AT.forEach(a => { const v = el.getAttribute(a); if (v && /#|rgb/.test(v) && !/url\(/.test(v)) el.setAttribute(a, map(v, f)); }); };
      new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; fix(n); n.querySelectorAll('[style],[fill],[stroke],[stop-color]').forEach(fix); }))).observe(root, { childList: true, subtree: true });
    },
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    back: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    star: (x, y, r) => { const a = +(r * .27).toFixed(1); return '<path d="M' + x + ' ' + (y - r) + 'L' + (x + a) + ' ' + (y - a) + ' ' + (x + r) + ' ' + y + ' ' + (x + a) + ' ' + (y + a) + ' ' + x + ' ' + (y + r) + ' ' + (x - a) + ' ' + (y + a) + ' ' + (x - r) + ' ' + y + ' ' + (x - a) + ' ' + (y - a) + 'z"/>'; },
    dots(w, h, n, seed) { let s = seed || 7, o = ''; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) o += '<circle cx="' + (r() * w).toFixed(0) + '" cy="' + (r() * h).toFixed(0) + '" r="' + [.7, .9, 1.2, 1.6][Math.floor(r() * 4)] + '"/>'; return '<g fill="#cfe0f7">' + o + '</g>'; },
    bow: (c1, c2, c3) => '<svg aria-hidden="true" viewBox="0 0 104 82" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="1.5" stroke-linejoin="round"><path d="M48 32C40 48 34 62 22 78l14-4 6 8c6-16 10-32 12-48z"/><path d="M56 32c8 16 14 30 26 46l-14-4-6 8C56 66 52 50 50 34z"/><path d="M50 28C36 6 12 0 5 8c-6 8-4 32 4 38 9 6 30-4 41-14z"/><path d="M54 28C68 6 92 0 99 8c6 8 4 32-4 38-9 6-30-4-41-14z"/><rect x="43" y="20" width="18" height="19" rx="7" fill="' + c3 + '"/></svg>',
    // chọn ảnh từ máy, trả về danh sách file
    pick(multi) { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!multi; i.style.display = 'none'; i.onchange = () => { res([...i.files]); i.remove(); }; document.body.appendChild(i); i.click(); }); },
    shrink(file, max, q) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => res({ blob: b, url: c.toDataURL('image/jpeg', q) }), 'image/jpeg', q); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Không đọc được ảnh này')); }; im.src = u; }); }
  };
  if (!old) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,700;1,500&display=swap'; document.head.appendChild(l); }
  UI.PF = '"Playfair Display",Georgia,serif';
})();
