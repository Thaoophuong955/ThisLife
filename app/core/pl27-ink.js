/* pl27-ink.js — viết tay (Apple Pencil, bút cảm ứng, chuột) ngay trong các ô của planner.
   Nét nằm ở kho pl_ink, mỗi ô một bản ghi: {w: bề ngang lúc viết, s: ["<màu> <cỡ> <h nếu là highlight>;x y x y …"]}.
   Chữ gõ và chữ viết tay sống riêng: đổi chế độ không làm mất bên nào. Không dùng canvas nên phóng to vẫn nét. */
(function () {
'use strict';
const { $, esc, L, put, S, A, toast } = PL, C = 'pl_ink', M = new Map();
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
let on = ls('pl-hand') === '1', T = { t: 'pen', c: 0, w: 1, f: false }, cur = null, U = [], R = [], pend = new Map(), loaded = false;
try { Object.assign(T, JSON.parse(ls('pl-pen') || '{}')); } catch (e) {}
const WD = { pen: [1.7, 2.8, 4.6], hi: [12, 18, 26] }, INKS = ['Ink', 'Plum', 'Rose', 'Blue', 'Olive'], HIS = ['Butter', 'Blush', 'Sky', 'Sage', 'Lilac'], OKP = /^(goals|habits|reflect|trips|week|month|notes)$/;
const idOf = k => k.replace(/\|/g, '~'), rec = k => M.get(idOf(k)) || { w: 0, s: [] };
function load() { L(C).forEach(x => { if (!pend.has(x.id)) M.set(x.id, { w: x.w || 600, s: x.s || [] }); }); loaded = true; }
const need = () => { if (!loaded) load(); };

/* ---------- nét ---------- */
const nums = s => s.slice(s.indexOf(';') + 1).split(' ').map(Number);
function path(p) { if (p.length < 4) return 'M' + p[0] + ' ' + p[1] + 'l.1 0'; let d = 'M' + p[0] + ' ' + p[1]; for (let i = 2; i < p.length - 2; i += 2) d += 'Q' + p[i] + ' ' + p[i + 1] + ' ' + ((p[i] + p[i + 2]) / 2).toFixed(1) + ' ' + ((p[i + 1] + p[i + 3]) / 2).toFixed(1); return d + 'L' + p[p.length - 2] + ' ' + p[p.length - 1]; }
const draw1 = s => { const h = s.slice(0, s.indexOf(';')).split(' '); return '<path class="' + (h[2] ? 'hl' : 'k') + (+h[0] || 0) + '" stroke-width="' + (+h[1] || 2.8) + '" d="' + path(nums(s)) + '"/>'; };
const paint = r => r.s.filter(s => / h;/.test(s)).concat(r.s.filter(s => !/ h;/.test(s))).map(draw1).join('');
const box = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; r.s.forEach(s => { const p = nums(s); for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } }); return [a, b, c, d]; };
PL.hasInk = k => { need(); return rec(k).s.length > 0; };
PL.inkCount = pre => { need(); let n = 0; const q = idOf(pre); M.forEach((r, k) => { if (r.s.length && k.startsWith(q)) n++; }); return n; };
PL.inkPic = k => { need(); const r = rec(k); if (!r.s.length) return ''; const b = box(r), w = b[2] - b[0] + 10, h = b[3] - b[1] + 10; return '<svg class="ikp" role="img" aria-label="Handwritten" viewBox="' + [b[0] - 5, b[1] - 5, w, h].join(' ') + '" style="height:' + Math.round(Math.max(20, Math.min(h * .6, 64))) + 'px">' + paint(r) + '</svg>'; };
PL.hand = () => on;
PL.sheet = k => '<section class="card shc" hidden><h2>Blank page<span class="r mut">for anything that doesn\'t fit a box</span></h2><div data-ik="sheet|' + esc(k) + '" class="shp"></div></section>';
PL.handBtn = () => OKP.test(S.r) ? '<button class="pill hw' + (on ? ' on' : '') + '" data-a="hand" aria-pressed="' + on + '" aria-label="Write by hand">' + PL.ic('pen') + 'Handwrite</button>' : '';

