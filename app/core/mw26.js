/* mw26.js — trang chủ vũ trụ của My World (giao diện mới). Đọc dữ liệu qua window.__mw do myworld.html đưa ra. */
(function () {
  'use strict';
  if (!window.UI26 || !UI26.on) return;
  const W = window.__mw, U = UI26, esc = U.esc, $ = (s, r) => (r || document).querySelector(s);
  const wrap = $('.wrap'), foot = $('.foot'), body = document.body;
  const TT = { today: 'Viết hôm nay', loves: 'Yêu thích', wander: 'Dạo chơi', letters: 'Thư', vision: 'Mảnh ghép' };
  const RC = ['#5f8fd8', '#7fa9e6', '#b9cfee', '#3d68b5', '#a9c4ea', '#8fb8f0'];
  const home = document.createElement('div'); home.id = 'mwHome'; home.dataset.n = ''; $('#map-view').prepend(home);
  const bar = document.createElement('div'); bar.id = 'mwBar'; bar.dataset.n = ''; bar.hidden = true; wrap.prepend(bar);

  const cov = {}, asked = {};
  function realmPic(id) { if (!asked[id]) { asked[id] = 1; W.getPhotos('mw-cover:' + id).then(a => { if (a[0]) { cov[id] = a[0]; paint(); } }); } return cov[id]; }
  const planet = (r, i, st) => { const p = realmPic(r.id); return '<button class="pn" data-r="' + esc(r.id) + '"' + (st ? ' style="' + st + '"' : '') + '><span style="background:' + RC[i % 6] + '">' + (p ? '<img src="' + p + '" alt="">' : esc(r.icon || '')) + '</span>' + esc(r.short || r.name) + '</button>'; };
  const POS = ['left:32px;top:178px', 'right:32px;top:178px', 'left:4px;top:330px', 'right:4px;top:330px', 'left:56px;top:462px', 'right:56px;top:462px'];
  const main27 = () => Life.docs('vb27').find(x => x.id === 'main') || {};
  const psrc = p => !p ? '' : p.startsWith('data:') ? p : Life.photoSrc(p);
  const fold = (g, n, s, tab, bg, inner) => '<button class="fd" data-g="' + g + '"><span class="tb" style="background:' + tab + '"></span><span class="bx" style="' + bg + '">' + (inner || '') + '</span><b>' + n + '</b><small>' + s + '</small></button>';
  const cons = '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 166 96" preserveAspectRatio="xMidYMid slice"><path d="M18 66L44 34l30 14 26-26 22 34 28-14" fill="none" stroke="#0c1531" stroke-width="1.200"/><g fill="#0c1531"><circle cx="18" cy="66" r="3"/><circle cx="44" cy="34" r="4"/><circle cx="74" cy="48" r="3"/><circle cx="122" cy="56" r="3"/><circle cx="150" cy="42" r="4"/>' + U.star(100, 22, 12) + '</g></svg>';
  const orbit = '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 166 96" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#8fb8f0" stroke-width="1.200"><ellipse cx="83" cy="48" rx="58" ry="20"/><ellipse cx="83" cy="48" rx="36" ry="38"/></g><circle cx="83" cy="48" r="13" fill="#cfe0f7"/><circle cx="135" cy="39" r="5" fill="#8fb8f0"/><circle cx="60" cy="19" r="4" fill="#5f8fd8"/></svg>';
  function paint() {
    if (!$('#map').classList.contains('on')) return;
    const R = W.state.realms, me = psrc(main27().me), d = new Date();
    // sáu vùng gần gũi nhất quay quanh mình, còn lại nằm ở hàng dưới
    const want = ['family', 'partner', 'travel', 'home', 'work', 'joy'], top = want.map(k => R.find(r => r.id === k)).filter(Boolean);
    R.forEach(r => { if (top.length < 6 && !top.includes(r)) top.push(r); }); const rest = R.filter(r => !top.includes(r));
    const keep = $('.more', home), sx = keep ? keep.scrollLeft : 0;
    home.innerHTML = '<div class="sky"><svg class="bg" aria-hidden="true" viewBox="0 0 390 612" preserveAspectRatio="xMidYMid slice"><path d="M0 120C90 60 180 190 390 90v220C250 380 120 260 0 350z" fill="#13224a"/><path d="M0 420c110-70 230 50 390-40v150c-150 70-260-20-390 40z" fill="#13224a"/>' + U.dots(390, 600, 70, 11) + '</svg><div class="in"><svg class="bg" aria-hidden="true" viewBox="0 0 390 612"><ellipse cx="195" cy="345" rx="146" ry="138" fill="none" stroke="#3d68b5" stroke-width="1.200"/><circle cx="195" cy="345" r="100" fill="#234a94"/><g fill="#eef4fc">' + U.star(196, 194, 16) + U.star(364, 306, 10) + U.star(26, 306, 10) + '</g></svg>' +
      '<div class="ln"><span>Thế giới nội tâm</span><span>' + d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear() + '</span></div><h1>My World</h1><button class="me" data-me aria-label="Đổi ảnh của mình"><span>' + (me ? '<img src="' + esc(me) + '" alt="Ảnh của mình">' : 'Chạm để đặt<br>ảnh của mình') + '</span></button><div class="bow">' + U.bow('#4f82d6', '#1f3f7d', '#8fb8f0') + '</div>' +
      top.map((r, i) => planet(r, i, POS[i])).join('') + '</div></div>' +
      '<div class="bd"><p class="mt">Đây là cuộc đời mình,<br>mình là nhân vật chính.</p>' + (rest.length ? '<div class="more">' + rest.map((r, i) => planet(r, i + 1)).join('') + '</div>' : '') +
      '<button class="dr" data-go="vision" style="background:#1f4488;color:#f1f5f8"><svg aria-hidden="true" viewBox="150 0 200 176"><g transform="rotate(8 270 90)"><rect x="222" y="26" width="92" height="116" fill="#f8fafc"/><rect x="229" y="33" width="78" height="84" fill="#6f9ade"/><circle cx="284" cy="56" r="12" fill="#eef4fc"/><path d="M229 117V92l22-20 18 18 14-10 24 20v17z" fill="#1f3a6e"/></g><g transform="rotate(-9 215 110)"><rect x="180" y="66" width="74" height="92" fill="#f8fafc"/><rect x="186" y="72" width="62" height="66" fill="#8fb8f0"/><circle cx="217" cy="105" r="15" fill="#1f4488"/><ellipse cx="217" cy="105" rx="26" ry="7" fill="none" stroke="#1f4488" stroke-width="2.500" transform="rotate(-18 217 105)"/></g><g fill="#eef4fc">' + U.star(168, 42, 12) + '</g></svg><b>Vision<br><em style="color:#8fb8f0">Board</em></b><small>Mở bảng 2027</small></button>' +
      '<button class="dr" data-go="love" style="background:#8fb8f0;color:#0c1531;height:150px"><svg aria-hidden="true" viewBox="180 0 170 150"><g fill="none" stroke="#1f4488" stroke-width="1.500"><ellipse cx="268" cy="76" rx="66" ry="34" transform="rotate(-24 268 76)"/><ellipse cx="268" cy="76" rx="66" ry="34" transform="rotate(24 268 76)"/></g><circle cx="246" cy="70" r="25" fill="#0c1531"/><circle cx="291" cy="82" r="20" fill="#f8fafc"/><g fill="#f8fafc">' + U.star(330, 30, 11) + '</g></svg><b>Người ấy<br><em style="color:#1f4488">của mình</em></b><small>Mở bảng Love</small></button>' +
      '<div class="fs">' +
      fold('today', 'Viết hôm nay', 'Một câu hỏi cho mình', '#3d68b5', 'background-color:#cfe0f7;background-image:linear-gradient(90deg,rgba(47,95,179,.42) 50%,transparent 50%),linear-gradient(rgba(47,95,179,.42) 50%,transparent 50%);background-size:24px 24px') +
      fold('loves', 'Yêu thích', '100 điều mình yêu', '#3d68b5', 'background:#8fb8f0', cons) +
      fold('letters', 'Thư', W.state.letters.length ? W.state.letters.length + ' trang đã viết' : 'Những trang dài hơn', '#5f8fd8', 'background:repeating-linear-gradient(90deg,#f8fafc 0 11px,#7ea6de 11px 22px)') +
      fold('wander', 'Dạo chơi', 'Đọc lại mình ngày trước', '#2f5fb3', 'background-color:#1f3a6e;background-image:radial-gradient(#cfe0f7 15%,transparent 17%),radial-gradient(#cfe0f7 15%,transparent 17%);background-size:26px 26px;background-position:0 0,13px 13px') +
      fold('vision', 'Mảnh ghép', 'Câu hỏi, bảng ghép, điều đã thành thật', '#5f8fd8', 'background:#13224a', orbit) +
      '</div><button class="sh" data-go="shadow"><span><b>The Shadow</b><small>Phần còn lại của mình</small></span><svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#cfe0f7"/><circle cx="30" cy="20" r="15" fill="#000"/></svg></button></div>';
    if (sx) $('.more', home).scrollLeft = sx;
  }

  const cur = () => (($('.panel.on') || {}).id) || 'map';
  let vv = '';
  const full = () => { const c = cur(); return c === 'shadow' || (c === 'vision' && (vv || 'lc27') === 'lc27'); };
  function sync() {
    const c = cur(); vv = (($('.vb-nav .on') || {}).dataset || {}).vv || 'lc27';
    if (full()) body.dataset.full = '1'; else delete body.dataset.full;
    const b = !(c === 'map' || full()); bar.hidden = !b;
    if (b) bar.innerHTML = '<button class="bk" data-home aria-label="Về My World">' + U.back + '</button><h1>' + (TT[c] || '') + '</h1>';
    foot.classList.toggle('hidden0', c !== 'map'); body.classList.toggle('mapon', c === 'map');
    if (c === 'map') paint();
  }
  const tab = id => { const b = $('.tab[data-tab="' + id + '"]'); if (b) b.click(); };
  function goVision(area) {
    tab('vision'); const l = $('.vb-nav [data-vv=lc27]'); if (l && !l.classList.contains('on')) l.click();
    const f = $('#lc27-frame'), msg = { t: 'vb-open', area: area || '' };
    if (area && !f.dataset.ok) f.src = 'vision.html?v=4#a-' + area; else try { f.contentWindow.postMessage(msg, location.origin); } catch (e) {}
    f.dataset.ok = '1'; sync(); scrollTo(0, 0);
  }
  document.addEventListener('click', async e => {
    const q = s => e.target.closest(s); let b;
    if (q('#mwBar [data-home]')) { tab('map'); sync(); scrollTo(0, 0); }
    else if ((b = q('#mwHome [data-r]'))) { W.openRealm(b.dataset.r); setTimeout(realmBtn, 0); }
    else if ((b = q('#mwHome [data-g]'))) { tab(b.dataset.g); if (b.dataset.g === 'vision') { const x = $('.vb-nav [data-vv=ask]'); if (x) x.click(); } sync(); scrollTo(0, 0); }
    else if ((b = q('#mwHome [data-go]'))) { const g = b.dataset.go; if (g === 'shadow') { tab('shadow'); sync(); scrollTo(0, 0); } else goVision(g === 'love' ? 'love' : ''); }
    else if (q('#mwHome [data-me]')) {
      const f = (await U.pick())[0]; if (!f) return;
      try { const x = await U.shrink(f, 1600, .85); let id; try { id = (await Life.assets.upload(x.blob)).id; } catch (err) { id = (await U.shrink(f, 700, .75)).url; } await Life.db.doc('vb27/main').set({ me: id, updated: new Date().toISOString() }, { merge: true }); paint(); } catch (err) { alert(err.message); }
    } else if (q('.vb-nav button')) setTimeout(sync, 0);
  });
  // ảnh bìa cho từng vùng đất
  function realmBtn() {
    const row = $('#realm-head .row-actions'); if (!row || $('[data-rc]', row)) return;
    const b = document.createElement('button'); b.className = 'ghost-btn'; b.dataset.rc = ''; b.textContent = 'Đổi ảnh bìa'; row.appendChild(b);
    b.onclick = async () => { const f = (await U.pick())[0]; if (!f) return; try { const x = await U.shrink(f, 500, .8), id = W.realm; cov[id] = x.url; asked[id] = 1; await W.setPhotos('mw-cover:' + id, [x.url]); W.flag('Đã đổi ảnh bìa ✓'); } catch (err) { alert(err.message); } };
  }
  new MutationObserver(realmBtn).observe($('#realm-head'), { childList: true });
  new MutationObserver(sync).observe($('main'), { attributes: true, attributeFilter: ['class'], subtree: true });
  Life.onPhotos(paint); let t = 0; Life.onChange(() => { clearTimeout(t); t = setTimeout(paint, 300); });
  window.MW26 = { paint };
  sync();
})();
