/* jr27.js — trang của ngày, dùng chung cho Daily reflection (planner) và Nhật ký (điện thoại, máy tính).
   Mỗi ngày một bản ghi pl_mp/d_<ngày>, nhiều máy cùng viết không đè nhau. Nhật ký đọc lại từ đây, không chép sang kho riêng.
   note, mood, self, g0-2, a0-2, r0-1, carry, xm, xf, xo, al, conn, photos [id], en, did, fort, luck, doneAt. Nét viết tay ở pl_ink. */
window.JR = (function () {
  'use strict';
  const C = 'pl_mp', T = ['note', 'did', 'fort', 'luck', 'carry', 'g0', 'g1', 'g2', 'a0', 'a1', 'a2', 'r0', 'r1', 'xm', 'xf', 'xo', 'conn'], V = ['mood', 'self', 'en', 'al'];
  const s = v => String(v == null ? '' : v).trim(), idOf = d => +d.replace(/-/g, ''), dateOf = id => String(id).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3');
  const doc = d => Life.docs(C).find(x => x.id === 'd_' + d) || {};
  const put = (d, o) => Life.db.doc(C + '/d_' + d).set(Object.assign({}, o, { updated: new Date().toISOString() }), { merge: true });
  function inks() { const m = {}; Life.docs('pl_ink').forEach(x => { const k = /^pl_mp~d_(\d{4}-\d\d-\d\d)~(\w+)$/.exec(x.id); if (k && T.includes(k[2]) && (x.s || []).length) (m[k[1]] = m[k[1]] || {})[k[2]] = x; }); return m; }
  const full = (x, ink) => !!(T.some(k => s(x[k])) || V.some(k => +x[k] || (k === 'mood' && x[k])) || (x.photos || []).length || (ink && Object.keys(ink).length));
  function entry(d, x, ink) { return { pl: true, id: idOf(d), date: d, moment: s(x.note), grat: [s(x.g0), s(x.g1), s(x.g2)], aff: [s(x.a0), s(x.a1), s(x.a2)], ref: [s(x.r0), s(x.r1), s(x.carry)], conn: s(x.conn), mood: x.mood || '', expMem: s(x.xm), expFirst: s(x.xf), expOdd: s(x.xo), alive: +x.al || 0, self: +x.self || 0, photoCount: (x.photos || []).length, energy: +x.en || 0, did: s(x.did), fort: s(x.fort), luck: s(x.luck), ink: ink || {} }; }
  function entries() { const I = inks(), D = {}; Life.docs(C).forEach(x => { const k = /^d_(\d{4}-\d\d-\d\d)$/.exec(x.id); if (k) D[k[1]] = x; }); return [...new Set(Object.keys(D).concat(Object.keys(I)))].filter(d => full(D[d] || {}, I[d])).map(d => entry(d, D[d] || {}, I[d])); }
  // ghép vào danh sách trang của Nhật ký; các trang này không bao giờ được lưu ngược vào kho cũ
  const merge = L => (L || []).filter(e => !e.pl).concat(entries()).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);
  const strip = st => JSON.stringify(Object.assign({}, st, { daily: (st.daily || []).filter(e => !e.pl) }));
  // việc và thói quen đã xong trong ngày
  function done(d) { const loc = t => { const x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }, h = (Life.docs('days').find(x => x.id === d) || {}).h || {}; return Life.docs('tasks').filter(t => t.status === 'Xong' && (t.doneAt ? loc(t.doneAt) : t.deadline) === d).map(t => t.task).concat(Life.docs('habits').filter(x => h[x.id]).map(x => ((x.emoji || '') + ' ' + x.name).trim())); }
  // địa chỉ ảnh lấy từ máy chủ nên có thể tới trễ một nhịp
  const src = id => new Promise(res => { let n = 0; const go = () => { const u = Life.photoSrc(id); if (u !== Life.BLANK || n++ > 40) res(u); else setTimeout(go, 150); }; go(); });
  const isPl = id => /^\d{8}$/.test(String(id));
  const photos = async id => { const l = await Promise.all((doc(dateOf(id)).photos || []).map(src)); return l.filter(u => u !== Life.BLANK); };
  const draft = (d, o) => { const x = doc(d); return Object.assign(o, { moment: s(x.note), grat: [s(x.g0), s(x.g1), s(x.g2)], aff: [s(x.a0), s(x.a1), s(x.a2)], ref: [s(x.r0), s(x.r1), s(x.carry)], conn: s(x.conn), mood: x.mood || '', expMem: s(x.xm), expFirst: s(x.xf), expOdd: s(x.xo), alive: +x.al || 0, self: +x.self || 0, photos: (x.photos || []).slice() }); };
  async function save(d, o) {
    const ph = []; for (const p of o.photos) { if (!/^data:/.test(p)) { ph.push(p); continue; } const b = await (await fetch(p)).blob(); ph.push((await Life.assets.upload(b, 'pl' + Life.genId())).id); }
    await put(d, { note: s(o.moment), g0: s(o.grat[0]), g1: s(o.grat[1]), g2: s(o.grat[2]), a0: s(o.aff[0]), a1: s(o.aff[1]), a2: s(o.aff[2]), r0: s(o.ref[0]), r1: s(o.ref[1]), carry: s(o.ref[2]), conn: s(o.conn), mood: o.mood || '', xm: s(o.expMem), xf: s(o.expFirst), xo: s(o.expOdd), al: +o.alive || 0, self: +o.self || 0, photos: ph, doneAt: new Date().toISOString() }); o.photos = ph;
  }
  async function clear(id) { const d = dateOf(id), o = { photos: [], doneAt: null }; T.concat(V).forEach(k => o[k] = ''); await put(d, o); for (const k of Object.keys(inks()[d] || {})) await Life.db.doc('pl_ink/pl_mp~d_' + d + '~' + k).set({ s: [] }, { merge: true }); }
  /* nét viết tay thu gọn sát chữ */
  function ink(r) { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; const P = r.s.map(t => { const i = t.indexOf(';'), h = t.slice(0, i).split(' '), p = t.slice(i + 1).split(' ').map(Number); for (let j = 0; j < p.length; j += 2) { a = Math.min(a, p[j]); c = Math.max(c, p[j]); b = Math.min(b, p[j + 1]); e = Math.max(e, p[j + 1]); } let m = 'M' + p[0] + ' ' + p[1]; if (p.length < 4) m += 'l.1 0'; else { for (let j = 2; j < p.length - 2; j += 2) m += 'Q' + p[j] + ' ' + p[j + 1] + ' ' + (p[j] + p[j + 2]) / 2 + ' ' + (p[j + 1] + p[j + 3]) / 2; m += 'L' + p[p.length - 2] + ' ' + p[p.length - 1]; } const col = (h[2] ? ['#f2cf62', '#f3a9bd', '#a5c9f0', '#b4cd9a', '#cbb2ea'] : ['currentColor', '#7a1a3d', '#cf6480', '#2f5fb3', '#66723a'])[+h[0] || 0]; return [h[2] ? 0 : 1, '<path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="' + col + '" stroke-width="' + (+h[1] || 2.8) + '"' + (h[2] ? ' opacity=".5"' : '') + ' d="' + m + '"/>']; }).sort((x, y) => x[0] - y[0]).map(x => x[1]).join(''); const w = c - a + 12, h = e - b + 12; return '<svg role="img" aria-label="Chữ viết tay" viewBox="' + [a - 6, b - 6, w, h].join(' ') + '" style="display:block;width:' + Math.round(w) + 'px;max-width:100%;height:auto;margin:6px 0">' + P + '</svg>'; }
  return { entries, merge, strip, done, photos, isPl, src, draft, save, clear, ink, doc, full, dateOf };
})();