/* ---------- gắn vùng viết vào từng ô ---------- */
function keyOf(h) {
 if (h.dataset.ik) return h.dataset.ik; if (h.dataset.ml) return 'pl_mp|' + h.dataset.ml;
 if (h.dataset.top != null) return 'pl_day|' + (S.id || PL.today()) + '|top' + h.dataset.top;
 if (h.dataset.mtop) return 'pl_day|' + h.dataset.mtop + '|top' + [...document.querySelectorAll('[data-mtop]')].indexOf(h);
 return h.dataset.auto;
}
const empty = h => h.tagName === 'UL' ? ![...h.querySelectorAll('input')].some(i => i.value.trim()) : h.tagName === 'DIV' ? true : !h.value.trim();
const baseH = h => h.tagName === 'DIV' ? 720 : h.tagName === 'UL' ? 170 : h.tagName === 'INPUT' ? 54 : h.closest('.ed') ? Math.round(innerHeight * .62) : h.matches('.tall') ? 272 : h.matches('.g:not(.mid)') ? 102 : 136;
function size(b) { const r = rec(b.dataset.ink), w = b.clientWidth; if (!w) return; const k = r.s.length ? w / r.w : 1, one = b.classList.contains('one'), e = r.s.length ? box(r)[3] * k : 0, base = +b.dataset.base; b.style.height = Math.round(on ? (one ? Math.max(base, e > base + 6 ? e + 8 : 0) : Math.max(base, e + 68)) : e + 12) + 'px'; b.firstChild.firstChild.setAttribute('transform', 'scale(' + k.toFixed(4) + ')'); }
function fill(b) { b.firstChild.firstChild.innerHTML = paint(rec(b.dataset.ink)); size(b); }
function up() {
 need(); const pg = $('page'), ok = OKP.test(S.r) && !!pg.children.length; document.body.classList.toggle('hand', on && ok);
 if (ok) pg.querySelectorAll('textarea[data-auto],input[data-auto],[data-ml],[data-top],[data-mtop],[data-ik]').forEach(h => {
  const k = keyOf(h); if (!k) return;
  if (h.matches('.cell')) { h.parentNode.querySelectorAll('.ikp').forEach(x => x.remove()); h.insertAdjacentHTML('afterend', PL.inkPic(k)); return; }
  if (h.matches('[type=date],[type=number],[inputmode]') || (h.closest('table') && !h.closest('.cyt')) || (h.closest('.ed') && h.tagName === 'INPUT') || h.closest('form') || /\|name$/.test(h.dataset.auto || '')) return;
  const has = rec(k).s.length > 0; let b = h._ink;
  if (!on && !has) { if (b) { b.remove(); h._ink = null; } h.classList.remove('ih'); }
  else {
   if (!b) { b = document.createElement('div'); b.className = 'ink' + (h.tagName === 'INPUT' ? ' one' : h.tagName === 'DIV' ? ' dot' : ''); b.innerHTML = '<svg aria-hidden="true"><g></g></svg>'; b.dataset.ink = k; b.dataset.base = baseH(h); h._ink = b;
    if (h.tagName === 'INPUT') { const s = document.createElement('span'); s.className = 'ikw'; h.replaceWith(s); s.append(h, b); } else h.tagName === 'DIV' ? h.append(b) : h.after(b); }
   h.classList.toggle('ih', h.tagName !== 'DIV' && empty(h) && document.activeElement !== h); fill(b);
   if (h.tagName === 'TEXTAREA' && !h.matches('.g')) { h.style.height = 'auto'; h.style.minHeight = on ? '0' : ''; h.style.height = on ? h.scrollHeight + 2 + 'px' : ''; }
  }
  if (h.tagName === 'DIV') h.closest('.shc').hidden = !on && !has;
 });
 bar(on && ok);
}
PL.inkUp = up;
addEventListener('resize', () => document.querySelectorAll('#page .ink').forEach(size));

