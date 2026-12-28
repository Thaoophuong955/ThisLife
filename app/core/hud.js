/* hud.js — bản đồ tổng quan ở màn Hôm nay.
   - Chỉ ĐỌC dữ liệu có sẵn trong app, không gọi AI, không tốn token.
   - Quả cầu: mỗi chấm sáng là một điều đã ghi trong app (việc xong, trang nhật ký, bài học, buổi tập, mục My World…).
   - Bật/tắt giao diện và ẩn số tiền: lưu trên từng máy. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const NODES = [['viec', 'Việc', 'lich'], ['tien', 'Tiền', 'tien'], ['hoc', 'Đang học', 'tienganh'], ['khoe', 'Sức khỏe', 'suckhoe'], ['nk', 'Nhật ký', 'nhatky'], ['tg', 'Thế giới', 'thegioi']];
  const POS = { viec: [14, 13], tien: [86, 13], hoc: [12.5, 46], khoe: [87.5, 46], nk: [14, 79], tg: [86, 79] };
  let on = ls('hud-on') !== '0', hide = ls('hud-hide') === '1', sel = 'all', D = null, home = true;
  const C = 2 * Math.PI * 27;
  const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
  const EYEX = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM4 20 20 4"/></svg>';
  const GEAR = '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>';

  let redraw = null, md = 'idle', lvT = 0, lv = 0, boot = 0, bootAt = 0, away = 0; const waves = [];
  function mount(openSet, rd) {
    redraw = rd;
    $('hud').innerHTML = '<div class="in"><div class="top"><p><span id="hSay"></span></p><button class="tb" id="hEye"></button><button class="tb" id="hSet" aria-label="Cài đặt">' + GEAR + '</button></div>' +
      '<div id="map"><canvas id="mapC" aria-hidden="true"></canvas><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6faff"/><stop offset=".45" stop-color="#35b4ff"/><stop offset="1" stop-color="#a79bff"/></linearGradient></defs></svg>' +
      '<button class="core" id="hCore"><b id="hTime"></b><span id="hDay"></span><em id="hIns"></em></button>' +
      NODES.map(([k, l]) => '<button class="nd" data-nd="' + k + '" aria-controls="read" style="left:' + POS[k][0] + '%;top:' + POS[k][1] + '%"><span class="g"><svg viewBox="0 0 72 72"><circle class="tk" cx="36" cy="36" r="33.5"/><circle class="bk" cx="36" cy="36" r="27"/><circle class="vl" cx="36" cy="36" r="27" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg><span class="v"></span></span><span class="l">' + l + '</span></button>').join('') +
      '</div><section id="read" aria-live="polite"></section><p class="syn" id="hSyn"></p></div>';
    $('hSet').onclick = openSet;
    $('hEye').onclick = () => { hide = !hide; ls('hud-hide', hide ? '1' : '0'); if (redraw) redraw(); else draw(); };
    $('hCore').onclick = () => { if (moved) return; if (sel !== 'all') { sel = 'all'; draw(); } else if (window.Jarvis) Jarvis.play(); else ask(); };
    $('read').addEventListener('click', e => { if (e.target.closest('[data-hask]')) ask(); });
    $('map').addEventListener('click', e => { const b = e.target.closest('[data-nd]'); if (b) { sel = sel === b.dataset.nd ? 'all' : b.dataset.nd; draw(); const v = $('v-today'), y = $('read').getBoundingClientRect().top; if (sel !== 'all' && y > innerHeight * .45) v.scrollBy({ top: y - innerHeight * .3, behavior: reduce.matches ? 'auto' : 'smooth' }); } });
    globe(); start(); apply();
    document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 18e5) start(); });
  }
  // khởi động: chấm sáng bay về thành quả cầu, sáu vòng lần lượt chạy lên
  function start() { if (reduce.matches) { boot = 1; return; } boot = 0; bootAt = performance.now(); const m = $('map'); m.classList.remove('boot'); void m.offsetWidth; m.classList.add('boot'); setTimeout(() => m.classList.remove('boot'), 2600); wake(); }
  const ask = () => { $('aiCard').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' }); $('askT').focus({ preventScroll: true }); };
  const apply = () => { document.body.classList.toggle('hud', on && home); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = on && home ? '#04142b' : '#b8f5d0'; wake(); };

  /* mỗi ngày một câu, viết riêng cho app này; thêm bớt thoải mái, giữ dưới ~36 ký tự cho vừa quả cầu */
  const INS = ['Bước nhỏ vẫn là bước tới.', 'Chậm cũng được, miễn là thật.', 'Hôm nay chọn mình trước đã.', 'Làm xong hơn làm hoàn hảo.', 'Bạn từng khó hơn thế này rồi.', 'Giữ nhịp, đừng giữ áp lực.', 'Một việc quan trọng là đủ.', 'Tò mò hơn là lo lắng.', 'Cứ bắt đầu, rồi sẽ rõ.', 'Nghỉ cũng là một phần của việc.', 'Bạn đang xây thứ của riêng mình.', 'Ít hơn, nhưng tốt hơn.', 'Đời này bạn là nhân vật chính.', 'Mỗi ngày thắp thêm một chấm sáng.', 'Điều bạn lặp lại sẽ thành bạn.', 'Can đảm là làm khi còn run.', 'Tiền theo kế hoạch, lòng thảnh thơi.', 'Học một chút, nhớ thật lâu.', 'Đừng so chương 1 với chương 20.', 'Thở sâu. Rồi làm tiếp.', 'Ngày thường cũng đáng nhớ.', 'Nói không cũng là một lựa chọn.', 'Bạn không trễ. Bạn đang đi.', 'Thử đi, sai thì sửa.', 'Dịu dàng với mình hôm nay nhé.', 'Việc khó chia nhỏ là hết khó.', 'Giàu có là có thời gian để sống.', 'Tin vào tay nghề của mình.', 'Có gì vui hôm nay không?', 'Cứ sáng theo cách của mình.', 'Mai này nhìn lại sẽ thương lắm.'];
  const WDS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function clock() {
    if (!$('hTime')) return;
    const d = new Date(), p = n => String(n).padStart(2, '0'), t = p(d.getHours()) + ':' + p(d.getMinutes()); if ($('hTime').textContent === t) return;
    const day = WDS[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    $('hTime').textContent = t; $('hDay').textContent = day; $('hIns').textContent = INS[n % INS.length];
    $('hCore').setAttribute('aria-label', t + ', ' + day + '. ' + INS[n % INS.length] + ' Chạm để nghe bản tin');
  }
  setInterval(() => { if (on && home && !document.hidden) clock(); }, 1000);
  document.addEventListener('visibilitychange', clock);

  /* D = { say, sum, dots:[nhóm…], sync, nodes:{k:{v,p,warn,badge,title,rows:[[nhãn,giá trị,cảnh báo,là tiền]],html,foot,btn}}} */
  function paint(d) { D = d; draw(); }
  function draw() {
    if (!D || !$('map')) return;
    const m = s => hide ? '•••' : s; document.body.classList.toggle('hmoney', hide);
    $('hSay').textContent = D.say; clock();
    $('hEye').innerHTML = hide ? EYEX : EYE; $('hEye').setAttribute('aria-label', hide ? 'Hiện số tiền' : 'Ẩn số tiền');
    NODES.forEach(([k, l]) => {
      const n = D.nodes[k], b = document.querySelector('[data-nd=' + k + ']'), v = b.querySelector('.v'), t = n.money ? m(n.v) : n.v;
      v.textContent = t; v.classList.toggle('s', t.length > 5);
      b.classList.toggle('warn', !!n.warn); b.setAttribute('aria-expanded', k === sel);
      b.querySelector('.vl').style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, n.p || 0)));
      b.querySelector('.vl').style.visibility = n.p > 0 ? '' : 'hidden';
      let bd = b.querySelector('.n'); if (n.badge) { if (!bd) { bd = document.createElement('span'); bd.className = 'n'; b.querySelector('.g').appendChild(bd); } bd.textContent = n.badge; bd.setAttribute('aria-label', n.badge + ' quá hạn'); } else if (bd) bd.remove();
    });
    const n = D.nodes[sel], h = '<h2>' + n.title + '<button ' + (sel === 'all' ? 'data-hask="1"' : 'data-go="' + (n.go || NODES.find(x => x[0] === sel)[2]) + '"') + '>' + n.btn + '</button></h2>' + (n.html || '') +
      (n.rows || []).map(r => '<div class="rw' + (r[2] ? ' w' : '') + '"><span>' + r[0] + '</span><b>' + (r[3] ? m(r[1]) : r[1]) + '</b></div>').join('') + (n.foot ? '<p class="ft">' + n.foot + '</p>' : '');
    const R = $('read'); if (R._h !== h) { R._h = h; R.innerHTML = h; }
    wake();
  }
  const sync = t => { if ($('hSyn')) $('hSyn').textContent = t; };

  /* ---------- quả cầu ---------- */
  let cv, cx, W = 0, H = 0, dpr = 1, ang = 0, tilt = -.32, vel = 0, raf = 0, last = 0, seen = true, moved = false;
  const N = 720, P = [], ORD = [];
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; P.push([Math.cos(a) * r, y, Math.sin(a) * r]); ORD.push(i); }
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ORD[i], ORD[j]] = [ORD[j], ORD[i]]; }
  const RANK = []; ORD.forEach((p, r) => RANK[p] = r);
  function globe() {
    cv = $('mapC'); cx = cv.getContext('2d');
    new ResizeObserver(() => { size(); frame(performance.now(), true); }).observe($('map'));
    new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe($('map'));
    document.addEventListener('visibilitychange', wake); reduce.addEventListener('change', wake);
    let x0 = null, y0 = 0; const el = $('map');
    el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; moved = false; });
    addEventListener('pointermove', e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; if (moved) { ang += dx * .009; vel = dx * .009; x0 = e.clientX; tilt = Math.max(-1, Math.min(1, tilt - (e.clientY - y0) * .004)); y0 = e.clientY; if (reduce.matches) frame(performance.now(), true); } });
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { x0 = null; setTimeout(() => { moved = false; }, 60); }));
    size();
  }
  function size() { const r = $('map').getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; }
  const live = () => on && home && seen && !document.hidden && !!cx;
  function wake() { if (!live()) return; if (!W) size(); if (reduce.matches) { frame(performance.now(), true); return; } if (!raf) raf = requestAnimationFrame(loop); }
  function loop(t) { raf = 0; if (!live() || reduce.matches) return; if (t - last > 30) frame(t); raf = requestAnimationFrame(loop); }
  function frame(t, still) {
    if (!cx || !W) return;
    const dt = still ? 0 : Math.min(60, t - last) / 1000; last = t; ang += dt * .16 + vel; vel *= .92; if (Math.abs(vel) < .0004) vel = 0;
    if (boot < 1) boot = still ? 1 : Math.min(1, (t - bootAt) / 1500); lv += (lvT - lv) * (lvT > lv ? .55 : .22); if (md === 'think') ang += dt * 1.5;
    const E = 1 - Math.pow(1 - boot, 3), talk = md === 'speak' || md === 'listen', X = W / 2, Y = H * .47, R = Math.min(W * .245, H * .25) * (.55 + .45 * E) * (1 + (talk ? lv * .07 : 0)), ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt), g = cx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // quầng sáng
    let gr = g.createRadialGradient(X, Y, R * .1, X, Y, R * 1.7); gr.addColorStop(0, 'rgba(64,180,255,' + (.36 + lv * .4) + ')'); gr.addColorStop(.55, 'rgba(36,130,240,.18)'); gr.addColorStop(1, 'rgba(30,120,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // đường nối tới từng mảng, hạt sáng chạy về tâm
    NODES.forEach(([k], i) => {
      const nx = POS[k][0] / 100 * W, ny = POS[k][1] / 100 * H, dx = nx - X, dy = ny - Y, L = Math.hypot(dx, dy), s = k === sel; if (boot < 1 && E < .75) return; const a = (R * 1.16) / L, b = (L - 36) / L; if (b <= a) return;
      const px = u => X + dx * u, py = u => Y + dy * u;
      g.strokeStyle = s ? 'rgba(160,238,255,.95)' : 'rgba(84,176,240,.42)'; g.lineWidth = s ? 1.8 : 1; g.beginPath(); g.moveTo(px(a), py(a)); g.lineTo(px(b), py(b)); g.stroke();
      const u = b - (b - a) * (((t / 2600) + i * .17) % 1); g.fillStyle = D && D.nodes[k].warn ? '#ffb454' : '#c8f6ff'; g.beginPath(); g.arc(px(u), py(u), s ? 2.6 : 1.8, 0, 7); g.fill();
    });
    // sóng báo vừa làm xong một việc: từ tâm chạy ra đúng vòng đó
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i], q = (t - w.t) / 1300; if (q >= 1) { waves.splice(i, 1); continue; } if (q < 0) continue; const nx = POS[w.k][0] / 100 * W, ny = POS[w.k][1] / 100 * H, f = Math.min(1, q / .4); if (f < 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X + (nx - X) * f, Y + (ny - Y) * f, 5, 0, 7); g.fill(); } else { const z = (q - .4) / .6; g.strokeStyle = 'rgba(190,244,255,' + (1 - z) + ')'; g.lineWidth = 3 * (1 - z) + .5; g.beginPath(); g.arc(nx, ny, 34 + z * 30, 0, 7); g.stroke(); } }
    // vành sóng âm khi nghe và nói
    if (talk) { g.strokeStyle = md === 'listen' ? 'rgba(255,255,255,.9)' : 'rgba(127,227,255,.85)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, r = R * 1.12 + (Math.sin(a * 9 + t / 130) + Math.sin(a * 5 - t / 210)) * (1.2 + lv * R * .05), x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // hai vành quanh cầu
    const foil = g.createLinearGradient(X - R, Y - R, X + R, Y + R), sh = (Math.sin(t / 1700) + 1) / 2; foil.addColorStop(0, '#d6faff'); foil.addColorStop(.25 + sh * .4, '#2da8ff'); foil.addColorStop(1, '#a79bff');
    g.strokeStyle = foil; g.lineWidth = 2.2; g.beginPath(); g.arc(X, Y, R * 1.12, ang * .8, ang * .8 + 1.9); g.stroke(); g.beginPath(); g.arc(X, Y, R * 1.12, ang * .8 + 3.1, ang * .8 + 4.4); g.stroke();
    g.strokeStyle = 'rgba(120,205,255,.4)'; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, R * 1.12, 0, 7); g.stroke();
    // chấm: tối = nền, sáng = điều đã ghi
    const lit = D ? Math.min(N, D.sum) : 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) {
      const isLit = RANK[i] < lit; if (isLit !== !!pass) continue;
      const p0 = P[i], ou = 1 + (1 - E) * (1.5 + (i * 37 % 100) / 28) + (md === 'speak' ? lv * .16 * ((i * 53 % 100) / 100) : 0), p = ou === 1 ? p0 : [p0[0] * ou, p0[1] * ou, p0[2] * ou], x = p[0] * ca + p[2] * sa, z0 = -p[0] * sa + p[2] * ca, y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct, d = Math.max(0, Math.min(1, (z + 1) / 2));
      if (isLit) { const tw = .75 + .25 * Math.sin(t / 500 + i); g.fillStyle = 'rgba(' + (i % 5 ? '190,244,255' : '196,186,255') + ',' + (.25 + d * .75) * tw + ')'; g.beginPath(); g.arc(X + x * R, Y + y * R, 1.1 + d * 1.5, 0, 7); g.fill(); if (d > .6) { g.fillStyle = 'rgba(120,215,255,' + (d - .6) * .5 + ')'; g.beginPath(); g.arc(X + x * R, Y + y * R, 5, 0, 7); g.fill(); } }
      else { g.fillStyle = 'rgba(70,160,235,' + (.1 + d * .42) + ')'; g.fillRect(X + x * R - .8, Y + y * R - .8, 1.5, 1.5); }
    }
    // làm dịu phần giữa để đọc chữ
    gr = g.createRadialGradient(X, Y, 0, X, Y, R * .78); gr.addColorStop(0, 'rgba(5,30,66,.86)'); gr.addColorStop(.6, 'rgba(5,30,66,.6)'); gr.addColorStop(1, 'rgba(5,30,66,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, R * .78, 0, 7); g.fill();
  }

  window.Hud = {
    mount, paint, sync, start,
    mode: m => { md = m; document.body.dataset.jv = m; wake(); }, level: v => { lvT = v; }, pulse: k => { if (POS[k] && !reduce.matches) { waves.push({ k, t: performance.now() + waves.length * 260 }); wake(); } },
    isOn: () => on, setOn: v => { on = v; ls('hud-on', v ? '1' : '0'); apply(); },
    masked: () => hide,
    home: v => { home = v; apply(); }
  };
})();
