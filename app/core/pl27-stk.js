/* pl27-stk.js — khay sticker, dán sticker lên trang Hôm nay, Tuần, Tháng, và trang My University */
(function () {
'use strict';
const { $, esc, L, one, put, nid, ic, V, A, S, page, head, today, addD, fmtW, fmt, cut } = PL;
PL.STC = ['#6d1534', '#eab4c0', '#d98a9a', '#b3243f', '#1b1719', '#fbf1e9', '#6b6636', '#a9bd98', '#c0905c', '#d9ad62', '#b7a6d6', '#a5c1e4', '#2f5fb3', '#15244d'];
/* ---------- khay ---------- */
const box = document.createElement('aside'); box.id = 'tray'; box.hidden = true; box.setAttribute('aria-label', 'Sticker tray'); document.body.appendChild(box);
let on = null, extra = 0, own = null, tab = 'win', col = '';
const thumb = n => Stk.has(n) ? Stk.svg(n, col || Stk.S[n][2]) : '<svg viewBox="0 0 100 100" aria-hidden="true">' + PL.SK[n](col || '#8fb8f0') + '</svg>';
function paint() {
 const T = Stk.T.concat(extra ? [['sk', 'Basic shapes']] : []), K = tab === 'sk' ? Object.keys(PL.SK) : Object.keys(Stk.S).filter(n => Stk.S[n][1] === tab), sc = box.querySelector('.tg'), y = sc && sc.dataset.t === tab ? sc.scrollTop : 0;
 box.innerHTML = '<div class="row"><h2 class="sp">Sticker</h2><button class="x" data-a="trX" aria-label="Close sticker tray">' + ic('x') + '</button></div><div class="chips">' + T.map(t => '<button class="chip' + (t[0] === tab ? ' on' : '') + '" data-a="trT" data-v="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>').join('') + '</div><div class="tc"><button data-a="trC" data-v="" class="' + (col ? '' : 'on') + '" aria-pressed="' + !col + '">Original</button>' + PL.STC.map(c => '<button data-a="trC" data-v="' + c + '" class="d' + (c === col ? ' on' : '') + '" style="background:' + c + '" aria-label="Colour ' + c + '" aria-pressed="' + (c === col) + '"></button>').join('') + '</div><div class="tg" data-t="' + tab + '">' + K.map(n => '<button draggable="true" data-a="trP" data-stk="' + n + '" data-v="' + n + '" title="' + esc(Stk.has(n) ? Stk.S[n][0] : 'Basic shapes') + '" aria-label="Add ' + esc(Stk.has(n) ? Stk.S[n][0] : n) + '">' + thumb(n) + '</button>').join('') + '</div>' + (own ? '<button class="btn o s" data-a="trO">' + ic('img') + 'My own sticker (PNG)</button>' : '') + '<p class="mut sm">Click to add, or drag it right where you want it.</p>';
 box.querySelector('.tg').scrollTop = y;
}
PL.tray = (f, ex, up) => { if (!box.hidden) { PL.trayShut(); return; } on = f; extra = ex; own = up; if (tab === 'sk' && !ex) tab = 'coq'; box.hidden = false; document.body.classList.add('tray'); paint(); setTimeout(() => dispatchEvent(new Event('resize')), 30); };
PL.trayShut = () => { if (box.hidden) return; box.hidden = true; box.innerHTML = ''; on = null; document.body.classList.remove('tray'); dispatchEvent(new Event('resize')); };
Object.assign(A, { trX: () => { PL.trayShut(); if (dec) decOff(); }, trT: v => { tab = v; paint(); }, trC: v => { col = v; paint(); }, trP: v => on && on(v, col), trO: () => own && own() });
document.addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('[data-stk]'); if (!b) return; PL.stkDrag = [b.dataset.stk, col]; e.dataTransfer.setData('text/plain', b.dataset.stk); e.dataTransfer.effectAllowed = 'copy'; });
document.addEventListener('dragover', e => { if (PL.stkDrag && e.target.closest('.bdw,#page')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
document.addEventListener('dragend', () => setTimeout(() => PL.stkDrag = null, 0));

/* ---------- dán lên trang ngày, tuần, tháng: x theo % bề ngang, y theo px ---------- */
let dec = false, sel = null, dr = null, D = null, DK = '', sv = null;
const key = () => S.r === 'reflect' ? (/^[wm]-/.test(S.id) ? S.id[0] + '_' + S.id.slice(2) : 'd_' + (S.id || today())) : S.r === 'week' ? 'w_' + PL.mon(S.d) : S.r === 'month' ? 'm_' + S.d.slice(0, 7) : '';
const store = () => { clearTimeout(sv); const k = DK, it = D; sv = setTimeout(() => { sv = null; put('pl_deco', k, { items: it, updated: PL.stamp() }); }, 400); };
const flushD = () => { if (sv) { clearTimeout(sv); sv = null; put('pl_deco', DK, { items: D, updated: PL.stamp() }); } };
addEventListener('pagehide', flushD);
PL.deco = () => {
 const k = key(); if (k !== DK) { flushD(); sel = null; if (dec && !k) dec = false; } if (k !== DK || !sv && !dr) { DK = k; D = k ? JSON.parse(JSON.stringify((one('pl_deco', k) || {}).items || [])) : []; } if (!k || !window.Stk) return;
 let b = $('deco'); if (!b) { b = document.createElement('div'); b.id = 'deco'; $('page').appendChild(b); } b.className = dec ? 'on' : ''; const W = $('page').clientWidth || 1;
 b.innerHTML = D.filter(o => Stk.has(o.n)).map(o => { const z = Stk.size(o.n); return '<div class="dk' + (dec && o.i === sel ? ' sel' : '') + '" data-dk="' + o.i + '" style="left:' + o.x + '%;top:' + o.y + 'px;width:' + o.w + 'px;height:' + Math.round(o.w * z[1] / z[0]) + 'px;transform:translate(-50%,-50%) rotate(' + (o.r || 0) + 'deg)">' + Stk.svg(o.n, o.c) + (dec && o.i === sel ? '<button class="dx" data-a="dkX" aria-label="Remove sticker">' + ic('x') + '</button><button class="dro" data-a="dkR" aria-label="Rotate">' + ic('loop') + '</button><span class="ds"></span>' : '') + '</div>'; }).join('');
};
const get = i => D.find(o => o.i === i), addD2 = (n, c, e) => { if (!dec) return; const r = $('page').getBoundingClientRect(), q = D.length % 6, z = Stk.size(n), w = z[0] > z[1] * 1.6 ? 150 : 96, x = e ? e.clientX - r.left : r.width * (.42 + q * .05), y = e ? e.clientY - r.top : $('main').scrollTop + 180 + q * 22; const o = { i: nid('k'), n, c: c || Stk.S[n][2], x: +(100 * x / r.width).toFixed(2), y: Math.round(y), w, r: (q % 3 - 1) * 7 }; D.push(o); sel = o.i; store(); PL.deco(); };
function decOff() { dec = false; sel = null; flushD(); PL.deco(); }
const shut0 = PL.trayShut; PL.trayShut = () => { shut0(); if (dec) decOff(); };
Object.assign(A, {
 stkOpen: () => { if (dec) { PL.trayShut(); return; } dec = true; PL.tray(addD2, 0, null); PL.deco(); },
 dkX: () => { D = D.filter(o => o.i !== sel); sel = null; store(); PL.deco(); }, dkR: () => { const o = get(sel); o.r = ((o.r || 0) + 15 + 180) % 360 - 180; store(); PL.deco(); }
});
document.addEventListener('drop', e => { const s = PL.stkDrag; if (!s || !dec || !e.target.closest('#page')) return; e.preventDefault(); addD2(s[0], s[1], e); });
document.addEventListener('pointerdown', e => { if (!dec || e.target.closest('button')) return; const t = e.target.closest('[data-dk]'); if (!t) { if (sel && e.target.closest('#page')) { sel = null; PL.deco(); } return; } e.preventDefault(); const o = get(t.dataset.dk), rs = e.target.classList.contains('ds'); if (sel !== o.i) { sel = o.i; } dr = { o, x: e.clientX, y: e.clientY, a: Object.assign({}, o), rs }; PL.deco(); });
document.addEventListener('pointermove', e => { if (!dr) return; const W = $('page').clientWidth, dx = e.clientX - dr.x, dy = e.clientY - dr.y; if (dr.rs) dr.o.w = Math.round(Math.max(36, Math.min(420, dr.a.w + dx + dy))); else { dr.o.x = +(dr.a.x + 100 * dx / W).toFixed(2); dr.o.y = Math.round(Math.max(0, dr.a.y + dy)); } const n = document.querySelector('[data-dk="' + dr.o.i + '"]'), z = Stk.size(dr.o.n); if (n) { n.style.left = dr.o.x + '%'; n.style.top = dr.o.y + 'px'; n.style.width = dr.o.w + 'px'; n.style.height = Math.round(dr.o.w * z[1] / z[0]) + 'px'; } });
const up = () => { if (dr) { dr = null; store(); } }; document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
document.addEventListener('keydown', e => { if (dec && sel && !PL.typing() && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); A.dkX(); } else if (dec && e.key === 'Escape') PL.trayShut(); });

/* ---------- My University: đọc bản tóm tắt chép sang mỗi sáng (coll uni) ---------- */
const UNI = 'https://claude.ai/artifact/KR7cLRPvqwSgtKSgRpUtip'; let CAT = null;
const goU = t => '<a class="btn" href="' + UNI + '" target="_blank" rel="noopener" style="text-decoration:none">' + ic('book') + t + '</a>';
// mỗi môn một họa tiết
const SUBN = { BE: 'Behavioural economics', PH: 'Philosophy', FI: 'Personal finance and investing', AI: 'AI and automation', CT: 'Critical thinking and logic', MG: 'Macroeconomics and geopolitics' };
const UF = { neu: ['bow', '#c67a86'], BE: ['leo', '#c0905c'], PH: ['botan', '#6b6636'], FI: ['croc', '#6d1534'], AI: ['quilt', '#1b1719'], CT: ['harle', '#5b3422'], MG: ['plaid', '#4a0d22'] };
V.uni = async () => {
 if (!CAT) { head('My University'); page('<p class="empty">Opening…</p>'); try { const r = await fetch('data/uni-catalog.json?v=1'); if (!r.ok) throw 0; CAT = await r.json(); } catch (e) { page('<section class="card"><p class="empty">The lesson list didn\'t load. Try again when you\'re online.</p>' + goU('Open My University') + '</section>'); return; } if (S.r !== 'uni') return; }
 const U = one('uni', 'main') || {}, dn = U.done || {}, to = U.touch || {}, t = today(), act = U.ac || [], tt = {};
 const SB = [['neu', 'Neuroscience', CAT.neu]].concat(Object.keys(CAT.sub).map(a => [a, SUBN[a] || CAT.sub[a].t, CAT.sub[a].l.map((x, i) => [a + (i + 1), x])])); CAT.som.forEach(x => tt[x[0]] = [x[1], 'The Science of Me']); SB.forEach(s => s[2].forEach(x => tt[x[0]] = [x[1], s[1]]));
 const live = s => s[0] === 'neu' || act.includes(s[0]), n = s => s[2].filter(x => dn[x[0]]).length, open = Object.keys(to).filter(k => tt[k] && !dn[k]).sort((a, b) => to[b] - to[a]), next = SB.filter(live).map(s => { const x = s[2].find(x => !dn[x[0]] && !to[x[0]]); return x && [x[1], s[1]]; }).filter(Boolean);
 const due = Object.entries(U.due || {}).filter(x => x[0] <= t).reduce((a, x) => a + x[1], 0), days = new Set(U.days || []), last = Object.entries(dn).filter(x => x[1] !== 'bo' && tt[x[0]]).sort((a, b) => a[1] < b[1] ? 1 : -1).slice(0, 5), at = U.at ? new Date(U.at) : null, tot = Object.values(dn).filter(x => x !== 'bo').length;
 const li = (a, b) => '<div class="tk"><div class="tx" style="cursor:default"><span>' + esc(a) + '</span><small>' + esc(b) + '</small></div></div>', dow = Array.from({ length: 14 }, (_, i) => addD(t, i - 13));
 head('My University', tot + ' lessons done', goU('Start learning'));
 page('<div class="g3"><section class="card"><h2>' + (open.length ? 'Continue' : 'Next lesson') + '</h2>' + (open.length ? open.slice(0, 4).map(k => li(tt[k][0], tt[k][1] + (to[k] > 1e12 ? ', paused since ' + fmtW(PL.iso(new Date(to[k]))) : ''))).join('') : '') + next.map(x => li(x[0], (open.length ? 'Next · ' : '') + x[1])).join('') + (open.length + next.length ? '' : '<p class="empty">No progress copied over yet.</p>') + '</section>' +
 '<section class="card"><h2>To review</h2>' + (due ? '<div class="st"><div><b>' + due + '</b>cards due, about ' + Math.max(1, Math.ceil(due / 2)) + ' min</div></div>' : '<p class="empty">No cards due today.</p>') + '<h3 class="mh">Just finished</h3>' + (last.map(x => li(tt[x[0]][0], fmtW(x[1]) + ' · ' + tt[x[0]][1])).join('') || '<p class="empty">No lessons yet.</p>') + '</section>' +
 '<section class="card"><h2>Last 14 days</h2><div class="udy">' + dow.map(d => '<span class="' + (days.has(d) ? 'on' : '') + (d === t ? ' nw' : '') + '" title="' + fmtW(d) + (days.has(d) ? ', studied' : '') + '">' + PL.pd(d).getDate() + '</span>').join('') + '</div><p class="mut" style="margin-top:14px">A little or a lot, it all counts.</p>' + (at && !isNaN(at) ? '<p class="mut sm" style="margin-top:8px">Progress copied at ' + at.toTimeString().slice(0, 5) + ' on ' + fmt(PL.iso(at)) + ', once every morning.</p>' : '') + '</section></div>' +
 '<div class="h2"><span>Subjects</span></div><div class="cards ucs">' + SB.sort((a, b) => live(b) - live(a)).map(s => '<section class="card uc' + (live(s) ? '' : ' usl') + '">' + Fold.svg(...(UF[s[0]] || ['dots', '#6d1534'])) + '<h2>' + esc(s[1]) + '</h2><p class="mut">' + n(s) + '/' + s[2].length + ' lessons' + (live(s) ? '' : ', saved for later') + '</p><div class="bar"><i style="width:' + 100 * n(s) / s[2].length + '%"></i></div><details data-ud="' + s[0] + '"' + (S.ud === s[0] ? ' open' : '') + '><summary>' + (live(s) ? 'See lessons' : 'Preview lessons') + '</summary><ol>' + s[2].map(x => '<li class="' + (dn[x[0]] ? 'dn' : to[x[0]] ? 'ing' : '') + '">' + esc(x[1]) + (to[x[0]] && !dn[x[0]] ? ' <b>in progress</b>' : '') + '</li>').join('') + '</ol></details></section>').join('') + '</div>');
};
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.ud; if (k) { if (e.target.open) S.ud = k; else if (S.ud === k) S.ud = ''; } }, true);
})();
