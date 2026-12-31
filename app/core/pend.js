/* pend.js — khoản chờ ghi (dùng chung cho màn Hôm nay và tab Tiền)
   - Mỗi sáng Claude đọc mail ngân hàng, khoản nào chưa có trong sổ thì để vào kho 'fin_pend':
     {date, type, amount, usd, cat, src, note, ref, who, added, at}. id = 'ml-<mã>' hoặc 'vib-<mã>', dùng luôn làm id trong sổ nên không ghi trùng.
   - App chỉ ghi vào sổ khi người dùng bấm. Ghi hoặc bỏ qua xong thì xóa khỏi kho chờ (dòng đã xóa vẫn giữ mã, nên sáng sau không hiện lại). */
(function () {
  'use strict';
  const OUT = [['an_uong', '🍜 Ăn uống'], ['cafe', '☕ Cà phê, trà sữa'], ['cho', '🛒 Đi chợ, siêu thị'], ['grab', '🚕 Grab, taxi'], ['xang', '⛽ Xăng, gửi xe'], ['nha', '🏠 Trả góp nhà'], ['dien', '💡 Nhà, điện nước'], ['net', '📱 Điện thoại, mạng'], ['ai', '🤖 AI, phần mềm'], ['thoitrang', '👗 Thời trang'], ['lamdep', '💄 Làm đẹp'], ['giadung', '🧺 Đồ nhà cửa'], ['dientu', '🎧 Đồ công nghệ'], ['suckhoe', '💊 Sức khỏe'], ['gym', '🏋️ Thể thao'], ['giaitri', '🎬 Giải trí, du lịch'], ['qua', '🎁 Quà, hiếu hỉ'], ['giadinh', '👨‍👩‍👧 Gia đình'], ['hoc', '📚 Học tập'], ['phi', '🏦 Phí, lãi thẻ'], ['tietkiem', '🐷 Gửi tiết kiệm'], ['khac', '📦 Khác'], ['tranguoi', '🤝 Trả nợ người khác']];
  const PAY = ['trano', 'tramomo', 'tranguoi'];
  const cats = OUT.map(x => x[0]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = n => Math.round(+n || 0).toLocaleString('vi-VN') + 'đ';
  const now = () => new Date().toISOString();
  const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const dm = s => +s.slice(8) + '/' + +s.slice(5, 7);
  const strip = o => { const r = Object.assign({}, o); delete r.id; return r; };
  const pick = {}, typed = {}, item = {};       // nhóm / số tiền đang chọn dở, giữ qua các lần vẽ lại
  let busy = false;

  /* Mua trên sàn (Shopee, TikTok…): ngân hàng chỉ cho biết sàn, nên luôn hỏi mua gì rồi mới cho ghi.
     Khoản còn chờ: chưa có mã trong sổ, và chưa được ghi tay sau khi Claude nhắc (cùng số tiền, lệch tối đa 1 ngày) */
  function list() {
    const tx = Life.docs('fin_tx'), used = new Set();
    return Life.docs('fin_pend').filter(p => p.date && (+p.amount > 0 || +p.usd > 0)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1).filter(p => {
      if (tx.some(t => t.id === p.id || (p.ref && t.ref === p.ref))) return false;
      const m = +p.amount > 0 && tx.find(t => !used.has(t.id) && !/^(ml|vib)-/.test(t.id) && t.date && (t.added || '') > (p.at || '') && Math.abs(day(t.date) - day(p.date)) <= 1 && Math.abs(+t.amount - +p.amount) <= Math.max(1000, +p.amount * .01));
      if (m) { used.add(m.id); return false; }
      return true;
    });
  }
  const catOf = p => pick[p.id] != null ? pick[p.id] : cats.includes(p.cat) || (p.cat === 'shopee' && !Shop.asks(p.date)) ? p.cat : '';
  function amtOf(p) {
    if (+p.amount > 0) return Math.round(+p.amount);
    const m = String(typed[p.id] || '').toLowerCase().replace(/[\s.,đ]/g, '').match(/^(\d+)(k?)$/);
    return m ? +m[1] * (m[2] ? 1000 : 1) : 0;
  }
  const ok = p => !!catOf(p) && amtOf(p) > 0;

  function html() {
    const a = list(); if (!a.length) return '';
    const r = a.filter(ok), sum = a.reduce((s, p) => s + amtOf(p), 0);
    return '<div class="card pend"><h3>🧾 ' + a.length + ' khoản chưa ghi' + (sum ? ' · ' + vnd(sum) : '') + '</h3><ul>' + a.map(p => {
      const c = catOf(p), id = esc(p.id), name = p.note || p.who || 'Chưa rõ', shop = Shop.asks(p.date) && Shop.viaOf(p);
      if (shop) return '<li><div class="pt"><b>' + esc(Shop.VIA[shop] === 'Sàn khác' ? name : Shop.VIA[shop]) + ': mua gì?</b><small>' + esc(dm(p.date)) + ' · ' + (p.src === 'card' ? '💳 Quẹt thẻ' : '💵 Tiền sẵn') + '</small></div><div class="pa">' + (+p.amount > 0 ? vnd(p.amount) : '$' + esc(p.usd)) + '</div>' + (+p.amount > 0 ? '' : '<input data-pamt="' + id + '" inputmode="numeric" placeholder="Số tiền VND" aria-label="Số tiền VND" value="' + esc(typed[p.id] || '') + '">') +
        Shop.item(p.id, item[p.id]) + Shop.chips(p.id, c) + '<div class="pc"><button type="button" class="w" data-pok="' + id + '"' + (ok(p) ? '' : ' disabled') + '>' + (c ? 'Ghi vào ' + esc(Shop.name(c)) : 'Chọn mua gì để ghi') + '</button><button type="button" data-pno="' + id + '" aria-label="Bỏ qua ' + esc(name) + '">Bỏ qua</button></div></li>';
      return '<li><div class="pt"><b>' + esc(name) + '</b><small>' + esc(dm(p.date)) + ' · ' + (p.src === 'card' ? '💳 Quẹt thẻ' : '💵 Tiền sẵn') + '</small></div><div class="pa">' + (+p.amount > 0 ? vnd(p.amount) : '$' + esc(p.usd)) + '</div>' +
        (+p.amount > 0 ? '' : '<input data-pamt="' + id + '" inputmode="numeric" placeholder="Số tiền VND" aria-label="Số tiền VND của ' + esc(name) + '" value="' + esc(typed[p.id] || '') + '">') +
        '<div class="pc"><select data-pcat="' + id + '" aria-label="Nhóm của ' + esc(name) + '"' + (c ? '' : ' class="q"') + '>' + (c ? '' : '<option value="">❓ Chọn nhóm</option>') + (c === 'shopee' ? [['shopee', '🛍️ Mua online']] : []).concat(OUT).map(([k, n]) => '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
        '<button type="button" data-pok="' + id + '"' + (ok(p) ? '' : ' disabled') + '>Ghi</button><button type="button" data-pno="' + id + '" aria-label="Bỏ qua ' + esc(name) + '">Bỏ qua</button></div></li>';
    }).join('') + '</ul><button type="button" class="pall" data-pall' + (r.length ? '' : ' disabled') + '>' + (r.length === a.length ? 'Ghi hết' : r.length ? 'Ghi ' + r.length + ' khoản đã rõ' : 'Chọn nhóm để ghi') + '</button></div>';
  }

  function record(p) {
    const cfg = Life.docs('fin').find(x => x.id === 'cfg') || {}, fs = Array.isArray(cfg.funds) ? cfg.funds : [], w = cfg.wallet || {};
    const cat = catOf(p), type = PAY.includes(cat) ? 'pay' : 'out', src = p.src === 'card' ? 'card' : 'bank';
    const f = Shop.fund(fs, cat), via = Shop.viaOf(p), what = String(item[p.id] || '').trim();
    const r = { date: p.date, type, amount: amtOf(p), cat, fund: type === 'out' && f ? f.id : null, src, note: what ? what.slice(0, 120) : p.note || p.who ? String(p.note || p.who).slice(0, 120) : null,
      // chưa nhập số dư tài khoản thì khoản tiền sẵn không được trừ vào ví
      added: src === 'bank' && w.at && w.bank == null ? w.at : p.added || now(), updated: now() };
    if (via) r.via = via;
    if (p.ref) r.ref = String(p.ref).slice(0, 40);
    return r;
  }
  async function save(ps, toast) {
    const done = [];
    const undo = async () => { for (const p of done) { await Life.db.doc('fin_tx/' + p.id).delete(); await Life.db.doc('fin_pend/' + p.id).set(strip(p)); } };
    try {
      for (const p of ps) {
        await Life.db.doc('fin_tx/' + p.id).set(record(p)); done.push(p);
        await Life.db.doc('fin_pend/' + p.id).delete();
      }
      toast('Đã ghi ' + (ps.length > 1 ? ps.length + ' khoản, ' : '') + vnd(ps.reduce((s, p) => s + amtOf(p), 0)) + ' ✅', undo);
    } catch (e) { console.warn('pend', e); toast('Chưa ghi hết được, thử lại nhé'); }
  }

  /* Gắn 1 lần vào khung cha; redraw vẽ lại khung sau khi chọn nhóm */
  function bind(root, toast, redraw) {
    root.addEventListener('change', e => {
      const w = e.target.closest('.pend [data-shi]');
      if (w) { const id = w.dataset.shi, g = Shop.guess(w.value); item[id] = w.value; if (g && pick[id] == null) pick[id] = g; setTimeout(redraw, 0); return; }
      const s = e.target.closest('[data-pcat]'), i = e.target.closest('[data-pamt]');
      if (s) pick[s.dataset.pcat] = s.value; else if (i) typed[i.dataset.pamt] = i.value; else return;
      e.target.blur(); setTimeout(redraw, 0);
    });
    root.addEventListener('input', e => { const w = e.target.closest('.pend [data-shi]'); if (w) item[w.dataset.shi] = w.value; const i = e.target.closest('[data-pamt]'); if (i) typed[i.dataset.pamt] = i.value; });
    root.addEventListener('click', async e => {
      const c = e.target.closest('.pend [data-shc]'); if (c) { if (document.activeElement) document.activeElement.blur(); pick[c.dataset.shc] = c.dataset.v; setTimeout(redraw, 0); return; }
      const b = e.target.closest('[data-pok],[data-pno],[data-pall]'); if (!b || b.disabled || busy) return;
      busy = true; if (document.activeElement) document.activeElement.blur();
      try {
        const a = list();
        if (b.dataset.pno) {
          const p = a.find(x => x.id === b.dataset.pno);
          if (p) { await Life.db.doc('fin_pend/' + p.id).delete(); toast('Đã bỏ qua ' + (p.note || p.who || 'khoản này'), () => Life.db.doc('fin_pend/' + p.id).set(strip(p))); }
        } else { const ps = a.filter(p => ok(p) && (b.dataset.pok == null || p.id === b.dataset.pok)); if (ps.length) await save(ps, toast); }
      } finally { busy = false; }
      setTimeout(redraw, 0);
    });
  }

  const css = document.createElement('style');
  css.textContent = '.pend .pc button.w{flex:1}.pend{background:light-dark(#fff1d6,#33250b)!important}.pend h3{margin:0 0 8px;font-size:16px}.pend ul{list-style:none;margin:0;padding:0}.pend li{display:grid;grid-template-columns:1fr auto;gap:6px 10px;padding:10px 0;border-top:1px solid light-dark(#0001,#fff2)}.pend .pt{min-width:0}.pend .pt b{display:block;font-size:15px;overflow-wrap:anywhere}.pend .pt small{color:var(--mute);font-size:13px}.pend .pa{font-weight:700;white-space:nowrap}.pend li>input,.pend .pc{grid-column:1/-1}.pend .pc{display:flex;gap:8px}.pend select,.pend li>input{flex:1;min-width:0;min-height:44px;padding:0 10px;border-radius:12px;border:1px solid light-dark(#0002,#fff3);background:var(--bg);color:var(--ink);font:inherit;font-size:16px}.pend select.q{border-color:var(--red)}.pend .pc button{min-height:44px;padding:0 10px;font-size:14px;font-weight:600;flex:none;border-radius:12px}.pend .pc [data-pok]{background:var(--bg)}.pend button:disabled{opacity:.4}.pend .pall{display:block;width:100%;min-height:48px;margin-top:6px;border-radius:14px;background:var(--ink);color:var(--bg);font-weight:700;font-size:16px}';
  document.head.appendChild(css);
  window.Pend = { list, html, bind };
})();
