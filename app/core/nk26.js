/* nk26.js — bìa, ngăn tủ, lưới kỷ niệm và phim Wrap cho Nhật ký (giao diện mới). Đọc dữ liệu qua window.__nk do thislife.html đưa ra. */
(function () {
  'use strict';
  if (!window.UI26 || !UI26.on) return;
  const K = window.__nk, U = UI26, esc = U.esc, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const MON = ['Một', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Mười Hai'], WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const NICK = 'Tessa', ymd = () => K.todayKey(), wrap = $('.wrap'), main = $('main'), quote = $('.quote'), foot = $('.foot');
  const G = {
    today: { t: '', tabs: [['today', '']] },
    memo: { t: 'Kỷ niệm', tabs: [['archive', 'Đọc lại'], ['year', 'Cả năm']] },
    adv: { t: 'Phiêu lưu', tabs: [['lab', 'Thử nghiệm'], ['week', 'Mỗi tuần'], ['month', 'Mỗi tháng'], ['quarter', 'Mỗi quý'], ['menu', 'Life Menu']] },
    trail: { t: 'Hành trình', tabs: [['trail', '']] },
    letters: { t: 'Thư', tabs: [['letters', '']] },
    wrap: { t: 'Wrap', tabs: [['wrapped', '']] }
  };
  const groupOf = tab => Object.keys(G).find(g => G[g].tabs.some(x => x[0] === tab));
  // mở trong planner trên máy tính: viết ở Daily reflection, Nhật ký chỉ để đọc lại
  let inPl = false; try { inPl = parent !== window && /planner/.test(parent.location.pathname); } catch (e) {}
  let at = null; // null = đang ở bìa

  const home = document.createElement('div'); home.id = 'nkHome'; home.dataset.n = '';
  const bar = document.createElement('div'); bar.id = 'nkBar'; bar.dataset.n = ''; bar.hidden = true;
  wrap.prepend(home, bar);

  /* ---------- bìa ---------- */
  const heart = '<svg aria-hidden="true" width="44" height="44" viewBox="0 0 44 44"><path d="M22 2c5 0 6 3 10 4s7 3 7 7 3 5 3 9-3 5-4 9-3 7-7 7-6 3-10 3-5-3-9-4-6-3-7-7-3-5-3-9 3-6 4-9 3-6 7-6 5-4 9-4z" fill="#9a1f43"/><path d="M22 31C14 25 12 21 14 17.5c2-3 6-2 8 1.500 2-3.500 6-4.500 8-1.500 2 3.500 0 7.500-8 13.500z" fill="#f3c1cb"/></svg>';
  const leo = '<svg aria-hidden="true" width="100%" height="100%"><defs><pattern id="nkLeo" width="46" height="40" patternUnits="userSpaceOnUse"><g fill="none" stroke="#4a1f16" stroke-width="4" stroke-linecap="round"><path d="M6 12c0-7 9-9 12-4M20 14c0 5-6 7-10 5"/><path d="M29 31c-2-6 4-11 9-8M41 28c1 5-3 8-7 7"/></g><g fill="#a5633a"><circle cx="13" cy="12.500" r="3"/><circle cx="35" cy="29" r="2.600"/></g><g fill="#4a1f16"><circle cx="35" cy="8" r="2.600"/><circle cx="12" cy="32" r="2.400"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#nkLeo)"/></svg>';
  const fold = (g, name, sub, tab, bg, inner) => '<button class="fd" data-g="' + g + '"><span class="tb" style="background:' + tab + '"></span><span class="bx" style="' + bg + '">' + (inner || '') + '</span><b>' + name + '</b><small>' + sub + '</small></button>';
  let coverSrc = '', coverFor = '';
  function paintHome() {
    const d = new Date(), t = ymd(), wrote = K.state.daily.some(e => e.date === t), n = K.state.daily.length;
    home.innerHTML = '<div class="cv"><div class="in"><div class="ln" style="top:calc(env(safe-area-inset-top,0px) + 22px)"><span>Số ' + (d.getMonth() + 1) + ', năm ' + d.getFullYear() + '</span><span>This Life</span></div><h1>' + NICK + '</h1>' +
      '<button class="arch" data-cover aria-label="Đổi ảnh bìa tháng này"><span>' + (coverSrc ? '<img src="' + coverSrc + '" alt="Ảnh bìa">' : 'Chạm để chọn<br>ảnh bìa tháng ' + (d.getMonth() + 1)) + '</span></button>' +
      '<div class="bow">' + U.bow('#b02a50', '#7a1635', '#c63d64') + '</div><p class="sd" style="left:18px;top:262px">sống, không chỉ trôi qua</p><p class="sd" style="right:16px;top:330px;text-align:right">những lần đầu tiên</p>' +
      '<svg class="st" aria-hidden="true" viewBox="0 0 390 560" fill="#f6d9a8">' + U.star(52, 219, 13) + U.star(342, 287, 17) + U.star(44, 429, 9) + '</svg>' +
      '<div class="ln bt"><span>Tháng ' + MON[d.getMonth()] + '</span><em>' + d.getDate() + '.' + (d.getMonth() + 1) + '</em></div></div></div>' +
      '<div class="bd"><button class="go" data-g="today"><span><b>' + (inPl ? 'Mở Daily reflection' : wrote ? 'Viết thêm cho hôm nay' : 'Viết trang hôm nay') + '</b><small>' + (inPl ? (wrote ? 'Trang hôm nay đã nằm trong Kỷ niệm' : 'Viết ở đó, trang tự cất vào đây') : wrote ? 'Hôm nay bạn đã ghé rồi' : 'Viết được dòng nào quý dòng đó') + '</small></span><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.500 6.500l4 4"/></svg></button>' +
      '<h2>Ngăn tủ của mình</h2><div class="fs">' +
      fold('memo', 'Kỷ niệm', n ? n + ' trang đã viết' : 'Đọc lại, cả năm', '#b9566f', 'background:#f0bcc8 linear-gradient(90deg,rgba(154,38,76,.38) 50%,transparent 50%);background-image:linear-gradient(90deg,rgba(154,38,76,.38) 50%,transparent 50%),linear-gradient(rgba(154,38,76,.38) 50%,transparent 50%);background-size:24px 24px') +
      fold('adv', 'Phiêu lưu', 'Thử nghiệm, tuần, tháng, quý, Life Menu', '#8a5230', 'background:#d9a878', leo) +
      fold('trail', 'Hành trình', 'Leo núi, trợ lý đồng hành', '#35091b', 'background-color:#5b1730;background-image:radial-gradient(#f7dcd8 17%,transparent 19%),radial-gradient(#f7dcd8 17%,transparent 19%);background-size:26px 26px;background-position:0 0,13px 13px') +
      fold('letters', 'Thư', 'Gửi mình của tương lai', '#c98b98', 'background:repeating-linear-gradient(90deg,#fff8f4 0 11px,#eab4c0 11px 22px)', heart) +
      '</div><button class="wr" data-g="wrap"><b>Wrap và tủ cúp</b><span>Mở</span></button></div>';
    const key = 'nk-cover:' + t.slice(0, 7);
    if (coverFor !== key) { coverFor = key; K.getPhotoSet(key).then(a => { if (a[0]) { coverSrc = a[0]; paintHome(); } else coverSrc = ''; }); }
  }
  async function setCover() {
    const f = (await U.pick())[0]; if (!f) return;
    try { const x = await U.shrink(f, 1000, .8); coverSrc = x.url; await K.setPhotoSet('nk-cover:' + ymd().slice(0, 7), [x.url]); paintHome(); } catch (e) { alert(e.message); }
  }

  /* ---------- đi vào từng ngăn ---------- */
  function paintBar(tab) {
    const g = G[at], h = new Date().getHours();
    document.body.classList.toggle('dark', at === 'today');
    const d = new Date(), hi = h < 11 ? 'Buổi sáng' : h < 14 ? 'Buổi trưa' : h < 18 ? 'Buổi chiều' : 'Tối rồi';
    bar.innerHTML = (at === 'today' ? '<div class="mn"><svg aria-hidden="true" width="210" height="190" viewBox="180 20 210 190"><circle cx="320" cy="112" r="54" fill="#521a32"/><circle cx="320" cy="112" r="35" fill="#fdeee6"/><circle cx="335" cy="100" r="30" fill="#521a32"/><g fill="#f6d9a8">' + U.star(238, 71, 11) + '<circle cx="196" cy="40" r="1.800"/><circle cx="252" cy="176" r="1.800"/></g></svg></div>' : '') +
      '<div class="r"><button class="bk" data-home aria-label="Về bìa">' + U.back + '</button></div>' +
      (at === 'today' ? '<h1>' + hi + ',<br><em>' + NICK + ' ơi</em></h1><p class="sub">' + WD[d.getDay()] + ', ' + d.getDate() + ' tháng ' + (d.getMonth() + 1) + '</p>' : '<h1>' + g.t + '</h1>') +
      (g.tabs.length > 1 ? '<div class="ch">' + g.tabs.map(([k, l]) => '<button data-t="' + k + '" aria-pressed="' + (k === tab) + '">' + l + '</button>').join('') + '</div>' : '');
    const on = $('.ch [aria-pressed=true]', bar); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function view() {
    const h = at === null;
    home.hidden = !h; bar.hidden = h; main.classList.toggle('hidden0', h); quote.classList.toggle('hidden0', !h); foot.classList.toggle('hidden0', !h);
    if (h) { document.body.classList.remove('dark'); paintHome(); }
  }
  const curTab = () => (($('.panel.on') || {}).id) || 'today';
  function openTab(tab) { const b = $('.tab[data-tab="' + tab + '"]'); if (b) b.click(); at = groupOf(tab); view(); paintBar(tab); if (tab === 'archive') paintMemo(); scrollTo(0, 0); }
  function goHome() { at = null; view(); scrollTo(0, 0); }
  document.addEventListener('click', e => {
    const q = s => e.target.closest(s); let b;
    if (inPl && q('#nkHome [data-g=today]')) parent.postMessage({ t: 'pl-go', r: 'reflect' }, location.origin);
    else if ((b = q('#nkHome [data-g]'))) openTab(G[b.dataset.g].tabs[0][0]);
    else if (q('[data-cover]')) setCover();
    else if (q('#nkBar [data-home]')) goHome();
    else if ((b = q('#nkBar [data-t]'))) openTab(b.dataset.t);
    else if ((b = q('#nkGrid [data-e]'))) openEntry(+b.dataset.e);
    else if (q('#nkSheet .x') || e.target.id === 'nkSheet') $('#nkSheet').remove();
    else if (q('#nkPlay')) film(0);
    else if (q('#nkFilm [data-x]')) $('#nkFilm').remove();
    else if (q('#nkFilm .nx')) film(fi + 1);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ['#nkSheet', '#nkFilm'].forEach(s => { const x = $(s); if (x) x.remove(); }); });
  // app tự nhảy tab (ví dụ trợ lý mở Thử nghiệm): cập nhật thanh trên cho khớp
  new MutationObserver(() => { if (at === null) return; const t = curTab(), g = groupOf(t); if (g && (g !== at || !$('#nkBar [data-t="' + t + '"][aria-pressed=true]'))) { at = g; paintBar(t); } }).observe(main, { attributes: true, attributeFilter: ['class'], subtree: true });

  /* ---------- trang viết ---------- */
  (function () {
    const card = $('#today > .card'), mood = $('.mood-row', card), rit = { r: $('.ritual.r', card), x: $('.ritual.x', card), c: $('.ritual.c', card) };
    const nb = document.createElement('div'); nb.className = 'nb'; nb.dataset.n = '';
    const paint = () => { nb.innerHTML = '<h3>Hôm nay mình nói với mình thế nào?</h3><div class="hs">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-h="' + i + '" aria-label="' + i + ' trên 5" aria-pressed="' + (K.draft.self === i) + '"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="' + (i <= (K.draft.self || 0) ? '#f0b9c6' : 'none') + '" stroke="#f0b9c6" stroke-width="1.300" stroke-linejoin="round"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500c0-3 2.200-5 4.800-5 2 0 3.700 1.100 4.700 3 1-1.900 2.700-3 4.700-3 2.600 0 4.800 2 4.800 5 0 3.500-2.500 7-9.500 12z"/></svg></button>').join('') + '</div><div class="lb"><span>hơi khắt khe</span><span>rất dịu dàng</span></div>'; };
    nb.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; const v = +b.dataset.h; K.draft.self = K.draft.self === v ? 0 : v; paint(); K.refreshSaveBtn(); });
    mood.after(nb); paint(); K.repaintSelf = paint;
    const mr = document.createElement('div'); mr.className = 'mr'; mr.dataset.n = '';
    mr.innerHTML = '<p>Còn hứng thì viết thêm</p><div><button type="button" data-m="r" aria-expanded="false">3 suy nghĩ</button><button type="button" data-m="x" aria-expanded="false">Trải nghiệm</button><button type="button" data-m="c" aria-expanded="false">Kết nối</button></div>';
    rit.r.before($('.photo-row', card)); rit.r.before(mr); Object.values(rit).forEach(x => x.classList.add('hidden0'));
    mr.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const x = rit[b.dataset.m], open = x.classList.toggle('hidden0'); b.setAttribute('aria-expanded', !open); if (!open) { const i = $('input', x); if (i) i.focus(); } });
    const mem = $('#memory-card'); card.after(mem);
    $('#today-input').placeholder = 'Hôm nay có gì hơi khác hôm qua?';
    $('#save-today').textContent = 'Khép lại ngày hôm nay';
  })();

  /* ---------- kỷ niệm ---------- */
  const memo = document.createElement('div'); memo.dataset.n = ''; memo.innerHTML = '<div id="nkGrid"></div><div id="nkCal"></div>';
  $('#month-summary').before(memo);
  const plug = { great: '#9c1c48', good: '#d9718c', ok: '#fff8f4', low: '#7d5565', hard: '#2c0b1a' };
  let io = null;
  function paintMemo() {
    const sel = $('#month-filter').value, L = K.state.daily.filter(e => sel === 'all' || e.date.slice(0, 7) === sel).slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id).slice(0, 60), g = $('#nkGrid');
    let bigAt = L.findIndex(e => e.photoCount); if (L.length < 4) bigAt = -1;
    if (bigAt > 0) L.unshift(L.splice(bigAt, 1)[0]);
    let k = 0;
    g.innerHTML = L.map((e, i) => {
      const day = +e.date.slice(8), tx = (e.moment || (e.grat || []).find(x => x && x.trim()) || (e.aff || []).find(x => x && x.trim()) || e.expMem || e.conn || e.did || e.fort || e.luck || (K.moodByKey(e.mood) || {}).label || 'Một ngày').trim();
      return e.photoCount ? '<button class="ph' + (i === 0 && bigAt >= 0 ? ' big' : '') + '" data-e="' + e.id + '" aria-label="Ngày ' + day + '"><i>' + day + '</i></button>' : '<button class="tx t' + (k++ % 4) + '" data-e="' + e.id + '"><i>' + day + '</i><span>' + esc(tx) + '</span></button>';
    }).join('');
    g.hidden = !L.length;
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target); K.getPhotoSet('tl-photos:' + x.target.dataset.e).then(a => { if (a[0]) { const im = new Image(); im.alt = ''; im.src = a[0]; x.target.appendChild(im); } }); }), { rootMargin: '300px' });
    $$('.ph', g).forEach(x => io.observe(x));
    const mo = sel === 'all' ? ymd().slice(0, 7) : sel, [y, m] = mo.split('-').map(Number), by = {}; K.state.daily.forEach(e => { if (e.date.slice(0, 7) === mo && e.mood) by[+e.date.slice(8)] = e.mood; });
    $('#nkCal').innerHTML = '<h2>Tháng ' + m + ' trong sắc màu</h2><p>Mỗi ô là một ngày, màu là tâm trạng hôm đó</p><div class="g">' + Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => { const c = by[i + 1]; return '<span' + (c ? ' style="background:' + plug[c] + ';color:' + (c === 'ok' || c === 'good' ? '#2c0b1a' : '#fff3f0') + '"' : '') + '>' + (i + 1) + '</span>'; }).join('') + '</div><div class="l">' + K.MOODS.map(x => '<span><i style="background:' + plug[x.k] + '"></i>' + x.label + '</span>').join('') + '</div>';
  }
  $('#month-filter').addEventListener('change', () => setTimeout(paintMemo, 0));
  function openEntry(id) {
    const e = K.state.daily.find(x => x.id === id); if (!e) return;
    const s = document.createElement('div'); s.id = 'nkSheet'; s.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Trang nhật ký"><button class="x" type="button">Đóng</button></div>'; s.firstChild.appendChild(K.entryNode(e)); document.body.appendChild(s);
  }

  /* ---------- phim Wrap ---------- */
  const pl = document.createElement('button'); pl.id = 'nkPlay'; pl.type = 'button'; pl.dataset.n = ''; pl.textContent = 'Phát phim của mình'; $('#wrap-card').before(pl);
  let fi = 0, fd = null;
  async function filmData() {
    const kind = $('#wrap-period').value, r = K.wrapRange(kind), L = K.state.daily.filter(e => e.date >= r.s && e.date <= r.e), ph = [];
    for (const e of L.filter(e => e.photoCount).slice(-3).reverse()) { const a = await K.getPhotoSet('tl-photos:' + e.id); if (a[0]) ph.push(a[0]); if (ph.length === 2) break; }
    const gr = [].concat(...L.map(e => (e.grat || []).filter(x => x && x.trim()))).slice(-4).reverse();
    let rv = null; try { rv = Life.docs('reviews').filter(x => x.text && x.to >= r.s && x.from <= r.e).sort((a, b) => a.to < b.to ? 1 : -1)[0]; } catch (e) {}
    return { name: $('#wrap-period').selectedOptions[0].textContent, days: new Set(L.map(e => e.date)).size, ph, gr, rv };
  }
  async function film(i) {
    if (!$('#nkFilm') || !fd) fd = await filmData();
    fi = i % 4; let x = $('#nkFilm'); if (!x) { x = document.createElement('div'); x.id = 'nkFilm'; x.dataset.n = ''; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); document.body.appendChild(x); }
    if (i === 0 && x.dataset.name !== fd.name) { fd = await filmData(); } x.dataset.name = fd.name;
    const S = [
      () => '<h2>' + esc(fd.name) + '<br>mình đã<br><em>sống thật</em></h2>' + (fd.ph.length ? '<div class="pl" style="left:6px;top:200px;width:176px;height:200px;transform:rotate(-6deg)"><img src="' + fd.ph[0] + '" alt=""></div>' + (fd.ph[1] ? '<div class="pl" style="right:4px;top:290px;width:136px;height:156px;transform:rotate(7deg)"><img src="' + fd.ph[1] + '" alt=""></div>' : '') : '<p class="q" style="margin-top:28px">Thêm ảnh vào trang nhật ký, chúng sẽ hiện ở cảnh này.</p>'),
      () => '<p style="margin:20px 0 0;font-size:18px">Số ngày mình đã ngồi lại với chính mình</p><div class="n">' + fd.days + '</div><p class="q">' + (fd.days ? 'Có hôm chỉ một dòng. Một dòng cũng là đã có mặt.' : 'Trang đầu tiên vẫn đang chờ mình.') + '</p>',
      () => '<p style="margin:20px 0 18px;font-size:18px">Những điều mình biết ơn gần đây</p>' + (fd.gr.length ? fd.gr.map((g, j) => '<p class="gr" style="font-size:' + [40, 32, 27, 23][j] + 'px;margin-bottom:12px;' + ['font-weight:700;color:#f6c5cf', 'font-style:italic', 'color:#f6d9a8', ''][j] + '">' + esc(g) + '</p>').join('') : '<p class="q">Viết ba điều biết ơn mỗi tối, chúng sẽ bay lên đây.</p>'),
      () => '<div class="lt"><b>' + NICK + ' ơi,</b>' + (fd.rv ? esc(fd.rv.text) : 'Lá thư của quãng này chưa được viết. Ra màn Hôm nay, chọn viết review tuần hoặc tháng, rồi quay lại đây đọc nhé.') + '</div>'
    ];
    x.innerHTML = '<div class="in"><div class="bars">' + [0, 1, 2, 3].map(j => '<i class="' + (j <= fi ? 'on' : '') + '"></i>').join('') + '</div><div class="hd"><span>' + esc(fd.name) + '</span><button type="button" data-x aria-label="Đóng">✕</button></div><div class="sc">' + S[fi]() + '</div><button type="button" class="nx">' + (fi === 3 ? 'Xem lại từ đầu' : 'Tiếp theo') + '</button></div>';
  }

  window.NK26 = { paint() { if (at === null) paintHome(); else if (curTab() === 'archive') paintMemo(); if (K.repaintSelf) K.repaintSelf(); } };
  $('#save-today').addEventListener('click', () => setTimeout(() => { if (at === 'today') goHome(); }, 50));
  view();
})();