/* ---------- lưu ---------- */
function save(id) { clearTimeout((pend.get(id) || {}).t); const run = () => { pend.delete(id); const r = M.get(id); put(C, id, { w: r.w, s: r.s, updated: PL.stamp() }); }; pend.set(id, { t: setTimeout(run, 1200), run }); }
const flush = () => [...pend.values()].forEach(x => { clearTimeout(x.t); x.run(); });
addEventListener('pagehide', flush); addEventListener('hashchange', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
function set(k, r, log) { const id = idOf(k), old = M.get(id) || { w: 0, s: [] }; if (log) { U.push([k, old, r]); if (U.length > 80) U.shift(); R = []; } M.set(id, r); save(id); document.querySelectorAll('#page .ink').forEach(b => { if (b.dataset.ink === k) fill(b); }); hist(); }
const step = (a, b, i) => { const x = a.pop(); if (!x) return; b.push(x); set(x[0], x[i], false); };

/* ---------- bút ---------- */
const at = (b, e) => { const r = b.getBoundingClientRect(), k = cur.k; return [Math.round((e.clientX - r.left) / k * 10) / 10, Math.round((e.clientY - r.top) / k * 10) / 10]; };
function rub(b, e) { const r = rec(b.dataset.ink), [x, y] = at(b, e), R2 = (12 / cur.k) ** 2; const s = r.s.filter(z => { const p = nums(z); for (let i = 0; i < p.length; i += 2) { if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < R2) return false; if (i && Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) > 8) { const l = (p[i] - p[i - 2]) ** 2 + (p[i + 1] - p[i - 1]) ** 2, t = Math.max(0, Math.min(1, ((x - p[i - 2]) * (p[i] - p[i - 2]) + (y - p[i - 1]) * (p[i + 1] - p[i - 1])) / l)); if ((p[i - 2] + t * (p[i] - p[i - 2]) - x) ** 2 + (p[i - 1] + t * (p[i + 1] - p[i - 1]) - y) ** 2 < R2) return false; } } return true; }); if (s.length !== r.s.length) { M.set(idOf(b.dataset.ink), { w: r.w, s }); b.firstChild.firstChild.innerHTML = paint({ s }); } }
let hinted = false, tap = null;
document.addEventListener('pointerdown', e => {
 if (cur) return; const pen = e.pointerType === 'pen';
 if (!on) { if (pen && OKP.test(S.r) && !ls('pl-penhint')) { ls('pl-penhint', '1'); setTimeout(() => toast('Want to write by hand here?', 'Turn it on', () => A.hand()), 50); } return; }
 const b = e.target.closest && e.target.closest('#page .ink'); if (!b) return;
 if (e.pointerType === 'touch' && !T.f) { tap = [e.clientX, e.clientY]; return; }
 if (e.button !== 0 && e.button !== 5) return; e.preventDefault(); if (PL.typing()) document.activeElement.blur();
 const k = b.dataset.ink, r = rec(k), er = T.t === 'rub' || e.button === 5; if (!r.s.length) M.set(idOf(k), { w: b.clientWidth, s: [] });
 cur = { b, k: b.clientWidth / rec(k).w, id: e.pointerId, er, was: rec(k), p: [], pr: 0, n: 0 }; try { b.setPointerCapture(e.pointerId); } catch (x) {}
 if (er) { rub(b, e); return; }
 cur.el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); cur.el.setAttribute('class', (T.t === 'hi' ? 'hl' : 'k') + T.c); cur.el.setAttribute('stroke-width', WD[T.t][T.w]); b.firstChild.firstChild.append(cur.el); add(e);
});
function add(e) { const [x, y] = at(cur.b, e), p = cur.p, n = p.length; cur.pr += e.pointerType === 'pen' ? e.pressure || .5 : .5; cur.n++; if (n && Math.hypot(x - p[n - 2], y - p[n - 1]) < 1.3) return; p.push(x, y); }
document.addEventListener('pointermove', e => { if (!cur || e.pointerId !== cur.id) return; const E = e.getCoalescedEvents ? e.getCoalescedEvents() : [], a = E.length ? E : [e]; if (cur.er) { a.forEach(x => rub(cur.b, x)); return; } a.forEach(add); cur.el.setAttribute('d', path(cur.p)); });
function end(e) {
 if (tap && e.pointerType === 'touch') { if (e.type === 'pointerup' && !hinted && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) { hinted = true; toast('Write with your Pencil. Fingers scroll the page.', 'Use my finger', () => { T.f = true; keep(); }); } tap = null; }
 if (!cur || e.pointerId !== cur.id) return; const c = cur, k = c.b.dataset.ink; cur = null;
 if (c.er) { const now = rec(k); M.set(idOf(k), c.was); if (now.s.length !== c.was.s.length) set(k, now, true); return; }
 const w = T.t === 'hi' ? WD.hi[T.w] : +(WD.pen[T.w] * (.65 + .7 * Math.min(1, c.pr / c.n))).toFixed(1);
 set(k, { w: c.was.w, s: c.was.s.concat([T.c + ' ' + w + (T.t === 'hi' ? ' h' : '') + ';' + c.p.join(' ')]) }, true);
}
addEventListener('pointerup', end); addEventListener('pointercancel', end);
// iPad: Pencil thì viết, ngón tay thì vẫn cuộn trang; chặn luôn Scribble trong vùng viết
['touchstart', 'touchmove'].forEach(n => document.addEventListener(n, e => { if (!on || !e.cancelable) return; const b = e.target.closest && e.target.closest('#page .ink'); if (cur || (b && (T.f || [...e.changedTouches].some(t => t.touchType === 'stylus')))) e.preventDefault(); }, { passive: false }));
document.addEventListener('click', e => { if (on && e.target.closest && e.target.closest('.ink')) e.preventDefault(); }, true);

