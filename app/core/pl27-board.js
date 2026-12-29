/* pl27-board.js — vision board khổ lớn trên máy tính: kéo, phóng, xoay, dán ảnh.
   Bảng tự do lưu ở pl_board/<main|lĩnh vực>. Ảnh và chữ gốc đọc từ vb27 (app điện thoại), không sửa vb27. */
(function () {
'use strict';
const { $, esc, L, one, put, nid, ic, V, A, S, head, go, toast, src, upload, areaN, AREA, stamp } = PL;
const W = 1600, H = 1000, R = { wealth: 'I can afford my life and my future.', career: 'I am well paid for the value I create.', health: 'Strong, flexible, energetic and alive.', beauty: 'Polished, effortless and comfortable in my own skin.', mind: 'Stay endlessly curious.', love: 'I am loved, supported and understood.', travel: 'Collect beautiful memories.', home: 'Romanticize the ordinary.', peace: 'I feel safe in the life I am building.' };
const VB = k => L('vb27').find(x => x.id === (k === 'main' ? 'main' : 'a_' + k)) || {};
const PATS = { wealth: ['croc', '#15244d'], career: ['pin', '#15244d'], health: ['dots', '#2f5fb3'], beauty: ['bow', '#a5c1e4'], mind: ['plaid', '#15244d'], love: ['heart', '#2f5fb3'], travel: ['stripe', '#2f5fb3'], home: ['ging', '#a5c1e4'], peace: ['star', '#15244d'] };
const FONT = { pf: ['Playfair', '500', '"Playfair Display",Georgia,serif'], it: ['Italic', 'italic 500', '"Playfair Display",Georgia,serif'], sc: ['Handwritten', '600', '"Dancing Script",cursive'], ss: ['Modern', '600', '"Be Vietnam Pro",sans-serif'] };
const FR = { round: 'Rounded', pola: 'Polaroid', tape: 'Taped', arch: 'Arch', circle: 'Circle', mag: 'Magazine cover', cut: 'Cut-out' };
const BG = [['#0b1430', '#1b2f63'], ['#050a18', '#0f1c40'], ['#12306b', '#2f5fb3'], ['#a5c1e4', '#dbe7f6'], ['#eef3fa', '#ffffff']];
const SK = {
 star: c => '<path d="M50 3l11 36 36 11-36 11-11 36-11-36L3 50l36-11z" fill="' + c + '"/>',
 moon: c => '<path d="M66 6a45 45 0 1 0 28 60A38 38 0 0 1 66 6z" fill="' + c + '"/>',
 planet: c => '<circle cx="50" cy="50" r="26" fill="' + c + '"/><path d="M28 62C10 74 2 83 5 87c5 6 32-6 56-27s39-42 34-48c-4-4-16 1-31 10" fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>',
 heart: c => '<path d="M50 90C16 64 6 46 6 30 6 6 38 2 50 24 62 2 94 6 94 30c0 16-10 34-44 60z" fill="' + c + '"/>',
 bow: c => '<g fill="' + c + '" stroke="#0b1430" stroke-opacity=".35" stroke-width="1.5"><path d="M46 52C36 66 30 80 18 96l16-6 6 8c8-14 12-28 14-44zM54 52c10 14 16 28 28 44l-16-6-6 8c-8-14-12-28-14-44z"/><path d="M48 46C34 20 10 14 4 22c-6 8-4 36 4 42 10 6 30-6 40-18zM52 46c14-26 38-32 44-24 6 8 4 36-4 42-10 6-30-6-40-18z"/><rect x="41" y="38" width="18" height="19" rx="7"/></g>',
 flower: c => '<g fill="' + c + '">' + [0, 72, 144, 216, 288].map(a => '<ellipse cx="50" cy="24" rx="17" ry="22" transform="rotate(' + a + ' 50 50)"/>').join('') + '</g><circle cx="50" cy="50" r="11" fill="#0b1430"/>',
 cloud: c => '<path d="M26 78a20 20 0 0 1-3-40 28 28 0 0 1 53-4 22 22 0 0 1 0 44z" fill="' + c + '"/>',
 dots: c => '<g fill="' + c + '">' + [[12, 20, 3], [34, 8, 2], [56, 26, 4], [82, 14, 3], [90, 46, 2], [20, 52, 4], [46, 58, 2], [70, 66, 3], [10, 86, 2], [38, 88, 3], [88, 88, 4]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>').join('') + '</g>'
};
let B = null, K = '', sel = null, ed = false, undo = [], sT = null, drag = null, edTxt = false, ro = null;

/* ---------- bố cục có sẵn ---------- */
let sq = 0; const im = (x, y, w, h, f, p, t, r) => ({ i: 's' + (++sq), k: 'img', x, y, w, h, r: r || 0, f: f || 'round', p: p || null, t: t || '' });
const tx = (x, y, w, h, t, o) => Object.assign({ i: 's' + (++sq), k: 'txt', x, y, w, h, r: 0, t, f: 'pf', c: '#e6eefb', s: 40, al: 'center' }, o);
const st = (n, x, y, w, c, r) => ({ i: 's' + (++sq), k: 'stk', n, x, y, w, h: w, r: r || 0, c: c || '#cfe0f7' });
function seed(k) {
 sq = 0; const m = VB('main'), a = VB(k), it = [];
 if (k === 'main') {
  const p = (z, n) => (VB(z).photos || [])[n || 0];
  it.push(im(40, 40, 360, 460, 'round', p('wealth'), areaN('wealth')), im(420, 40, 300, 220, 'round', p('career'), areaN('career')), im(420, 280, 300, 220, 'round', p('mind'), areaN('mind')), im(1260, 40, 300, 420, 'arch', p('beauty'), areaN('beauty')), im(740, 360, 240, 300, 'pola', p('travel'), areaN('travel'), -4), im(1000, 350, 240, 300, 'pola', p('love'), areaN('love'), 3), im(40, 520, 300, 440, 'round', p('health'), areaN('health')), im(740, 690, 500, 270, 'round', p('home'), areaN('home')), im(1260, 480, 300, 230, 'round', p('peace'), areaN('peace')),
   tx(740, 40, 500, 200, '2027', { s: 180, c: '#e6eefb' }), tx(740, 236, 500, 90, m.theme || 'The Life I Choose', { f: 'sc', s: 52, c: '#8fb8f0' }),
   tx(360, 520, 360, 260, 'I choose a life that feels like mine.', { f: 'it', s: 42, b: '#1b2f63' }), tx(360, 800, 360, 160, 'One day at a time', { f: 'sc', s: 50, b: '#8fb8f0', c: '#0b1430' }), tx(1260, 730, 300, 230, 'healthy\nwealthy\nin love\nat peace', { s: 36, b: '#e6eefb', c: '#15244d' }),
   st('star', 1180, 60, 58), st('star', 760, 70, 34, '#8fb8f0'), st('bow', 1330, 395, 150, '#8fb8f0', -6), st('planet', 640, 470, 96, '#a5c1e4', 8));
 } else {
  const p = a.photos || [], li = a.lines || [], tr = (a.traits || []).map(x => typeof x === 'string' ? x : x.t).filter(Boolean).slice(0, 5);
  it.push(im(40, 40, 420, 560, 'round', p[0]), im(480, 40, 330, 250, 'round', p[1]), im(480, 310, 330, 290, 'round', p[2]), im(1240, 40, 320, 440, 'arch', p[3]), im(840, 380, 250, 310, 'pola', p[4], '', -4), im(1010, 640, 250, 310, 'pola', p[5], '', 4), im(40, 620, 420, 340, 'round', p[6]), im(1290, 500, 270, 460, 'round', p[7]),
   tx(830, 40, 390, 200, a.title || areaN(k), { s: (a.title || areaN(k)).length > 16 ? 56 : 74 }), tx(830, 240, 390, 110, li[0] || R[k], { f: 'sc', s: 38, c: '#8fb8f0' }),
   tx(480, 620, 330, 340, a.quote || R[k], { f: 'it', s: (a.quote || R[k]).length > 60 ? 34 : 44, b: '#1b2f63' }), tx(1110, 500, 160, 120, li[1] || 'yes, please', { f: 'sc', s: 30, c: '#cfe0f7' }), tx(830, 720, 165, 240, tr.length ? tr.join('\n') : 'dream\nplan\nlive', { s: tr.length ? 22 : 34, b: '#e6eefb', c: '#15244d', al: 'left' }),
   st('star', 1165, 60, 54), st('bow', 1325, 440, 150, '#8fb8f0', -6), st('planet', 410, 560, 104, '#a5c1e4', 10), st('star', 1110, 400, 40, '#8fb8f0'));
 }
 return { items: it, bg: 0 };
}
const board = k => { const d = one('pl_board', k); return d && d.items ? { items: d.items, bg: d.bg || 0 } : seed(k); };
const save = now => { const k = K, b = B; clearTimeout(sT); sT = setTimeout(() => { sT = null; put('pl_board', k, { items: b.items, bg: b.bg, updated: stamp() }); }, now ? 0 : 500); };
const flushB = () => { if (sT) save(true); };
const snap = () => { undo.push(JSON.stringify(B)); if (undo.length > 60) undo.shift(); };
const get = id => B.items.find(x => x.i === id);

/* ---------- vẽ ---------- */
const url = p => /^(data:|blob:)/.test(p) ? p : src(p);
const mgs = t => Math.min(27, 130 / Math.max(1, (t || 'Tessa').length)).toFixed(1);
function item(o) {
 const s = 'left:' + o.x + 'px;top:' + o.y + 'px;width:' + o.w + 'px;height:' + o.h + 'px;transform:rotate(' + (o.r || 0) + 'deg)', c = o.i === sel ? ' sel' : '';
 let h = '';
 if (o.k === 'img') h = '<div class="fr">' + (o.p ? '<img data-ph="' + esc(o.p) + '" src="' + url(o.p) + '" alt="' + esc(o.t) + '" draggable="false">' : '<div class="em">' + ic('img') + '<span>' + esc(o.t || 'Drop a photo here') + '</span></div>') + '</div>' + (o.f === 'pola' && o.t ? '<div class="cp">' + esc(o.t) + '</div>' : o.f === 'mag' ? '<div class="mg"><b style="font-size:' + mgs(o.t) + 'cqw">' + esc((o.t || 'Tessa').toUpperCase()) + '</b><span>2027</span><em>THE RICH ERA</em><small>love &amp; money</small></div>' : '');
 else if (o.k === 'txt') h = '<div class="tb" style="' + tcss(o) + '">' + esc(o.t) + '</div>';
 else if (window.Stk && Stk.has(o.n)) h = Stk.svg(o.n, o.c, 'class="sk pp" aria-hidden="true"');
 else h = '<svg class="sk" viewBox="0 0 100 100" aria-hidden="true">' + (SK[o.n] || SK.star)(o.c) + '</svg>';
 return '<div class="it ' + (o.k === 'img' ? o.f : '') + c + '" data-it="' + o.i + '" style="' + s + '">' + h + (c && ed ? '<span class="hd rs" data-h="rs"></span><span class="hd ro" data-h="ro"></span>' : '') + '</div>';
}
const tcss = o => 'font:' + FONT[o.f][1] + ' ' + o.s + 'px/1.22 ' + FONT[o.f][2].replace(/"/g, "'") + ';color:' + o.c + ';text-align:' + (o.al || 'center') + (o.b ? ';background:' + o.b : ';padding:0');
const bgcss = n => 'background:linear-gradient(150deg,' + (BG[n] || BG[0]).join(',') + ')';
const canvas = (b, cls) => '<div class="bdw ' + (cls || '') + '" style="' + bgcss(b.bg) + '"><div class="bdc">' + (b.bg < 3 ? '<svg style="position:absolute;inset:0" width="1600" height="1000" aria-hidden="true">' + UI26.dots(W, H, 110, 5) + '</svg>' : '') + b.items.map(item).join('') + '</div></div>';
function fit() { document.querySelectorAll('.bdw').forEach(w => { const full = w.closest('.bfull'), k = full ? Math.min(innerWidth / W, innerHeight / H) : w.clientWidth / W; if (full) w.style.width = W * k + 'px'; w.style.height = H * k + 'px'; w.firstElementChild.style.transform = 'scale(' + k + ')'; w.dataset.k = k; }); }
const paint = () => { const c = document.querySelector('#v-thegioi .edit .bdc'); if (!c) return; const w = c.parentNode; w.outerHTML = canvas(B); fit(); tools(); };

/* ---------- trang ---------- */
V.vision = () => {
 const k = S.id; if (k && k !== 'main' && !AREA.some(a => a[0] === k)) { go('vision'); return; }
 if (sT && K !== (k || 'main')) flushB();
 if (K !== (k || 'main') || !B || !busy()) { if (K !== (k || 'main')) { undo = []; sel = null; } K = k || 'main'; B = board(K); }
 $('page').innerHTML = ''; const v = $('v-thegioi'), acts = '<button class="btn o" data-a="bFull">' + ic('full') + 'Full screen</button><button class="btn o" data-a="bPng">' + ic('down') + 'Save as wallpaper</button><button class="btn" data-a="bEd">' + (ed ? 'Done' : ic('pen') + 'Decorate board') + '</button>';
 if (!k || k === 'main') {
  head('Vision board', esc(VB('main').theme || 'The Life I Choose') + ' · 2027');
  v.innerHTML = '<div class="btool" id="btool">' + acts + '</div><div class="' + (ed ? 'edit' : '') + '" id="bhost">' + canvas(B) + '</div><div class="h2"><span>Nine areas</span></div><div class="cards">' + AREA.map(a => { const p = (one('pl_board', a[0]) || { items: [] }).items.filter(x => x.p).map(x => x.p)[0] || (VB(a[0]).photos || [])[0], n = PL.goals().filter(g => g.area === a[0] && !g.done).length; return '<button class="vac" data-a="go" data-v="vision/' + a[0] + '">' + (p ? PL.pic(p) : Fold.fill(...PATS[a[0]])) + '<b style="color:#fff">' + a[1] + '</b><small>' + (n ? n + ' goals' : esc(R[a[0]])) + '</small></button>'; }).join('') + '</div>';
 } else {
  const x = VB(k), G = PL.goals().filter(g => g.area === k), old = x.goals || [];
  head(areaN(k), esc(R[k])); const tab = S.vt === 'more' ? 'more' : 'board';
  v.innerHTML = '<div class="tabs"><button data-a="vt" data-v="board" class="' + (tab === 'board' ? 'on' : '') + '" aria-pressed="' + (tab === 'board') + '">Board</button><button data-a="vt" data-v="more" class="' + (tab === 'more' ? 'on' : '') + '" aria-pressed="' + (tab === 'more') + '">Traits, stories, questions</button></div>' + (tab === 'more' ? '<iframe title="' + esc(areaN(k)) + '" src="vision.html?v=5#a-' + k + '" style="width:100%;height:calc(100vh - 210px);min-height:520px;border:1px solid var(--line);border-radius:22px;background:#0a1126"></iframe>' :
   '<div class="btool" id="btool">' + acts + '</div><div class="' + (ed ? 'edit' : '') + '" id="bhost">' + canvas(B) + '</div><div class="h2"><span>Goals in this area</span><span class="r"><button class="btn s" data-a="goalNew" data-v="' + k + '">' + ic('plus') + 'Add goal</button></span></div>' + (G.length ? '<div class="cards">' + G.map(PL.gcard).join('') + '</div>' : '') + (old.length ? '<section class="card" style="margin-top:18px"><h2>Written on my phone</h2>' + old.map(g => '<div class="stl' + (g.done ? ' dn' : '') + '"><span>' + esc(g.t) + '</span></div>').join('') + '</section>' : '') + (G.length || old.length ? '' : '<section class="card"><p class="empty">No goals yet. Look at the board above. Which one do I want to reach first?</p></section>'));
 }
 fit(); if (ed) tools(); if (!ro) { ro = new ResizeObserver(fit); ro.observe($('main')); }
};
function tools() {
 const b = $('btool'); if (!b || !ed) return; b.classList.add('on'); const o = sel && get(sel), sw = ['#e6eefb', '#8fb8f0', '#2f5fb3', '#15244d', '#0b1430'], dot = (c, a, on) => '<button class="sw" data-a="' + a + '" data-v="' + c + '" style="background:' + (c || 'transparent') + (on ? ';outline:3px solid var(--acc);outline-offset:2px' : '') + '" aria-label="' + (c ? 'Colour ' + c : 'No background') + '"></button>';
 const bt = (a, i, t, v) => '<button class="btn o s" data-a="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + (i ? ic(i) : '') + t + '</button>';
 if (b.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
 b.innerHTML = '<button class="btn" data-a="bEd">Done</button>' + bt('bImg', 'img', 'Add photos') + bt('bTxt', 'text', 'Add text') + bt('bTray', 'heart', 'Sticker') + bt('bBg', '', 'Change background') + (undo.length ? bt('bUn', 'undo', 'Undo') : '') + bt('bReset', '', 'Template layout') +
  (o ? '<div style="flex-basis:100%;height:0"></div>' + (o.k === 'img' ? bt('bPick', 'img', o.p ? 'Change photo' : 'Choose photo') + Object.keys(FR).map(f => '<button class="chip' + (o.f === f ? ' on' : '') + '" data-a="bFr" data-v="' + f + '">' + FR[f] + '</button>').join('') + (o.f === 'pola' || o.f === 'mag' ? '<input style="width:180px" data-bt="' + o.i + '" value="' + esc(o.t) + '" placeholder="' + (o.f === 'mag' ? 'Magazine title' : 'Caption') + '" aria-label="Text on the frame">' : '') : o.k === 'txt' ? '<textarea style="width:280px;min-height:44px;height:44px" data-bt="' + o.i + '" aria-label="Text content">' + esc(o.t) + '</textarea>' + Object.keys(FONT).map(f => '<button class="chip' + (o.f === f ? ' on' : '') + '" data-a="bFt" data-v="' + f + '">' + FONT[f][0] + '</button>').join('') + bt('bSz', '', 'A−', '-1') + bt('bSz', '', 'A+', '1') + '<span class="row" style="gap:6px"><small>Text</small>' + sw.map(c => dot(c, 'bCo', o.c === c)).join('') + '</span><span class="row" style="gap:6px"><small>Background</small>' + [''].concat(sw).map(c => dot(c, 'bBk', (o.b || '') === c)).join('') + '</span>' : '<span class="row" style="gap:6px;flex-wrap:wrap">' + (window.Stk && Stk.has(o.n) ? [Stk.S[o.n][2]].concat(PL.STC.filter(c => c !== Stk.S[o.n][2])) : sw).map(c => dot(c, 'bCo', o.c === c)).join('') + '</span>') + bt('bZ', '', 'Bring forward', '1') + bt('bZ', '', 'Send back', '-1') + bt('bDup', 'copy', 'Duplicate') + '<button class="lnk bad" data-a="bDel">Delete</button>' : '<span class="mut sm">Click an item to edit it. You can also drag photos from your computer straight onto the board.</span>');
}
const mut = f => { snap(); f(sel && get(sel)); save(); paint(); };
const addIt = o => mut(() => { B.items.push(o); sel = o.i; });
function addStk(n, c, e) { if (!ed || S.r !== 'vision') return; const z = Stk.has(n) ? Stk.size(n) : [100, 100], k = (Stk.has(n) ? (z[0] > z[1] * 1.6 ? 230 : 170) : 110) / Math.max(z[0], z[1] * .9), w = Math.round(z[0] * k), h = Math.round(z[1] * k), q = B.items.length % 7, p = e ? pt(e) : [700 + q * 44, 420 + q * 26]; addIt({ i: nid('i'), k: 'stk', n, x: Math.round(p[0] - w / 2), y: Math.round(p[1] - h / 2), w, h, r: e ? 0 : (q % 3 - 1) * 6, c: c || (Stk.has(n) ? Stk.S[n][2] : '#8fb8f0') }); }
PL.SK = SK;
async function addFiles(files, at) { files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return; const b = B, k = K; toast('Uploading ' + files.length + ' photos…'); const ids = await upload(files); if (!ids.length || K !== k) return; snap(); ids.forEach((p, n) => { const slot = !n && at && at.slot && get(at.slot); if (slot && slot.k === 'img') { slot.p = p; sel = slot.i; return; } const cut = upload.cut[p]; if (cut) { const w = cut > 1 ? 260 : Math.round(260 * cut), o = { i: nid('i'), k: 'img', x: Math.round((at ? at.x : 800) - w / 2 + n * 40), y: Math.round((at ? at.y : 480) - 120 + n * 30), w, h: Math.round(w / cut), r: 0, f: 'cut', p, t: '' }; B.items.push(o); sel = o.i; return; } const free = !at && B.items.find(o => o.k === 'img' && !o.p); if (free) { free.p = p; sel = free.i; return; } const o = { i: nid('i'), k: 'img', x: Math.round((at ? at.x : 620) - 160 + n * 40), y: Math.round((at ? at.y : 420) - 130 + n * 40), w: 320, h: 260, r: 0, f: 'round', p, t: '' }; B.items.push(o); sel = o.i; }); save(); paint(); toast('Added to the board'); }
Object.assign(A, {
 vt: v => { S.vt = v; PL.draw(); }, bEd: () => { ed = !ed; sel = null; if (!ed) { flushB(); PL.trayShut(); } const m = $('main').scrollTop; V.vision(); $('main').scrollTop = m; },
 bImg: async () => addFiles(await UI26.pick(true)), bPick: async () => { const id = sel, f = await UI26.pick(false); addFiles(f, { slot: id }); },
 bTxt: () => addIt({ i: nid('i'), k: 'txt', x: 600, y: 420, w: 400, h: 160, r: 0, t: 'Write here', f: 'pf', c: '#e6eefb', s: 54, al: 'center', b: '#2f5fb3' }), bStk: n => addIt({ i: nid('i'), k: 'stk', n, x: 740, y: 440, w: 120, h: 120, r: 0, c: '#8fb8f0' }),
 bTray: () => PL.tray(addStk, 1, async () => addFiles(await UI26.pick(true))),
 bBg: () => mut(() => B.bg = ((B.bg || 0) + 1) % BG.length), bUn: () => { const u = undo.pop(); if (u) { B = JSON.parse(u); if (sel && !get(sel)) sel = null; save(); paint(); } }, bReset: () => { if (!confirm('Rearrange to the template layout? Photos you\'ve added will go into the frames.')) return; mut(() => { const ps = B.items.filter(o => o.p).map(o => o.p), n = seed(K), have = new Set(n.items.map(o => o.p).filter(Boolean)); ps.filter(p => !have.has(p)).forEach((p, j) => { const f = n.items.find(o => o.k === 'img' && !o.p); if (f) f.p = p; else n.items.push({ i: nid('i'), k: 'img', x: 560 + j * 30, y: 360 + j * 30, w: 280, h: 240, r: 0, f: 'round', p, t: '' }); }); B = n; sel = null; }); },
 bFr: f => mut(o => o.f = f), bFt: f => mut(o => o.f = f), bSz: v => mut(o => o.s = Math.max(14, Math.min(240, Math.round(o.s * (+v > 0 ? 1.12 : .89))))), bCo: c => mut(o => o.c = c), bBk: c => mut(o => o.b = c), bZ: v => mut(o => { B.items = B.items.filter(x => x !== o); +v > 0 ? B.items.push(o) : B.items.unshift(o); }),
 bDup: () => { const o = get(sel); addIt(Object.assign({}, o, { i: nid('i'), x: o.x + 30, y: o.y + 30 })); }, bDel: () => mut(o => { B.items = B.items.filter(x => x !== o); sel = null; }),
 bFull: () => { const d = document.createElement('div'); d.className = 'bfull'; d.innerHTML = canvas(B); $('v-thegioi').appendChild(d); fit(); const x = document.createElement('button'); x.className = 'icb'; x.style.cssText = 'position:absolute;right:20px;top:20px'; x.setAttribute('aria-label', 'Close full screen'); x.innerHTML = ic('x'); d.appendChild(x); const out = () => { d.remove(); removeEventListener('keydown', k, true); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }, k = e => { if (e.key === 'Escape') { e.stopPropagation(); out(); } }; d.onclick = out; addEventListener('keydown', k, true); addEventListener('resize', fit); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); x.focus(); },
 bPng: png
});
document.addEventListener('input', e => { const id = e.target.dataset.bt; if (!id) return; const o = get(id); if (!o) return; if (!edTxt) { snap(); edTxt = true; } o.t = e.target.value; const n = document.querySelector('.edit [data-it="' + id + '"] ' + (o.k === 'txt' ? '.tb' : '.cp')); if (n) n.textContent = o.t; const mb = o.f === 'mag' && document.querySelector('.edit [data-it="' + id + '"] .mg b'); if (mb) { mb.textContent = (o.t || 'Tessa').toUpperCase(); mb.style.fontSize = mgs(o.t) + 'cqw'; } save(); });
document.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.bt) edTxt = false; });

/* ---------- kéo, phóng, xoay ---------- */
const pt = e => { const w = document.querySelector('.edit .bdw'), r = w.getBoundingClientRect(), k = +w.dataset.k; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
document.addEventListener('pointerdown', e => {
 const w = e.target.closest && e.target.closest('.bdw'); if (!w || w.closest('.bfull')) return; const t = e.target.closest('[data-it]');
 if (!ed) return; if (!t) { if (sel) { sel = null; paint(); } return; }
 if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); e.preventDefault();
 const id = t.dataset.it, was = sel === id, h = e.target.dataset.h; if (!was) { sel = id; paint(); } const o = get(id), p = pt(e); drag = { id, h: h || 'mv', p, o: Object.assign({}, o), moved: false, was, before: JSON.stringify(B) };
});
document.addEventListener('pointermove', e => {
 if (!drag) return; const p = pt(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], o = get(drag.id), a = drag.o; if (!o) return; if (!drag.moved && Math.hypot(dx, dy) < 4) return;
 if (!drag.moved) { undo.push(drag.before); drag.moved = true; }
 if (drag.h === 'mv') { o.x = Math.round(Math.max(-a.w * .7, Math.min(W - a.w * .3, a.x + dx))); o.y = Math.round(Math.max(-a.h * .7, Math.min(H - a.h * .3, a.y + dy))); }
 else if (drag.h === 'ro') { const an = q => Math.atan2(q[1] - a.y - a.h / 2, q[0] - a.x - a.w / 2) * 180 / Math.PI; let r = (a.r || 0) + an(p) - an(drag.p); r = ((Math.round(r) + 540) % 360) - 180; o.r = Math.abs(r) < 4 ? 0 : r; }
 else { const t = (a.r || 0) * Math.PI / 180, ux = dx * Math.cos(t) + dy * Math.sin(t), uy = -dx * Math.sin(t) + dy * Math.cos(t); let w = Math.max(50, a.w + ux), h = Math.max(40, a.h + uy); if (o.k === 'stk' || e.shiftKey) { const k = Math.max(w / a.w, h / a.h); w = a.w * k; h = a.h * k; } const cx = a.x + a.w / 2 + ((w - a.w) * Math.cos(t) - (h - a.h) * Math.sin(t)) / 2, cy = a.y + a.h / 2 + ((w - a.w) * Math.sin(t) + (h - a.h) * Math.cos(t)) / 2; o.w = Math.round(w); o.h = Math.round(h); o.x = Math.round(cx - w / 2); o.y = Math.round(cy - h / 2); }
 const n = document.querySelector('.edit [data-it="' + drag.id + '"]'); if (n) n.style.cssText = 'left:' + o.x + 'px;top:' + o.y + 'px;width:' + o.w + 'px;height:' + o.h + 'px;transform:rotate(' + (o.r || 0) + 'deg)';
});
const end = e => { if (!drag) return; const d = drag; drag = null; if (d.moved) { save(); tools(); return; } if (e.type === 'pointerup' && d.h === 'mv') { const o = get(d.id); if (o && o.k === 'img' && !o.p) A.bPick(); else if (o && d.was && o.k === 'txt') { const t = document.querySelector('#btool [data-bt]'); if (t) { t.focus(); t.select(); } } } };
document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
document.addEventListener('click', e => { if (ed || S.r !== 'vision' || e.target.closest('.bfull')) return; const t = e.target.closest('.bdw [data-it]'); if (!t) return; const o = get(t.dataset.it); if (o && o.k === 'img' && !o.p) { ed = true; sel = o.i; V.vision(); A.bPick(); } });
document.addEventListener('keydown', e => { if (!ed || S.r !== 'vision' || PL.typing() || !$('drawer').hidden || !$('pal').hidden) return; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); A.bUn(); return; } if (!sel) return; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); A.bDel(); } else if (e.key === 'Escape') { sel = null; paint(); } else if (/^Arrow/.test(e.key)) { e.preventDefault(); const n = e.shiftKey ? 10 : 2; mut(o => { if (e.key === 'ArrowLeft') o.x -= n; if (e.key === 'ArrowRight') o.x += n; if (e.key === 'ArrowUp') o.y -= n; if (e.key === 'ArrowDown') o.y += n; }); } });
const hasF = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
document.addEventListener('dragover', e => { if (hasF(e)) e.preventDefault(); });
document.addEventListener('drop', e => { const st = PL.stkDrag; if (st && S.r === 'vision' && e.target.closest('.edit .bdw')) { e.preventDefault(); addStk(st[0], st[1], e); return; } if (!hasF(e)) return; e.preventDefault(); if (S.r !== 'vision' || !e.target.closest('.bdw')) return; const t = e.target.closest('[data-it]'); if (!ed) { ed = true; V.vision(); } const p = pt(e), o = t && get(t.dataset.it); addFiles(e.dataTransfer.files, { x: p[0], y: p[1], slot: o && o.k === 'img' ? o.i : null }); });
document.addEventListener('paste', e => { if (S.r !== 'vision' || !ed || PL.typing()) return; const f = [...(e.clipboardData || {}).files || []]; if (f.length) { e.preventDefault(); addFiles(f); } });

