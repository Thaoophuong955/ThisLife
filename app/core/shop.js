/* shop.js — mua online: tách "mua ở đâu" (via) với "mua gì" (cat).
   Sàn đoán từ ghi chú; món thì người dùng chọn. cat 'shopee' giữ nghĩa cũ: mua online nhưng chưa rõ món.
   Quỹ đi theo món: mỹ phẩm trừ quỹ Làm đẹp, đồ nhà và đồ công nghệ trừ quỹ Mua sắm. */
(function () {
  'use strict';
  const VIA = { shopee: 'Shopee', tiktok: 'TikTok Shop', shein: 'Shein', lazada: 'Lazada', khac: 'Sàn khác' };
  const RX = [['shopee', /shopee|spx/i], ['tiktok', /tik ?tok/i], ['shein', /shein/i], ['lazada', /lazada/i], ['khac', /taobao|tiki\b|amazon|temu/i]];
  const APP = /apple|google|itunes/i;
  const viaOf = t => t.via || (RX.find(r => r[1].test((t.note || '') + ' ' + (t.who || ''))) || [])[0] || (t.cat === 'shopee' && !APP.test(t.note || '') ? 'khac' : '');
  const CAT = [['lamdep', '💄', 'Làm đẹp'], ['thoitrang', '👗', 'Quần áo, giày túi'], ['suckhoe', '💊', 'Sức khỏe'], ['giadung', '🧺', 'Đồ nhà cửa'], ['dientu', '🎧', 'Đồ công nghệ'], ['cho', '🛒', 'Đồ ăn, đi chợ'], ['gym', '🏋️', 'Đồ tập'], ['hoc', '📚', 'Sách, học tập'], ['qua', '🎁', 'Quà tặng'], ['giadinh', '👨‍👩‍👧', 'Cho gia đình'], ['khac', '📦', 'Khác, không nhớ']];
  const KW = [['lamdep', 'son|kem|serum|toner|sữa rửa mặt|chống nắng|mặt nạ|mascara|phấn|cushion|tẩy trang|dưỡng|nước hoa|dầu gội|dầu xả|ủ tóc|sơn móng|mỹ phẩm|skincare|makeup'], ['thoitrang', 'áo|váy|quần|đầm|giày|dép|túi|tất|nón|mũ|kính|khăn|bra|bông tai|vòng|nhẫn|đồ ngủ|đồ lót'], ['suckhoe', 'vitamin|thuốc|collagen|omega|khẩu trang|bông băng|thực phẩm chức năng|magie|probiotic|băng vệ sinh'], ['gym', 'thảm|tạ|đồ tập|dây kháng lực|whey|yoga'], ['dientu', 'sạc|cáp|tai nghe|ốp|pin|chuột|bàn phím|loa|màn hình|đèn led|ổ cắm|usb'], ['giadung', 'nồi|chảo|ga giường|chăn|gối|kệ|hộp|giấy|nước giặt|nước lau|nến|cốc|ly|bát|đĩa|rèm|móc|thùng|khăn tắm|bình'], ['cho', 'bánh|kẹo|snack|cà phê|trà|matcha|hạt|mì|sữa chua|trái cây|đồ ăn|sữa'], ['hoc', 'sách|sổ|bút|vở|planner|sticker'], ['qua', 'quà|thiệp']];
  // cụm dài thắng cụm ngắn: "sữa rửa mặt" là làm đẹp, "sữa" là đồ ăn
  const guess = s => { const x = ' ' + String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '; let b = ['', 0]; KW.forEach(k => k[1].split('|').forEach(w => { if (w.length > b[1] && x.includes(' ' + w + ' ')) b = [k[0], w.length]; })); return b[0]; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chips = (id, cur, extra) => '<div class="shc" role="group" aria-label="Mua gì">' + CAT.map(c => '<button type="button" data-shc="' + esc(id) + '" data-v="' + c[0] + '" aria-pressed="' + (cur === c[0]) + '">' + c[1] + ' ' + c[2] + '</button>').join('') + (extra || '') + '</div>';
  const item = (id, v) => '<input class="shi" data-shi="' + esc(id) + '" value="' + esc(v || '') + '" maxlength="80" placeholder="Món gì? Ví dụ: serum, áo len (không bắt buộc)" aria-label="Tên món đã mua">';
  const css = document.createElement('style');
  css.textContent = '.shc{display:flex;flex-wrap:wrap;gap:7px;grid-column:1/-1}.shc button{min-height:40px;padding:0 13px;border-radius:20px;border:1px solid light-dark(#0002,#fff3);background:var(--bg);color:var(--ink);font:600 14px/1.2 inherit;font-family:inherit}.shc button[aria-pressed=true]{background:var(--acc);color:var(--accInk);border-color:var(--acc)}.txf .shc button{width:auto;margin:0;min-height:40px;padding:0 13px;border-radius:20px;border:1px solid light-dark(#0002,#fff3);font-size:14px;background:var(--card);color:var(--ink)}.txf .shc button[aria-pressed=true]{background:var(--ink);color:var(--bg)}.shi{grid-column:1/-1;width:100%;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid light-dark(#0002,#fff3);background:var(--bg);color:var(--ink);font:inherit;font-size:16px}.shq ul{list-style:none;margin:10px 0 0;padding:0}.shq li{display:grid;grid-template-columns:1fr auto;gap:8px 10px;padding:14px 0;border-top:1px solid light-dark(#0001,#fff2)}.shq li small{display:block;color:var(--mute);font-size:13px;font-weight:400}.shq li b:last-of-type{white-space:nowrap}';
  document.head.appendChild(css);
  // quỹ của một nhóm chi; giadung và dientu là nhóm mới nên quỹ cũ chưa liệt kê, đi theo quỹ đang giữ mua sắm
  const fund = (fs, cat) => { const of = c => fs.find(f => (f.cats || []).includes(c)); return of(cat) || (cat === 'giadung' || cat === 'dientu' ? of('shopee') || of('thoitrang') : null) || fs.find(f => f.id === 'linhhoat') || fs.filter(f => f.kind !== 'debt').slice(-1)[0] || null; };
  // khoản đã ghi nhưng mới biết sàn, chưa biết món
  // chỉ hỏi món từ ngày sổ chính thức (cfg.real hoặc cfg.start); trước đó là sổ nháp, ghi theo sàn là đủ
  const asks = d => { const c = Life.docs('fin').find(x => x.id === 'cfg') || {}; const from = c.real || c.start; return !from || String(d) >= from; };
  const todo = tx => tx.filter(t => t.type === 'out' && t.cat === 'shopee' && asks(t.date));
  window.Shop = { VIA, fund, todo, asks, isApp: t => APP.test(t.note || ''), viaOf, viaName: t => VIA[viaOf(t)] || '', CAT, guess, chips, item, isCat: c => CAT.some(x => x[0] === c), name: c => (CAT.find(x => x[0] === c) || [])[2] || '' };
})();
