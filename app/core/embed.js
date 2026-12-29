/* embed.js — dùng trong This Life / My World khi chạy bên trong app chính */
(function () {
  const inShell = window.top !== window;
  // mở thẳng file nhật ký / My World thì đưa về app chính để đi qua lớp khóa mật khẩu
  const own = location.pathname.match(/^(.*\/app\/)(?:apps\/)?(thislife|myworld|vision|shadow)\.html$/);
  if (!inShell && own) { location.replace(own[1] + '#/' + (own[2] === 'thislife' ? 'nhatky' : 'thegioi')); return; }
  window.LifeEmbed = {
    inShell,
    openSettings() { if (!inShell) return false; try { parent.postMessage({ t: 'life-settings' }, location.origin); } catch (e) { return false; } return true; }
  };
  // Khi máy khác vừa sửa dữ liệu của app này → tải lại để không ghi đè lên bản mới hơn
  let pending = false;
  const busy = () => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    return [...document.querySelectorAll('.modal')].some(m => !m.hidden);
  };
  // chỉ tải lại lúc mình quay lại app / mở lại tab này, để không mất chữ đang gõ dở
  function tryReload() { if (!pending || busy() || document.hidden) return; location.reload(); }
  let shown = !document.hidden;
  Life.onStale(() => { pending = true; if (!shown) tryReload(); });
  document.addEventListener('visibilitychange', () => { shown = !document.hidden; if (shown) tryReload(); });
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.t === 'life-activate') tryReload(); });
  addEventListener('blur', () => { shown = false; });
  addEventListener('focus', () => { shown = true; });
})();
