/* Trình tải sẵn tài nguyên (owner 01/01/2027: "lần đầu tiên vào game thì tải tài nguyên luôn").
   - asset-pack.json (ghi lúc build) cho biết mỗi tướng cần tệp nào, nặng bao nhiêu, mã băm gì.
   - Tệp tải xong được cất vào Cache Storage; src/sw.js trả lại từ đó nên lần sau không tải nữa.
   - Chỉ cất tệp nén, không giải mã: bộ nhớ hình trong trận vẫn do cache atlas của trận quản.
   - Bản deploy mới đổi tệp nào (khác mã băm) thì chỉ tệp đó bị bỏ và tải lại.
   - Mọi lỗi (hết chỗ, mạng yếu, trình duyệt cấm) chỉ làm mất phần tải sẵn, game chạy như cũ. */
(() => {
  'use strict';
  if (window.top !== window && /battle\.html/.test(location.pathname)) return;
  const CACHE = 'hv-assets-v1', INDEX_KEY = new URL('__hv-pack-index', document.baseURI).pathname;
  const STALL_MS = 15000, MAX_FAILS = 4, GATE_BYTES = 110 * 1048576;
  const keyOf = file => new URL('assets/' + file[0], document.baseURI).pathname;
  const nav = window.navigator || {};
  const lowMemory = /iPad|iPhone|iPod/i.test(String(nav.userAgent || '')) || (nav.platform === 'MacIntel' && Number(nav.maxTouchPoints || 0) > 1);
  const heroKey = id => { const raw = String(id || '').replace(/^hero_splus_/, '').replace(/-/g, '_'); return pack?.heroes[raw] ? raw : null; };

  let pack = null, store = null, jams = 0, dirty = 0, saveTimer = 0, paused = false, rush = 0, stopped = false, diskFull = false;
  const have = new Set(), known = Object.create(null), flights = new Map();
  // Lệnh với kho có thể treo vĩnh viễn khi trình duyệt kẹt kho: quá hạn thì coi như máy không có kho.
  const within = (ms, work) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('kho không trả lời')), ms);
    Promise.resolve(work).then(resolve, reject).finally(() => clearTimeout(timer));
  });
  const stats = { bytes: 0, files: 0, failed: 0 };

  async function open() {
    const response = await fetch('asset-pack.json', { cache: 'no-cache', priority: 'high' });
    if (!response.ok) throw new Error('asset pack ' + response.status);
    const next = await response.json();
    if (!Array.isArray(next.files) || !next.heroes) throw new Error('asset pack shape');
    try {
      if (window.caches && nav.serviceWorker) {
        // Không chờ worker: lượt tải đầu tiên chạy được cả khi nó chưa kịp nhận trang.
        nav.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
        store = await within(3000, caches.open(CACHE));
        await within(5000, takeStock(next));
      }
    } catch (_) { store = null; have.clear(); }
    pack = next;
    return pack;
  }
  // Đối chiếu kho cũ với bản build hiện tại: chỉ giữ tệp có ghi sổ và đúng mã băm.
  async function takeStock(next) {
    let ledger = {};
    try { ledger = await (await store.match(INDEX_KEY))?.json() || {}; } catch (_) {}
    const want = new Map(next.files.map((file, i) => [keyOf(file), i]));
    const keys = (await store.keys()).map(request => new URL(request.url).pathname);
    const drop = [];
    for (const key of keys) {
      if (key === INDEX_KEY) continue;
      const i = want.get(key);
      if (i !== undefined && ledger[key] === next.files[i][2]) { have.add(i); known[key] = ledger[key]; }
      else drop.push(key);
    }
    await Promise.all(drop.map(key => store.delete(key)));
    if (drop.length) await saveIndex();
  }
  async function saveIndex() {
    clearTimeout(saveTimer); saveTimer = 0; dirty = 0;
    try { if (store) await within(5000, store.put(INDEX_KEY, new Response(JSON.stringify(known), { headers: { 'Content-Type': 'application/json' } }))); } catch (_) {}
  }
  function noteSaved() {
    if (++dirty >= 12) { saveIndex(); return; }
    saveTimer ||= setTimeout(saveIndex, 1500);
  }
  window.addEventListener('pagehide', () => { if (dirty) saveIndex(); });

  async function pull(i, low, onBytes) {
    const file = pack.files[i], url = 'assets/' + file[0], control = new AbortController();
    let timer, got = 0;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => control.abort(), STALL_MS); };
    alive();
    try {
      // Tên có mã băm thì cache trình duyệt luôn đúng; tên thường phải hỏi lại máy chủ (304 nếu chưa đổi).
      const hashed = /[-.][0-9a-f]{8,16}\.[a-z0-9]+$/.test(file[0]);
      const response = await fetch(url, { signal: control.signal, cache: hashed ? 'default' : 'no-cache', priority: low ? 'low' : 'auto', headers: { 'X-HV-Pack': '1' } });
      if (!response.ok) throw new Error(url + ' ' + response.status);
      const type = response.headers.get('content-type') || 'application/octet-stream', parts = [];
      if (response.body?.getReader) {
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          alive(); parts.push(value); got += value.byteLength; onBytes?.(value.byteLength);
        }
      } else {
        const data = await response.arrayBuffer();
        parts.push(data); got = data.byteLength; onBytes?.(got);
      }
      if (got !== file[1]) throw new Error(url + ' size ' + got);
      clearTimeout(timer);
      if (store && !diskFull) {
        try {
          const key = keyOf(file);
          await within(8000, store.put(key, new Response(new Blob(parts, { type }), { headers: { 'Content-Type': type, 'Content-Length': String(got) } })));
          known[key] = file[2]; noteSaved();
        } catch (error) { if (error?.name === 'QuotaExceededError') diskFull = true; else if (++jams > 3) store = null; }
      }
      have.add(i); stats.files++; stats.bytes += got;
      return true;
    } catch (error) {
      onBytes?.(-got);
      throw error;
    } finally { clearTimeout(timer); }
  }
  function load(i, low, onBytes) {
    if (have.has(i)) return Promise.resolve(true);
    let flight = flights.get(i);
    if (!flight) {
      const listeners = new Set();
      let total = 0;
      const tell = n => { total += n; for (const fn of listeners) fn(n); };
      const attempt = () => pull(i, low, tell);
      flight = { listeners, get total() { return total; } };
      flight.promise = attempt().catch(attempt).catch(() => { stats.failed++; return false; }).finally(() => flights.delete(i));
      flights.set(i, flight);
    }
    if (onBytes) { if (flight.total) onBytes(flight.total); flight.listeners.add(onBytes); }
    return flight.promise;
  }
  const pending = list => [...new Set(list)].filter(i => i !== undefined && !have.has(i));
  const sizeOf = list => list.reduce((sum, i) => sum + pack.files[i][1], 0);
  async function fetchAll(list, { width = 6, low = false, onProgress, signal, hold } = {}) {
    const queue = pending(list), total = sizeOf(queue);
    let bytes = 0, fails = 0;
    const count = n => { bytes += n; onProgress?.(Math.max(0, Math.min(bytes, total)), total); };
    onProgress?.(0, total);
    await Promise.all(Array.from({ length: Math.min(width, queue.length) }, async () => {
      while (queue.length && !signal?.aborted && fails < MAX_FAILS) {
        if (hold?.()) { await new Promise(resolve => setTimeout(resolve, 700)); continue; }
        if (await load(queue.shift(), low, count)) fails = 0; else fails++;
      }
    }));
    return !queue.length && !fails;
  }

  const variant = list => (list || []).map(item => Array.isArray(item) ? item[lowMemory ? 1 : 0] : item);
  function heroFiles(ids, kinds) {
    const keys = [...new Set((ids || []).map(heroKey).filter(Boolean))];
    return [...kinds].flatMap(kind => keys.flatMap(id => variant(pack.heroes[id][kind])));
  }

  const ready = open().catch(() => null);
  // Lần đầu: giao diện, hình mọi tướng, trọn bộ đòn đánh của đội đang ra trận và địch của ải kế tiếp.
  async function firstRun({ squad = [], foes = [], onProgress, signal } = {}) {
    if (!await ready) return false;
    try { if (/Safari|Chrom/i.test(nav.userAgent || '')) nav.storage?.persist?.().catch?.(() => {}); } catch (_) {}
    const order = [...pack.ui, ...pack.battle, ...heroFiles([...squad, ...foes], 'bs'), ...heroFiles(squad, 'u')];
    let room = GATE_BYTES;
    const list = pending(order).filter(i => (room -= pack.files[i][1]) >= 0);
    return fetchAll(list, { onProgress, signal });
  }
  // Trước khi mở trận: đủ thân hình và đòn thường của mọi tướng trên sân. Có sẵn hết thì trả null, vào thẳng.
  function battle(ids, { onProgress, maxMs = 25000 } = {}) {
    if (!pack) return null;
    const must = pending([...pack.battle, ...heroFiles(ids, 'bs')]), rest = pending(heroFiles(ids, 'u'));
    if (!must.length) { if (rest.length) fetchAll(rest, { width: 2 }); return null; }
    const control = new AbortController();
    return new Promise(resolve => {
      const timer = setTimeout(resolve, maxMs);
      fetchAll(must, { onProgress, signal: control.signal }).then(() => { clearTimeout(timer); resolve(); fetchAll(rest, { width: 3 }); });
    });
  }
  // Tải nốt phần còn lại trong lúc chơi; nhường đường khi đang đánh, khi ẩn trang và khi máy bật tiết kiệm dữ liệu.
  let trail = null;
  function background({ soon = [], ids = [] } = {}) {
    if (trail || !pack) return trail;
    const saving = () => nav.connection?.saveData || nav.connection?.type === 'cellular';
    const hold = () => paused || rush > 0 || document.hidden || !!window.HV_PACK.busy?.();
    return trail = (async () => {
      await fetchAll(heroFiles(soon, 'bfsu'), { width: 2, low: true, hold });
      if (saving()) return;
      // Hình chi tiết của mọi tướng trước (bấm tướng nào cũng có), rồi mới tới bộ trận của từng tướng.
      const passes = [pack.later, ...ids.map(id => heroFiles([id], 'd')), pack.scenes, ...ids.map(id => heroFiles([id], 'bsu'))];
      for (const list of passes) {
        if (stopped || diskFull) return;
        await fetchAll(list, { width: 2, low: true, hold });
      }
    })();
  }
  // Vừa bấm xem một tướng: lấy hình chi tiết của tướng đó trước, không đợi tới lượt.
  // Hình dựng sẵn ở màn khác (quiet) thì xếp hàng, nhường tướng người chơi đang bấm xem.
  let quietLine = Promise.resolve();
  function want(id, quiet = false) {
    const all = pack ? heroFiles([id], 'd') : [], list = pending(all);
    if (!list.length) return null;
    if (quiet) {
      if (have.has(all[0])) return null;
      return quietLine = quietLine.then(async () => {
        while (rush > 0) await new Promise(resolve => setTimeout(resolve, 250));
        return load(all[0], true);
      });
    }
    rush++;
    const done = () => { rush--; };
    // Idle chi tiết nằm đầu nhóm: có nó là diễn hoạt chạy, không chờ biểu tượng và tiếng nói.
    const idle = have.has(all[0]) ? null : load(all[0]);
    fetchAll(list, { width: 3 }).then(done, done);
    return idle;
  }

  window.HV_PACK = { ready, firstRun, battle, background, want,
    hold(on) { paused = !!on; }, stop() { stopped = true; },
    page: () => !!store && have.has(pack?.page),
    has: path => { const i = pack?.files.findIndex(file => 'assets/' + file[0] === path); return i >= 0 && have.has(i); },
    inspect: () => pack && ({ files: pack.files.length, have: have.size, MB: +(sizeOf([...have]) / 1048576).toFixed(1),
      allMB: +(sizeOf(pack.files.map((_, i) => i)) / 1048576).toFixed(1), stored: !!store, diskFull, paused, ...stats }) };
})();
