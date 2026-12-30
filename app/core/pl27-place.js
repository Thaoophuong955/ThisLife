/* pl27-place.js — Trips: mỗi điểm đến là một thư mục ảnh.
   pl_place/<id>: {trip, stop, name, p, c, photos: [{id, cap}], note, created}. Điểm dừng trong chuyến đi tự có sẵn thư mục, chỉ ghi vào kho khi mở. */
(function () {
'use strict';
const { $, esc, L, one, put, nid, ic, A, FM, S, page, head, go, draw, drawer, toast, pic, upload, trips, fmt, stamp, patPick } = PL, C = 'pl_place', STEP = 48;
const LK = [['star', '#2f5fb3'], ['ging', '#eab4c0'], ['leo', '#c0905c'], ['plaid', '#4a0d22'], ['flower', '#a9bd98'], ['stripe', '#a5c1e4'], ['bow', '#6d1534'], ['dots', '#efdca0'], ['quilt', '#c67a86']];
const look = k => LK[[...String(k)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7) % LK.length];
const all = () => L(C).sort((a, b) => (a.created || '') < (b.created || '') ? -1 : 1);
// thư mục của một chuyến: theo thứ tự điểm dừng, rồi tới thư mục tự tạo
const ofTrip = t => { const P = all().filter(p => p.trip === t.id), seen = new Set(), o = []; (t.stops || []).forEach(s => { if (seen.has(s.n)) return; seen.add(s.n); o.push(P.find(p => p.stop === s.n) || { trip: t.id, stop: s.n, name: s.n, virt: true }); }); return o.concat(P.filter(p => !p.stop || !seen.has(p.stop))); };
const fold = p => { const l = look(p.name + (p.trip || '')), ph = (p.photos || [])[0], n = (p.photos || []).length; return '<button class="fd plf" data-a="' + (p.virt ? 'plMk' : 'go') + '" data-v="' + (p.virt ? esc(p.trip + '|' + p.stop) : 'trips/' + p.id) + '">' + '<span class="plw' + (ph ? ' has' : '') + '">' + (ph ? '<i>' + pic(ph.id) + '</i>' : '') + Fold.svg(p.p || l[0], p.c || l[1]) + '</span><b>' + esc(p.name || 'Untitled') + '</b><small>' + (n ? n + ' photos' : 'Add photos') + '</small></button>'; };
const plus = t => '<button class="fd plf" data-a="plNew" data-v="' + (t || '') + '"><span class="plw">' + Fold.svg('none', '#ead3d9') + '</span><b>+ New folder</b><small>Any place you like</small></button>';
PL.placeTrip = t => '<div class="h2"><span>Places</span></div><p class="mut" style="margin:-6px 0 16px">Every stop gets its own folder for photos and thoughts.</p><div class="folds">' + ofTrip(t).map(fold).join('') + plus(t.id) + '</div><section class="card" style="margin-top:22px"><h2>How this trip felt</h2><textarea class="g tall" rows="1" data-auto="pl_trip|' + t.id + '|note" placeholder="What stayed with you after you came home?" aria-label="How this trip felt">' + esc(t.note || '') + '</textarea></section>';
PL.placeAll = () => { const P = all().filter(p => (p.photos || []).length || !p.stop || (p.note || '').trim() || PL.hasInk(C + '|' + p.id + '|note')); return '<div class="h2"><span>My places</span></div><div class="folds">' + P.map(fold).join('') + plus('') + '</div>'; };
PL.placePh = t => ofTrip(t).flatMap(p => (p.photos || []).slice(0, 4).map(x => x.id)).slice(0, 16);

/* ---------- trang một nơi ---------- */
let shown = STEP, at = '', io = null;
const ph1 = (p, x) => '<figure class="plp"><button data-a="plV" data-v="' + p.id + '|' + x.id + '" aria-label="View photo' + (x.cap ? ': ' + esc(x.cap) : '') + '">' + pic(x.id, x.cap).replace('<img ', '<img loading="lazy" ') + '</button><textarea rows="1" data-cap="' + p.id + '|' + x.id + '" placeholder="Add a caption" aria-label="Caption, optional">' + esc(x.cap || '') + '</textarea></figure>';
PL.placePage = p => {
 if (at !== p.id) { at = p.id; shown = STEP; } const F = p.photos || [], t = p.trip && one('pl_trip', p.trip), sid = S.id;
 S.id = ''; head(p.name || 'Untitled', [t ? esc(t.name) + ', ' + fmt(t.from) + ' to ' + fmt(t.to || t.from) + ', ' + t.from.slice(0, 4) : '', F.length + ' photos'].filter(Boolean).join(' · '), '<button class="btn" data-a="plAdd" data-v="' + p.id + '">' + ic('plus') + 'Add photos</button><button class="pill" data-a="plEd" data-v="' + p.id + '">' + ic('pen') + 'Edit folder</button>'); S.id = sid;
 page('<button class="lnk plb" data-a="go" data-v="trips' + (t ? '/' + t.id : '') + '">' + ic('back') + 'Back to ' + (t ? esc(t.name) : 'Trips') + '</button><section class="card"><h2>How this place felt</h2><textarea class="g tall" rows="1" data-auto="' + C + '|' + p.id + '|note" placeholder="The smell of the street, who you were with, what surprised you…" aria-label="How this place felt">' + esc(p.note || '') + '</textarea></section>' +
 (F.length ? '<div class="plg">' + F.slice(0, shown).map(x => ph1(p, x)).join('') + '</div>' + (F.length > shown ? '<div class="plm"><button class="btn o" data-a="plMore">Show more photos</button></div>' : '') : '<button class="ple" data-a="plAdd" data-v="' + p.id + '">' + ic('img') + '<b>Put your photos here</b><span class="mut">Pick as many as you like, or drop them in from your computer.</span></button>'));
 document.querySelectorAll('[data-cap]').forEach(grow); PL.growAll(); if (io) io.disconnect(); const m = document.querySelector('.plm'); if (m && window.IntersectionObserver) { io = new IntersectionObserver(e => { if (e[0].isIntersecting && !PL.typing()) A.plMore(); }, { root: $('main'), rootMargin: '600px' }); io.observe(m); }
};
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
const setP = (id, f) => { const p = one(C, id); return p && put(C, id, { photos: f((p.photos || []).slice()), updated: stamp() }); };
let cT = {}; const saveCap = v => { const c = cT[v]; if (!c) return; clearTimeout(c.t); delete cT[v]; const [id, k] = v.split('|'); setP(id, l => l.map(x => x.id === k ? Object.assign({}, x, { cap: c.v.trim() }) : x)); };
const flush = () => Object.keys(cT).forEach(saveCap);
document.addEventListener('input', e => { const v = e.target.dataset.cap; if (!v) return; if (e.target.tagName === 'TEXTAREA') grow(e.target); clearTimeout((cT[v] || {}).t); cT[v] = { v: e.target.value, t: setTimeout(() => saveCap(v), 500) }; });
document.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.cap) saveCap(e.target.dataset.cap); });
addEventListener('pagehide', flush); addEventListener('hashchange', flush); addEventListener('resize', () => document.querySelectorAll('.plg [data-cap]').forEach(grow));
// tải từng nhóm nhỏ và lưu ngay sau mỗi nhóm: mất mạng giữa chừng vẫn giữ được ảnh đã lên
let busy = false;
async function add(id, files) {
 files = files.filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)); if (!files.length) return; if (busy) { toast('Still adding the last photos. Try again in a moment.'); return; } busy = true; let n = 0;
 try { for (let i = 0; i < files.length; i += 3) { if (files.length > 3) toast('Adding photos, ' + n + ' of ' + files.length); const g = files.slice(i, i + 3), r = (await Promise.all(g.map(f => upload([f])))).flat(); if (r.length) { flush(); await setP(id, l => l.concat(r.map(x => ({ id: x, cap: '' })))); n += r.length; } if (r.length < g.length) { if (n) setTimeout(() => toast(n + ' of ' + files.length + ' photos added. Add the rest again.'), 3300); return; } } toast(n === 1 ? 'Photo added' : n + ' photos added'); } finally { busy = false; }
}
const here = () => S.r === 'trips' && S.id && one(C, S.id);
document.addEventListener('dragover', e => { if (here() && [...(e.dataTransfer || {}).types || []].includes('Files')) { e.preventDefault(); document.body.classList.add('pldrop'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('pldrop'); });
document.addEventListener('drop', e => { document.body.classList.remove('pldrop'); const p = here(); if (p && e.dataTransfer.files.length) { e.preventDefault(); add(p.id, [...e.dataTransfer.files]); } });

/* ---------- xem ảnh toàn màn hình ---------- */
let v = null;
function view() { let b = $('plv'); if (!v) { if (b) b.remove(); return; } const p = one(C, v.id), F = p ? p.photos || [] : [], i = F.findIndex(x => x.id === v.k); if (i < 0) { v = null; view(); return; } const x = F[i]; if (!b) { b = document.createElement('div'); b.id = 'plv'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Photo'); b.tabIndex = -1; document.body.append(b); let sx = null; b.addEventListener('pointerdown', e => { sx = e.target.tagName === 'IMG' ? e.clientX : null; }); b.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 60) step(e.clientX < sx ? 1 : -1); sx = null; }); }
 b.innerHTML = '<div class="tp"><span>' + (i + 1) + ' / ' + F.length + '</span><span class="sp"></span>' + (i ? '<button class="pvb" data-a="plTop">Use as cover</button>' : '<span class="pvb">Cover photo</span>') + '<button class="pvb" data-a="plDel">Remove</button><button class="pvi" data-a="plX" aria-label="Close">' + ic('x') + '</button></div><div class="md">' + (i ? '<button class="pvi l" data-a="plS" data-v="-1" aria-label="Previous photo">' + ic('back') + '</button>' : '') + pic(x.id, x.cap).replace('<img ', '<img draggable="false" ') + (i < F.length - 1 ? '<button class="pvi r" data-a="plS" data-v="1" aria-label="Next photo">' + ic('go') + '</button>' : '') + '</div><input data-cap="' + v.id + '|' + x.id + '" value="' + esc(x.cap || '') + '" placeholder="Add a caption" aria-label="Caption, optional">'; if (!b.contains(document.activeElement)) b.focus(); }
const step = d => { flush(); const F = (one(C, v.id) || {}).photos || [], i = F.findIndex(x => x.id === v.k) + d; if (F[i]) { v.k = F[i].id; view(); } };
document.addEventListener('keydown', e => { if (!v) return; const inp = e.target.tagName === 'INPUT'; if (e.key === 'Escape') { e.preventDefault(); A.plX(); } else if (e.key === 'Enter' && inp) e.target.blur(); else if (!inp && e.key === 'ArrowRight') step(1); else if (!inp && e.key === 'ArrowLeft') step(-1); else return; e.stopPropagation(); }, true);
addEventListener('hashchange', () => { v = null; view(); });

Object.assign(A, {
 plMore: () => { const s = $('main').scrollTop; shown += STEP; draw(); $('main').scrollTop = s; },
 plMk: async k => { const i = k.indexOf('|'), t = k.slice(0, i), n = k.slice(i + 1), old = all().find(p => p.trip === t && p.stop === n), id = old ? old.id : nid('w'); if (!old) { const l = look(n + t); await put(C, id, { trip: t, stop: n, name: n, p: l[0], c: l[1], photos: [], note: '', created: stamp() }); } go('trips', id); },
 plNew: t => { drawer('New folder', '<form data-f="plSave"><label class="f"><span>Place</span><input name="n" required placeholder="e.g. West Lake, Hangzhou"></label><label class="f"><span>Trip</span><select name="t"><option value="">No trip</option>' + trips().map(x => '<option value="' + x.id + '"' + (x.id === t ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label><button class="btn" style="margin-top:20px">Create folder</button></form>'); },
 plEd: id => { const p = one(C, id); if (!p) return; const l = look(p.name + (p.trip || '')); drawer('Edit folder', '<div style="width:200px;margin:0 auto">' + Fold.svg(p.p || l[0], p.c || l[1]) + '</div><label class="f"><span>Place</span><input data-auto="' + C + '|' + id + '|name" value="' + esc(p.name || '') + '"></label><label class="f"><span>Trip</span><select data-set="' + C + '|' + id + '|trip"><option value="">No trip</option>' + trips().map(x => '<option value="' + x.id + '"' + (x.id === p.trip ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' + patPick(p.p || l[0], p.c || l[1], 'dc', C + '|' + id) + '<div class="row" style="margin-top:22px"><button class="btn" data-a="shut">Done</button><span class="sp"></span><button class="lnk bad" data-a="plRm" data-v="' + id + '">Delete folder</button></div>', () => A.plEd(id)); },
 plRm: id => { const p = one(C, id); PL.closeDrawer(); PL.del(C, id, 'folder ' + (p.name || '')); go('trips', p.trip && one('pl_trip', p.trip) ? p.trip : ''); },
 plAdd: async id => add(id, await UI26.pick(true)),
 plV: k => { flush(); const [id, x] = k.split('|'); v = { id, k: x }; view(); }, plX: () => { flush(); v = null; view(); }, plS: d => step(+d),
 plTop: () => { flush(); const k = v.k; setP(v.id, l => { const i = l.findIndex(x => x.id === k); l.unshift(l.splice(i, 1)[0]); return l; }); toast('This is now the cover photo'); setTimeout(view, 30); },
 plDel: () => { flush(); const id = v.id, k = v.k, old = one(C, id).photos, i = old.findIndex(x => x.id === k), nx = old[i + 1] || old[i - 1]; setP(id, l => l.filter(x => x.id !== k)); v = nx ? { id, k: nx.id } : null; setTimeout(view, 30); toast('Photo removed', 'Undo', () => setP(id, l => { l.splice(Math.min(i, l.length), 0, old[i]); return l; })); }
});
FM.plSave = f => { const n = f.elements.n.value.trim(); if (!n) return; const id = nid('w'), t = f.elements.t.value, l = look(n + t); put(C, id, { trip: t, name: n, p: l[0], c: l[1], photos: [], note: '', created: stamp() }); PL.closeDrawer(); go('trips', id); };
})();
