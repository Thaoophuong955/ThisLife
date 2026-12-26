/* life.js — lõi dùng chung của app "Lịch của tôi"
   - Kho dữ liệu: lưu ngay trên máy (IndexedDB) rồi đồng bộ lên Supabase (1 tài khoản, mọi thiết bị).
   - window.storage  : kho key–value cho This Life / My World (giữ nguyên cách các app cũ lưu).
   - window.claude   : giả lập db / assets / sample mà app Lịch đã dùng khi còn chạy trong Claude.
   - Life.ai         : gọi Claude API (key chỉ lưu trên từng máy, không đồng bộ, không lên GitHub). */
(function () {
  'use strict';
  if (window.Life) return;
  const CFG = window.LIFE_CONFIG || {};
  const IS_TOP = window.top === window;
  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && !/YOUR-/.test(CFG.supabaseUrl + CFG.supabaseAnonKey));
  const sb = configured && window.supabase
    ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: IS_TOP, storageKey: 'life-auth', detectSessionInUrl: false }
      })
    : null;
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('life-sync') : null;
  const BIG = 200000;               // giá trị lớn hơn ~200KB (bộ ảnh) → để ở kho file, không nhét vào bảng
  const LOCAL_ONLY = /ai-cfg/;      // các khóa chỉ để trên máy (vd. key ChatGPT cũ của This Life)
  const now = () => new Date().toISOString();
  const ms = s => (s ? Date.parse(s) || 0 : 0);
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const hex = s => Array.from(new TextEncoder().encode(s)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 180);
  const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  /* ---------- IndexedDB ---------- */
  let idbP = null;
  function idb() {
    if (!idbP) idbP = new Promise((res, rej) => {
      const q = indexedDB.open('life-cache-v1', 1);
      q.onupgradeneeded = () => { const d = q.result; ['docs', 'kv', 'out', 'meta'].forEach(n => d.createObjectStore(n)); };
      q.onsuccess = () => { q.result.onclose = () => { idbP = null; }; res(q.result); }; q.onerror = () => { idbP = null; rej(q.error); };
    });
    return idbP;
  }
  // iPhone hay tự ngắt kết nối khi app nằm nền: mở lại rồi ghi tiếp
  async function txn(stores, mode) { let d = await idb(); try { return d.transaction(stores, mode); } catch (e) { idbP = null; d = await idb(); return d.transaction(stores, mode); } }
  const rq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function T(store, mode, fn) {
    const t = await txn(store, mode), s = t.objectStore(store);
    const out = fn(s);
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
    return out instanceof IDBRequest ? out.result : out;
  }
  const metaGet = k => T('meta', 'readonly', s => s.get(k));
  const metaSet = (k, v) => T('meta', 'readwrite', s => s.put(v, k));

  /* ---------- bộ nhớ trong ---------- */
  const D = new Map();   // coll -> Map(id -> {data,u,del})
  const K = new Map();   // key  -> {v,u,del,local}
  const OUT = new Set(); // khóa chờ đẩy lên: 'd:coll/id' | 'k:key'
  const readKeys = new Set();
  let fresh = false;     // đã có bản mới nhất từ máy chủ trong phiên này
  const coll = c => { if (!D.has(c)) D.set(c, new Map()); return D.get(c); };

  async function loadAll() {
    const d = await idb();
    await new Promise((res, rej) => {
      const t = d.transaction(['docs', 'kv', 'out'], 'readonly');
      const cd = t.objectStore('docs').openCursor();
      cd.onsuccess = () => { const c = cd.result; if (!c) return; const r = c.value; coll(r.c).set(r.id, { data: r.data, u: r.u, del: r.del }); c.continue(); };
      const ck = t.objectStore('kv').openCursor();
      ck.onsuccess = () => { const c = ck.result; if (!c) return; K.set(c.key, c.value); c.continue(); };
      const co = t.objectStore('out').getAllKeys();
      co.onsuccess = () => co.result.forEach(k => OUT.add(k));
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  }
  async function reloadKeys(keys) {
    const t = await txn(['docs', 'kv'], 'readonly');
    const colls = new Set(), kvs = [];
    await Promise.all(keys.map(k => {
      if (k.startsWith('d:')) {
        const p = k.slice(2), i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1);
        return rq(t.objectStore('docs').get(p)).then(r => { if (r) coll(c).set(id, { data: r.data, u: r.u, del: r.del }); else coll(c).delete(id); colls.add(c); });
      }
      const key = k.slice(2);
      return rq(t.objectStore('kv').get(key)).then(r => { if (r) K.set(key, r); else K.delete(key); kvs.push(key); });
    }));
    return { colls, kvs };
  }

  /* ---------- sự kiện ---------- */
  const listeners = new Set();     // {c, id, cb}
  const changeCbs = new Set();     // Life.onChange
  const staleCbs = new Set();
  let emitQ = new Set(), emitT = null;
  function emit(colls) {
    colls.forEach(c => emitQ.add(c));
    if (emitT) return;
    emitT = setTimeout(() => {
      const cs = emitQ; emitQ = new Set(); emitT = null;
      listeners.forEach(l => { if (cs.has(l.c)) fire(l); });
      changeCbs.forEach(f => { try { f({ colls: [...cs] }); } catch (e) { console.warn(e); } });
    }, 0);
  }
  function emitAll() { emit(new Set([...D.keys(), ...[...listeners].map(l => l.c)])); }
  function fire(l) {
    try { l.cb(l.id == null ? snapColl(l.c) : snapDoc(l.c, l.id)); } catch (e) { console.warn(e); }
  }
  function snapDoc(c, id) {
    const r = coll(c).get(id), ok = !!(r && !r.del);
    return { id, exists: ok, data: () => (ok ? clone(r.data) : undefined), metadata: { fromCache: !fresh } };
  }
  function snapColl(c) {
    const docs = [];
    coll(c).forEach((r, id) => { if (!r.del) docs.push({ id, exists: true, data: () => clone(r.data) }); });
    return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: !fresh } };
  }
  function post(msg) { try { bc && bc.postMessage(msg); } catch (e) {} }
  if (bc) bc.onmessage = async ev => {
    const m = ev.data || {};
    if (m.t === 'keys') {
      const r = await reloadKeys(m.keys);
      if (m.fresh) fresh = true;
      if (r.colls.size) emit(r.colls);
      if (r.kvs.length) {
        changeCbs.forEach(f => { try { f({ colls: [], kv: r.kvs }); } catch (e) {} });
        if (m.remote && r.kvs.some(k => readKeys.has(k))) staleCbs.forEach(f => f(r.kvs));
      }
    } else if (m.t === 'pulled') { fresh = true; pulledRes(); emitAll(); }
    else if (m.t === 'push') schedulePush(300);
  };

  /* ---------- ghi ---------- */
  async function writeDoc(c, id, data, del) {
    const rec = { data: del ? null : clone(data), u: now(), del: !!del };
    coll(c).set(id, rec);
    const key = 'd:' + c + '/' + id;
    OUT.add(key);
    const t = await txn(['docs', 'out'], 'readwrite');
    t.objectStore('docs').put({ c, id, data: rec.data, u: rec.u, del: rec.del }, c + '/' + id);
    t.objectStore('out').put(1, key);
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
    emit(new Set([c])); post({ t: 'keys', keys: [key] }); schedulePush(400);
  }
  async function writeKv(key, v, del) {
    const local = LOCAL_ONLY.test(key);
    const rec = { v: del ? null : v, u: now(), del: !!del, local };
    K.set(key, rec);
    const okey = 'k:' + key;
    const t = await txn(['kv', 'out'], 'readwrite');
    t.objectStore('kv').put(rec, key);
    if (!local) { OUT.add(okey); t.objectStore('out').put(1, okey); }
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
    post({ t: 'keys', keys: [okey] });
    changeCbs.forEach(f => { try { f({ colls: [], kv: [key] }); } catch (e) {} });
    if (!local) schedulePush(600);
  }

  /* ---------- tài khoản ---------- */
  let uidCache = null;
  async function uid() {
    if (!sb) return null;
    if (uidCache) return uidCache;
    try { const { data } = await sb.auth.getSession(); uidCache = data && data.session ? data.session.user.id : null; } catch (e) { uidCache = null; }
    return uidCache;
  }
  if (sb) sb.auth.onAuthStateChange((ev, s) => { uidCache = s ? s.user.id : null; if (IS_TOP && s && ev === 'SIGNED_IN') { pull(); schedulePush(500); } });

  /* ---------- đẩy lên ---------- */
  let pushing = false, pushAgain = false, pushT = null, pushFails = 0;
  const syncState = { lastPush: null, lastPull: null, error: null, pending: 0 };
  function schedulePush(d) { clearTimeout(pushT); pushT = setTimeout(push, d || 500); }
  async function push() {
    if (!sb) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    try {
      const me = await uid(); if (!me) return;
      const docRows = [], kvRows = [], sent = [];
      for (const key of [...OUT]) {
        if (key.startsWith('d:')) {
          const p = key.slice(2), i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1), r = coll(c).get(id);
          if (!r) { sent.push([key, null]); continue; }
          docRows.push({ user_id: me, coll: c, id, data: r.del ? null : r.data, deleted: r.del, updated_at: r.u }); sent.push([key, r.u]);
        } else {
          const k = key.slice(2), r = K.get(k);
          if (!r || r.local) { sent.push([key, null]); continue; }
          let v = r.del ? null : r.v;
          if (v && v.length > BIG && !v.startsWith('@file:')) {
            const path = me + '/kv/' + hex(k) + '.txt';
            const up = await sb.storage.from('files').upload(path, new Blob([v], { type: 'text/plain' }), { upsert: true, contentType: 'text/plain' });
            if (up.error) throw up.error;
            v = '@file:' + path;
          }
          kvRows.push({ user_id: me, k, v, deleted: r.del, updated_at: r.u }); sent.push([key, r.u]);
        }
      }
      for (let i = 0; i < docRows.length; i += 200) {
        const { error } = await sb.from('docs').upsert(docRows.slice(i, i + 200), { onConflict: 'user_id,coll,id' });
        if (error) throw error;
      }
      for (let i = 0; i < kvRows.length; i += 50) {
        const { error } = await sb.from('kv').upsert(kvRows.slice(i, i + 50), { onConflict: 'user_id,k' });
        if (error) throw error;
      }
      const done = [];
      for (const [key, u] of sent) {
        let cur = null;
        if (key.startsWith('d:')) { const p = key.slice(2), i = p.indexOf('/'), r = coll(p.slice(0, i)).get(p.slice(i + 1)); cur = r ? r.u : null; }
        else { const r = K.get(key.slice(2)); cur = r ? r.u : null; }
        if (u === null || cur === u) { OUT.delete(key); done.push(key); }
      }
      if (done.length) await T('out', 'readwrite', s => { done.forEach(k => s.delete(k)); });
      syncState.lastPush = now(); syncState.error = null; pushFails = 0;
    } catch (e) {
      console.warn('push', e); syncState.error = (e && e.message) || String(e); pushFails++;
      schedulePush(Math.min(60000, 5000 * pushFails));
    } finally {
      pushing = false; syncState.pending = OUT.size; notifySync();
      if (pushAgain) { pushAgain = false; schedulePush(100); }
    }
  }

  /* ---------- tải về (chỉ khung chính làm, các tab con nhận qua BroadcastChannel) ---------- */
  let pulling = null;
  function pull() { if (!pulling) pulling = doPull().finally(() => { pulling = null; }); return pulling; }
  async function doPull() {
    if (!sb) { markPulled(); return; }
    const me = await uid(); if (!me) { markPulled(); return; }
    try {
      const changed = [], colls = new Set(), kvRemote = [];
      const d = await idb();
      for (const tbl of ['docs', 'kv']) {
        let since = (await metaGet('pull-' + tbl + '-' + me)) || '1970-01-01T00:00:00Z';
        const from = new Date(ms(since) - 60000).toISOString();   // lùi 1 phút cho chắc không sót
        let cursor = from, maxSeen = since;
        for (let page = 0; page < 50; page++) {
          const { data, error } = await sb.from(tbl).select(tbl === 'docs' ? 'coll,id,data,deleted,updated_at,server_at' : 'k,v,deleted,updated_at,server_at')
            .gt('server_at', cursor).order('server_at', { ascending: true }).limit(1000);
          if (error) throw error;
          if (!data.length) break;
          const t = d.transaction([tbl], 'readwrite'), st = t.objectStore(tbl);
          for (const row of data) {
            if (tbl === 'docs') {
              const key = 'd:' + row.coll + '/' + row.id, loc = coll(row.coll).get(row.id);
              if (loc && OUT.has(key) && ms(loc.u) > ms(row.updated_at)) continue;
              if (loc && ms(loc.u) > ms(row.updated_at)) continue;
              if (loc && loc.u && ms(loc.u) === ms(row.updated_at)) continue;
              const rec = { data: row.deleted ? null : row.data, u: row.updated_at, del: !!row.deleted };
              coll(row.coll).set(row.id, rec);
              st.put({ c: row.coll, id: row.id, data: rec.data, u: rec.u, del: rec.del }, row.coll + '/' + row.id);
              changed.push(key); colls.add(row.coll);
            } else {
              const key = 'k:' + row.k, loc = K.get(row.k);
              if (loc && ms(loc.u) >= ms(row.updated_at)) continue;
              const rec = { v: row.deleted ? null : row.v, u: row.updated_at, del: !!row.deleted };
              K.set(row.k, rec); st.put(rec, row.k);
              changed.push(key); kvRemote.push(row.k);
            }
          }
          await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
          cursor = data[data.length - 1].server_at;
          if (ms(cursor) > ms(maxSeen)) maxSeen = cursor;
          if (data.length < 1000) break;
        }
        await metaSet('pull-' + tbl + '-' + me, maxSeen);
      }
      syncState.lastPull = now(); syncState.error = null;
      const wasFresh = fresh; fresh = true;
      if (changed.length) post({ t: 'keys', keys: changed, remote: true, fresh: true });
      if (wasFresh) emit(colls); else emitAll();
      if (kvRemote.length) {
        changeCbs.forEach(f => { try { f({ colls: [], kv: kvRemote }); } catch (e) {} });
        if (kvRemote.some(k => readKeys.has(k))) staleCbs.forEach(f => f(kvRemote));
      }
    } catch (e) { console.warn('pull', e); syncState.error = (e && e.message) || String(e); }
    finally { markPulled(); notifySync(); }
  }
  async function markPulled() {
    fresh = true;
    if (IS_TOP) { try { await metaSet('first-pull', 1); } catch (e) {} post({ t: 'pulled' }); }
    pulledRes();
  }
  let pulledRes; const pulled = new Promise(r => { pulledRes = r; });
  const syncCbs = new Set();
  function notifySync() { syncCbs.forEach(f => { try { f(Object.assign({ pending: OUT.size }, syncState)); } catch (e) {} }); }

  /* ---------- khởi động ---------- */
  const loaded = loadAll().catch(e => console.warn('cache', e));
  const ready = (async () => {
    await loaded;
    if (IS_TOP) { await Promise.race([pull(), new Promise(r => setTimeout(r, 8000))]); }
    else {
      const seen = await metaGet('first-pull').catch(() => 0);
      if (seen || !sb) { fresh = !!seen || !sb; emitAll(); }
      else await Promise.race([pulled, new Promise(r => setTimeout(r, 8000))]);
    }
  })();
  if (IS_TOP) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { pull(); schedulePush(200); } });
    addEventListener('online', () => { pull(); schedulePush(200); });
    setInterval(() => { if (!document.hidden) pull(); }, 30000);
    loaded.then(() => { if (OUT.size) schedulePush(1500); });
  } else {
    loaded.then(() => { if (OUT.size) schedulePush(2500); });
  }

  /* ---------- API kiểu Firestore cho app Lịch ---------- */
  function listen(c, id, cb) {
    const l = { c, id, cb };
    listeners.add(l);
    loaded.then(() => { if (listeners.has(l)) fire(l); });
    return () => listeners.delete(l);
  }
  const cur = (c, id) => { const r = coll(c).get(id); return r && !r.del ? r.data : null; };
  function docRef(c, id) {
    return {
      id, path: c + '/' + id,
      set: (data, opt) => writeDoc(c, id, opt && opt.merge ? Object.assign({}, cur(c, id) || {}, data) : data),
      update: data => writeDoc(c, id, Object.assign({}, cur(c, id) || {}, data)),
      delete: () => writeDoc(c, id, null, true),
      get: async () => { await ready; return snapDoc(c, id); },
      onSnapshot: (cb, err) => listen(c, id, cb)
    };
  }
  const db = {
    collection: c => ({ doc: id => docRef(c, id || genId()), onSnapshot: (cb, err) => listen(c, null, cb), get: async () => { await ready; return snapColl(c); } }),
    doc: path => { const i = path.indexOf('/'); return docRef(path.slice(0, i), path.slice(i + 1)); }
  };

  /* ---------- kho key–value cho This Life / My World ---------- */
  async function fetchBig(key, r) {
    if (!sb) return null;
    const path = r.v.slice(6);
    const { data, error } = await sb.storage.from('files').download(path);
    if (error) throw error;
    const v = await data.text();
    const rec = { v, u: r.u, del: false };
    K.set(key, rec); await T('kv', 'readwrite', s => s.put(rec, key));
    return rec;
  }
  function kvStore(ns, legacy) {
    const p = ns + '/';
    const st = {
      async get(k) {
        await ready; await legacyDone;
        readKeys.add(p + k);
        let r = K.get(p + k);
        if (r && !r.del && typeof r.v === 'string' && r.v.startsWith('@file:')) { try { r = await fetchBig(p + k, r); } catch (e) { console.warn(e); return null; } }
        return r && !r.del && r.v != null ? { key: k, value: r.v } : null;
      },
      async set(k, v) { readKeys.add(p + k); await writeKv(p + k, String(v)); return { key: k, value: v }; },
      async delete(k) { await writeKv(p + k, null, true); return { key: k, deleted: true }; },
      async list(prefix) {
        await ready; await legacyDone;
        const keys = [];
        K.forEach((r, key) => { if (!r.del && key.startsWith(p)) { const kk = key.slice(p.length); if (!prefix || kk.startsWith(prefix)) keys.push(kk); } });
        return { keys };
      }
    };
    const legacyDone = legacy ? ready.then(() => importLegacy(ns, legacy.db, legacy.mainKey, false)).catch(e => console.warn('legacy', e)) : Promise.resolve();
    return st;
  }
  // Dữ liệu từ bản app cũ (cùng địa chỉ github.io) trên chính máy này
  function readLegacyDb(name) {
    return new Promise(res => {
      let created = false;
      const q = indexedDB.open(name);
      q.onupgradeneeded = () => { created = true; };
      q.onerror = () => res(null);
      q.onsuccess = () => {
        const d = q.result;
        if (created || !d.objectStoreNames.contains('kv')) { d.close(); if (created) try { indexedDB.deleteDatabase(name); } catch (e) {} return res(null); }
        const t = d.transaction('kv', 'readonly'), s = t.objectStore('kv'), out = {};
        const c = s.openCursor();
        c.onsuccess = () => { const x = c.result; if (!x) return; out[String(x.key)] = x.value; x.continue(); };
        t.oncomplete = () => { d.close(); res(out); };
        t.onerror = () => { d.close(); res(null); };
      };
    });
  }
  async function importLegacy(ns, dbName, mainKey, force) {
    const flag = 'legacy-' + ns;
    if (!force && await metaGet(flag)) return { skipped: true };
    const old = await readLegacyDb(dbName);
    if (!old || !old[mainKey]) { await metaSet(flag, 'none'); return { none: true }; }
    const has = K.get(ns + '/' + mainKey);
    if (has && !has.del && !force) { await metaSet(flag, 'conflict'); return { conflict: true }; }
    let n = 0;
    for (const [k, v] of Object.entries(old)) { if (LOCAL_ONLY.test(k)) continue; await writeKv(ns + '/' + k, typeof v === 'string' ? v : JSON.stringify(v)); n++; }
    await metaSet(flag, 'done');
    return { imported: n };
  }

  /* ---------- ảnh (check-in của Lịch) ---------- */
  const PURL_KEY = 'life-purl';
  let purl = {}; try { purl = JSON.parse(localStorage.getItem(PURL_KEY) || '{}'); } catch (e) {}
  const localBlobs = {};
  const photoCbs = new Set();
  let signQ = new Set(), signT = null;
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  function photoSrc(id) {
    if (localBlobs[id]) return localBlobs[id];
    const x = purl[id];
    if (x && x.exp > Date.now() + 3600e3) return x.u;
    if (sb) { signQ.add(id); clearTimeout(signT); signT = setTimeout(signBatch, 60); }
    return BLANK;
  }
  async function signBatch() {
    const ids = [...signQ]; signQ = new Set();
    const me = await uid(); if (!me || !ids.length) return;
    const { data, error } = await sb.storage.from('files').createSignedUrls(ids.map(i => me + '/photos/' + i + '.jpg'), 7 * 864e5 / 1000);
    if (error || !data) return;
    data.forEach((r, i) => { if (r.signedUrl) purl[ids[i]] = { u: r.signedUrl, exp: Date.now() + 7 * 864e5 }; });
    try { localStorage.setItem(PURL_KEY, JSON.stringify(purl)); } catch (e) {}
    photoCbs.forEach(f => { try { f(); } catch (e) {} });
  }
  const assets = {
    async upload(blob, idIn) {
      if (!sb) throw Object.assign(new Error('Chưa kết nối Supabase'), { code: 'offline' });
      const me = await uid(); if (!me) throw Object.assign(new Error('Chưa đăng nhập'), { code: 'auth' });
      const id = idIn || genId() + genId();
      const { error } = await sb.storage.from('files').upload(me + '/photos/' + id + '.jpg', blob, { upsert: true, contentType: blob.type || 'image/jpeg' });
      if (error) throw error;
      try { localBlobs[id] = URL.createObjectURL(blob); } catch (e) {}
      return { id };
    }
  };

  /* ---------- Claude ---------- */
  const AI_KEY = 'life-claude-key', AI_MODEL = 'life-claude-model', USAGE = 'life-usage';
  const MODELS = [
    ['claude-sonnet-5-5', 'Sonnet 5.5 — cân bằng (khuyên dùng)'],
    ['claude-haiku-5-5', 'Haiku 5.5 — nhanh, rẻ nhất'],
    ['claude-opus-5-5', 'Opus 5.5 — sâu nhất, đắt hơn']
  ];
  const PRICE = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] }; // USD / 1 triệu token, theo bảng giá Anthropic 12/2026
  const getKey = () => { try { return localStorage.getItem(AI_KEY) || ''; } catch (e) { return ''; } };
  const getModel = () => { try { return localStorage.getItem(AI_MODEL) || 'claude-sonnet-5-5'; } catch (e) { return 'claude-sonnet-5-5'; } };
  function addUsage(model, u) {
    if (!u) return;
    try {
      const all = JSON.parse(localStorage.getItem(USAGE) || '{}'), m = new Date().toISOString().slice(0, 7);
      const x = all[m] || { in: 0, out: 0, calls: 0, usd: 0 };
      const p = PRICE[model] || [2, 10], i = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), o = u.output_tokens || 0;
      x.in += i; x.out += o; x.calls++; x.usd += (i * p[0] + o * p[1]) / 1e6;
      all[m] = x; localStorage.setItem(USAGE, JSON.stringify(all));
    } catch (e) {}
  }
  const THINK_ROOM = 6000;
  async function ai(opt) {
    const key = getKey();
    if (!key) throw Object.assign(new Error('Chưa có Claude API key — vào ⚙️ Cài đặt để thêm.'), { code: 'not_granted' });
    const model = opt.model || getModel();
    // Claude 5.x tự suy nghĩ trước khi viết, và phần đó cũng tính vào max_tokens: chừa thêm chỗ để không hết lượt trước khi ra chữ
    const body = { model, max_tokens: (opt.max_tokens || 1500) + THINK_ROOM, messages: opt.messages };
    if (opt.system) body.system = opt.system;
    if (opt.output_config) body.output_config = opt.output_config;
    if (opt.temperature != null) body.temperature = opt.temperature;
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(body)
      });
    } catch (e) { throw Object.assign(new Error('Không kết nối được tới Claude. Kiểm tra mạng.'), { code: 'network' }); }
    let j = null; try { j = await res.json(); } catch (e) {}
    if (!res.ok) {
      const msg = (j && j.error && j.error.message) || ('HTTP ' + res.status);
      const code = res.status === 401 || res.status === 403 ? 'bad_key' : res.status === 429 || res.status === 529 || res.status === 503 ? 'rate_limited' : 'api_error';
      throw Object.assign(new Error(code === 'bad_key' ? 'Claude API key sai hoặc đã bị thu hồi — vào ⚙️ Cài đặt để nhập lại.' : msg), { code });
    }
    addUsage(model, j && j.usage);
    const text = ((j && j.content) || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
    return { text, usage: j && j.usage, stop: j && j.stop_reason };
  }
  const sample = (prompt, opt) => ai({ messages: [{ role: 'user', content: String(prompt) }], max_tokens: 2000 });

  /* ---------- nhập bằng giọng nói (Web Speech, nếu trình duyệt hỗ trợ) ---------- */
  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    let rec = null, st = [], pa = [], fi = [];
    const emitS = s => st.forEach(f => f({ state: s }));
    return {
      onState: f => st.push(f), onPartial: f => pa.push(f), onFinal: f => fi.push(f),
      start() {
        return new Promise((res, rej) => {
          try {
            rec = new SR(); rec.lang = 'vi-VN'; rec.interimResults = true; rec.continuous = true;
            rec.onstart = () => { emitS('listening'); res(); };
            rec.onresult = e => {
              let interim = '';
              for (let i = e.resultIndex; i < e.results.length; i++) {
                const r = e.results[i];
                if (r.isFinal) fi.forEach(f => f({ text: r[0].transcript.trim() })); else interim += r[0].transcript;
              }
              if (interim) pa.forEach(f => f({ text: interim.trim() }));
            };
            rec.onerror = e => { emitS('idle'); if (e.error === 'not-allowed') rej(Object.assign(new Error('mic'), { code: 'not_granted' })); };
            rec.onend = () => emitS('idle');
            rec.start();
          } catch (e) { rej(e); }
        });
      },
      stop() { try { rec && rec.stop(); } catch (e) {} return Promise.resolve(); }
    };
  }

  /* ---------- tiện ích cho màn Hôm nay ---------- */
  function docs(c) { const out = []; coll(c).forEach((r, id) => { if (!r.del) out.push(Object.assign({ id }, clone(r.data))); }); return out; }
  async function kvJson(ns, k) { const r = await kvStore(ns).get(k); if (!r) return null; try { return JSON.parse(r.value); } catch (e) { return null; } }

  /* ---------- xuất ra ---------- */
  window.Life = {
    sb, configured, isTop: IS_TOP, ready, loaded, db, assets, sample, ai, kvStore, importLegacy,
    docs, kvJson, photoSrc, pull, push: () => schedulePush(50), uid,
    onChange: f => (changeCbs.add(f), () => changeCbs.delete(f)),
    onSync: f => (syncCbs.add(f), () => syncCbs.delete(f)),
    onStale: f => (staleCbs.add(f), () => staleCbs.delete(f)),
    onPhotos: f => (photoCbs.add(f), () => photoCbs.delete(f)),
    syncState: () => Object.assign({ pending: OUT.size }, syncState),
    getKey, getModel, MODELS, PRICE,
    setKey: k => { try { k ? localStorage.setItem(AI_KEY, k.trim()) : localStorage.removeItem(AI_KEY); } catch (e) {} },
    setModel: m => { try { localStorage.setItem(AI_MODEL, m); } catch (e) {} },
    usage: () => { try { return JSON.parse(localStorage.getItem(USAGE) || '{}'); } catch (e) { return {}; } },
    writeKvRaw: writeKv, writeDocRaw: writeDoc, genId,
    BLANK
  };
  if (!window.claude) window.claude = {
    use: async n => (n === 'dictation' ? makeDictation() : ({ db, assets, sample, mcp: null })[n]) || null
  };
})();
