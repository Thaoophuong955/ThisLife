/* tone26.js — lớp giao diện chung (12/2026) cho Lịch, Tiền, Tiếng Anh, Sức khỏe và khung app.
   Mỗi app một màu chủ đạo, cùng chữ, nền kem và thẻ trắng với Nhật ký, My World, Planner. Chỉ đổi phần nhìn. */
(function () {
  'use strict';
  const me = document.currentScript, app = me.dataset.app, root = document.documentElement;
  root.classList.add('t26'); root.dataset.app = app;
  // đen tuyền → màu đậm của app; font cũ → font chung
  document.querySelectorAll('style').forEach(s => {
    s.textContent = s.textContent.replace(/:root\{color-scheme[^}]*\}/, m => m.replace(/#0b0b0b/g, '#0b0b0c')).replace(/#0b0b0b/g, 'var(--k)')
      .replace(/"Space Grotesk"(,\s*Inter)?(,\s*sans-serif)?/g, '"Playfair Display",Georgia,serif').replace(/\bInter\b/g, '"Be Vietnam Pro"').replace(/#2fae6a|#e5743f/g, 'var(--a)');
  });
  const add = (h, x) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; me.parentNode.insertBefore(l, me.nextSibling); };
  add(me.src.replace('tone26.js', 'tone26.css') + '&n=2');
  add('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Playfair+Display:wght@500;700&display=swap');
  // trong Planner thì sáng tối theo Planner
  window.t26Dark = () => { try { const d = window.parent !== window && parent.PL && parent.document.body.dataset.dark; root.style.colorScheme = d ? (d === '1' ? 'dark' : 'light') : ''; } catch (e) {} };
  window.t26Dark();
})();