/* ---------- thanh bút ---------- */
const I = { pen: '<path d="M4 20l1-4.500L16 4.500a2 2 0 0 1 3 0l.500.500a2 2 0 0 1 0 3L8.500 19z"/>', hi: '<path d="M9 13l6 -9 5 3.500-6 9zM9 13l5 3.500-2.500 2H7zM4 21h9"/>', rub: '<path d="M4 15l9-10 7 6-7.500 8.500H8zM8.500 10l7 6.200M7 20h13"/>', undo: '<path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3"/>', redo: '<path d="M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h3"/>', hand: '<path d="M9 12V5.500a1.500 1.500 0 0 1 3 0V11l5 1.200a2.500 2.500 0 0 1 2 2.800l-.7 5H10l-4.500-5.500a1.500 1.500 0 0 1 2.300-1.900z"/>' };
const sv = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';
const keep = () => { ls('pl-pen', JSON.stringify(T)); bar(true); };
function hist() { const b = $('pens'); if (!b) return; b.querySelector('[data-v=undo]').disabled = !U.length; b.querySelector('[data-v=redo]').disabled = !R.length; }
function bar(show) {
 let b = $('pens'); if (!show) { if (b) b.remove(); document.body.classList.remove('fing'); return; } if (!b) { b = document.createElement('div'); b.id = 'pens'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Pen tools'); document.body.append(b); }
 document.body.classList.toggle('fing', T.f); const hi = T.t === 'hi', B = (a, v, n, h, p) => '<button data-a="' + a + '" data-v="' + v + '" aria-label="' + n + '" title="' + n + '"' + (p == null ? '' : ' aria-pressed="' + p + '" class="' + (p ? 'on' : '') + '"') + '>' + h + '</button>';
 b.innerHTML = B('pnT', 'pen', 'Pen', sv('pen'), T.t === 'pen') + B('pnT', 'hi', 'Highlighter', sv('hi'), hi) + B('pnT', 'rub', 'Eraser', sv('rub'), T.t === 'rub') + '<i></i>' + (T.t === 'rub' ? '<span class="tip">Touch a stroke to erase it</span>' : (hi ? HIS : INKS).map((n, i) => B('pnC', i, n, '<u class="' + (hi ? 'hl' : 'k') + i + '"></u>', T.c === i)).join('') + '<i></i>' + ['Fine', 'Medium', 'Bold'].map((n, i) => B('pnW', i, n, '<s style="height:' + [2, 4, 7][i] + 'px"></s>', T.w === i)).join('')) + '<i></i>' + B('pnU', 'undo', 'Undo', sv('undo')) + B('pnU', 'redo', 'Redo', sv('redo')) + B('pnF', '', 'Write with my finger', sv('hand'), T.f) + '<button class="btn s" data-a="hand">Done</button>'; hist();
}
Object.assign(A, { hand: () => { PL.flush(); on = !on; ls('pl-hand', on ? '1' : '0'); flush(); PL.draw(); }, pnT: v => { T.t = v; keep(); }, pnC: v => { T.c = +v; keep(); }, pnW: v => { T.w = +v; keep(); }, pnF: () => { T.f = !T.f; keep(); toast(T.f ? 'Finger writing is on. Scroll from outside the boxes.' : 'Fingers scroll, the Pencil writes.'); }, pnU: v => v === 'undo' ? step(U, R, 1) : step(R, U, 2) });
document.addEventListener('keydown', e => { if (on && !PL.typing() && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); A.pnU(e.shiftKey ? 'redo' : 'undo'); } });
Life.onChange(e => { if (e.colls.includes(C) && !cur) { load(); up(); } });
})();