/* ---------- xuất hình nền 3200×2000 ---------- */
const load = u => new Promise((r, j) => { const i = new Image(); if (!/^(data|blob):/.test(u)) i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = j; i.src = u; });
async function png() {
 toast('Putting your wallpaper together…'); const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const x = c.getContext('2d'); x.scale(2, 2); await document.fonts.ready;
 const bg = BG[B.bg] || BG[0], g = x.createLinearGradient(0, 0, W * .6, H); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); let miss = 0;
 const svg = async s => load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); if (B.bg < 3) x.drawImage(await svg('<svg xmlns="http://www.w3.org/2000/svg" width="3200" height="2000" viewBox="0 0 1600 1000">' + UI26.dots(W, H, 110, 5) + '</svg>'), 0, 0, W, H);
 for (const o of B.items) { if (o.k === 'img' && !o.p) continue; x.save(); x.translate(o.x + o.w / 2, o.y + o.h / 2); x.rotate((o.r || 0) * Math.PI / 180); x.translate(-o.w / 2, -o.h / 2);
  if (o.k === 'stk' && window.Stk && Stk.has(o.n)) { const z = Stk.size(o.n), k = Math.min(o.w / z[0], o.h / z[1]), i = await svg(Stk.svg(o.n, o.c, 'width="' + z[0] * 5 + '" height="' + z[1] * 5 + '"')); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 12; x.shadowOffsetY = 6; x.drawImage(i, (o.w - z[0] * k) / 2, (o.h - z[1] * k) / 2, z[0] * k, z[1] * k); }
  else if (o.k === 'stk') x.drawImage(await svg('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 100 100">' + (SK[o.n] || SK.star)(o.c) + '</svg>'), 0, 0, o.w, o.h);
  else if (o.k === 'txt') { if (o.b) { x.fillStyle = o.b; x.beginPath(); x.roundRect(0, 0, o.w, o.h, 20); x.fill(); } x.beginPath(); x.rect(0, 0, o.w, o.h); x.clip(); x.font = FONT[o.f][1] + ' ' + o.s + 'px ' + FONT[o.f][2]; x.fillStyle = o.c; x.textBaseline = 'middle'; x.textAlign = o.al || 'center'; const pw = o.b ? 24 : 0, mx = o.w - pw * 2, ls = []; o.t.split('\n').forEach(p => { let l = ''; p.split(' ').forEach(w => { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > mx) { ls.push(l); l = w; } else l = n; }); ls.push(l); }); const lh = o.s * 1.22; ls.forEach((l, n) => x.fillText(l, o.al === 'left' ? pw : o.w / 2, o.h / 2 + (n - (ls.length - 1) / 2) * lh)); }
  else if (o.f === 'cut') { try { const i = await load(Life.photoSrc(o.p)), k = Math.min(o.w / i.width, o.h / i.height), w = i.width * k, h = i.height * k, m = document.createElement('canvas'); m.width = Math.ceil(w * 2); m.height = Math.ceil(h * 2); const y = m.getContext('2d'); y.drawImage(i, 0, 0, m.width, m.height); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, m.width, m.height); const X = (o.w - w) / 2, Y = (o.h - h) / 2; for (let a = 0; a < 20; a++) x.drawImage(m, X + 5 * Math.cos(a * Math.PI / 10), Y + 5 * Math.sin(a * Math.PI / 10), w, h); x.drawImage(i, X, Y, w, h); } catch (e) { miss++; } }
  else { let r = [0, 0, o.w, o.h]; if (o.f === 'pola') { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.fillStyle = '#f6f8fc'; x.fillRect(0, 0, o.w, o.h); x.shadowColor = 'transparent'; r = [14, 14, o.w - 28, o.h - 72]; }
   try { const i = await load(Life.photoSrc(o.p)), k = Math.max(r[2] / i.width, r[3] / i.height); if (i.width < 2) throw 0; x.save(); x.beginPath(); if (o.f === 'circle') x.ellipse(o.w / 2, o.h / 2, o.w / 2, o.h / 2, 0, 0, 7); else x.roundRect(...r, o.f === 'arch' ? [o.w / 2, o.w / 2, 18, 18] : o.f === 'round' ? 26 : 0); x.clip(); x.drawImage(i, r[0] + (r[2] - i.width * k) / 2, r[1] + (r[3] - i.height * k) / 2, i.width * k, i.height * k); x.restore(); } catch (e) { miss++; }
   if (o.f === 'mag') { const t = (o.t || 'Tessa').toUpperCase(), g = x.createLinearGradient(0, 0, 0, o.h); g.addColorStop(0, 'rgba(30,5,14,.35)'); g.addColorStop(.35, 'rgba(30,5,14,0)'); g.addColorStop(.6, 'rgba(30,5,14,0)'); g.addColorStop(1, 'rgba(30,5,14,.6)'); x.fillStyle = g; x.fillRect(0, 0, o.w, o.h); x.fillStyle = '#fff8f4'; x.textAlign = 'center'; x.font = '700 ' + o.w * .27 + 'px "Playfair Display",serif'; const mw = x.measureText(t).width; if (mw > o.w * .92) x.font = '700 ' + o.w * .27 * o.w * .92 / mw + 'px "Playfair Display",serif'; x.fillText(t, o.w / 2, o.w * .27); x.textAlign = 'left'; x.font = '700 ' + o.w * .1 + 'px "Playfair Display",serif'; x.fillText('THE RICH ERA', o.w * .06, o.h - o.w * .14); x.font = 'italic 500 ' + o.w * .065 + 'px "Playfair Display",serif'; x.fillText('love & money', o.w * .06, o.h - o.w * .06); x.textAlign = 'right'; x.font = '700 ' + o.w * .055 + 'px "Be Vietnam Pro",sans-serif'; x.fillText('2027', o.w * .94, o.w * .36); }
   if (o.f === 'tape') { x.translate(o.w / 2, 1); x.rotate(-.05); x.fillStyle = 'rgba(190,212,245,.78)'; x.fillRect(-55, -16, 110, 32); } if (o.f === 'pola' && o.t) { x.font = '600 27px "Dancing Script",cursive'; x.fillStyle = '#14213f'; x.textAlign = 'center'; x.fillText(o.t, o.w / 2, o.h - 20, o.w - 28); } }
  x.restore(); }
 c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vision-board-' + (K === 'main' ? '2027' : K) + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(miss ? 'Saved, but ' + miss + ' photos hadn\'t loaded yet. Try again in a few seconds.' : 'Wallpaper saved'); }, 'image/png');
}
const busy = () => !!(ed || drag || sT);
window.PLB = { busy, leave() { if (PL.trayShut) PL.trayShut(); flushB(); ed = false; sel = null; drag = null; document.querySelectorAll('.bfull').forEach(d => d.remove()); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } };
addEventListener('pagehide', flushB);
})();
