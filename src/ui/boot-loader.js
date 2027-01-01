/* Owner 08/11: man tai co thanh tien do ngay sau dang nhap.
   Owner 18/12: chỉ UI và idle của đội hiện tại chặn vào Sảnh;
   atlas chiến đấu của đội được tải nền trước tướng dự bị. Trận giữ cổng sẵn sàng riêng theo đội thực sự ra sân.
   Owner 01/01/2027 "lần đầu tiên vào game thì tải tài nguyên luôn": lần đầu (hoặc khi bản mới đổi hình) màn tải
   lấy luôn gói của src/ui/asset-pack.js; lần sau gói đã nằm trên máy nên qua thẳng. Không có gói thì như 18/12. */
(() => {
  const UI = [
    'assets/ui/an-ba-dao/logo-v1.webp',
    'assets/ui/team/team-concept-tray.webp', 'assets/ui/team/slot-frame.webp',
    'assets/ui/expedition/back-medal.webp'
  ];
  // Hành Tẩu loads these from its own styles if opened before the warmup.
  const DEFERRED_UI = [
    'assets/ui/expedition/monglo-full.webp', 'assets/ui/expedition/floor-plaque.webp'
  ];
  function scheduleDeferredUI() {
    if (window.navigator?.connection?.saveData) return;
    const warm = () => {
      if (document.hidden || window.navigator?.connection?.saveData ||
          (typeof ST === 'object' && ST?.screen && ST.screen !== 'hub')) return;
      for (const src of DEFERRED_UI) {
        const url = new URL(src, document.baseURI).href;
        const entries = window.performance?.getEntriesByName?.(url, 'resource') || [];
        if (entries.some(entry => entry.decodedBodySize > 0 || entry.responseStatus === 200)) continue;
        const im = new Image();
        im.fetchPriority = 'low';
        im.src = src;
      }
    };
    setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm, { timeout: 3000 });
      else warm();
    }, 1200);
  }
  const SHELL_ART = ['assets/ui/loading/boot-bg.webp', 'assets/ui/loading/bar-frame.webp'];
  let shown;
  // Start painting assets while the login gate is up, ahead of any hero warmup.
  const shellArt = Promise.all(SHELL_ART.map(src => new Promise(resolve => {
    const im = new Image();
    im.fetchPriority = 'high';
    const done = () => { im.onload = im.onerror = null; resolve(im); };
    im.onload = im.onerror = done;
    im.src = src;
  })));
  function waitAtMost(promise, ms) {
    return new Promise(resolve => {
      const timer = setTimeout(resolve, ms);
      promise.then(() => { clearTimeout(timer); resolve(); });
    });
  }
  function afterPaint() {
    if (typeof window.requestAnimationFrame !== 'function') return Promise.resolve();
    return waitAtMost(new Promise(resolve => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
    }), 180);
  }
  const css = `
@media (prefers-reduced-motion:reduce){#hvBoot,#hvBoot .hvb-fill{transition:none!important}}
#hvBoot .hvb-bar .hvb-pct{font-size:13px;font-variant-numeric:tabular-nums}
#hvBoot{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;
  background-color:#1b130c;
  background-image:url('assets/ui/loading/boot-bg.webp'),var(--hvb-preview,none);
  background-position:center;background-size:cover;background-repeat:no-repeat;transition:opacity .45s ease;font-family:inherit}
#hvBoot.is-done{opacity:0;pointer-events:none}
#hvBoot .hvb-logo{position:absolute;left:50%;top:calc(7vh + env(safe-area-inset-top));transform:translateX(-50%);width:min(78vw,320px);height:auto;filter:drop-shadow(0 3px 8px rgba(0,0,0,.6)) drop-shadow(0 0 16px rgba(255,170,60,.35));pointer-events:none}
#hvBoot .hvb-box{width:min(92vw,420px);margin-bottom:calc(64px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:8px}
#hvBoot .hvb-label{color:#fff3d6;font-size:15px;font-weight:700;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.8);letter-spacing:.2px;padding:3px 12px;border-radius:10px;background:rgba(26,12,4,.5)}
#hvBoot .hvb-bar{position:relative;width:100%;aspect-ratio:2158/336;border-radius:24px;background:#3b2615 url('assets/ui/loading/bar-frame.webp') center/100% 100% no-repeat;box-shadow:inset 0 0 0 1px #aa853e,0 2px 10px #170f09}
#hvBoot .hvb-trough{position:absolute;left:15.6%;right:4.6%;top:27%;bottom:25%;border-radius:999px;overflow:hidden}
#hvBoot .hvb-fill{height:100%;width:0;background:linear-gradient(180deg,#ffe9a6 0%,#f2b73c 45%,#c97a16 100%);box-shadow:0 0 10px rgba(255,200,90,.8);transition:width .18s linear}
#hvBoot .hvb-pct{position:absolute;left:0;width:15.6%;top:0;bottom:0;display:grid;place-items:center;color:#fff3d6;font-size:12px;font-weight:800;text-shadow:0 1px 2px #000}
#hvBoot .hvb-skip{appearance:none;border:0;min-height:44px;padding:8px 22px;border-radius:12px;background:rgba(26,12,4,.72);box-shadow:0 0 0 1px rgba(240,196,92,.6);color:#ffe9a6;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
#hvBoot .hvb-skip[hidden]{display:none}
#hvBoot .hvb-tip{color:#fff3d6;font-size:14px;font-weight:700;line-height:1.35;text-shadow:0 1px 2px #000;text-align:center;max-width:92%;padding:6px 14px;border-radius:12px;background:rgba(26,12,4,.66);box-shadow:0 0 0 1px rgba(240,196,92,.35)}`;
  function urlsFor(id, phase = 'battle') {
    const slug = id.replace(/_/g, '-'), base = 'assets/characters/' + slug + '/';
    const index = window.HV_BOOT_ATLAS_INDEX;
    if (index) {
      const bank = phase === 'hub' ? index.idleBySlug : index.bySlug;
      const files = bank && Object.hasOwn(bank, slug) ? bank[slug] : [];
      const urls = files.map(file => base + file);
      const bootAll = new URLSearchParams(window.location?.search || '').get('bootAll') === '1';
      return Promise.resolve(bootAll || phase === 'hub' ? urls : battleSet(urls, index.ready));
    }
    // Build ghi danh sách tướng có runtime-meta.json; tướng cũ không có file thì bỏ qua thay vì gọi 404.
    const known = window.HV_RUNTIME_META_SLUGS;
    if (Array.isArray(known) && !known.includes(slug)) return Promise.resolve([]);
    return fetch(base + 'runtime-meta.json', { cache: 'force-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(m => {
        const out = [];
        if (!m || !m.clips) return out;
        const clips = phase === 'hub' ? [m.clips.idle] : Object.values(m.clips);
        clips.forEach(c => {
          if (!c) return;
          if (c.file) out.push(base + c.file);
          (c.pages || []).forEach(p => p && p.file && out.push(base + p.file));
        });
        return out;
      }).catch(() => []);
  }
  const profileKey = () => typeof NET === 'object' ? NET?.user || null : null;
  // Tướng của các ải sắp đánh, tính như màn Chinh chiến (hình địch là tướng thật của game).
  function upcomingFoes(stages) {
    try {
      const chapter = Math.max(...(P.unlockedChapters?.length ? P.unlockedChapters : [0]));
      const sequence = chapterBattleSequence(chapter), from = Math.max(0, Math.min(sequence.length - 1, Math.floor(Number(P.campaignStages?.[chapter]) || 0)));
      return [...new Set(sequence.slice(from, from + stages).flatMap(battleId => {
        const encounter = DATA.encounters[battleId];
        return Array.isArray(encounter) ? encounter.map(enemy => gameRosterEnemy(enemy)).map(enemy => enemy?.sourceHeroId || enemy?.heroId || enemy?.id) : [];
      }).filter(Boolean))];
    } catch (_) { return []; }
  }
  function packFirstRun(squad, el, show) {
    const pack = window.HV_PACK;
    if (!pack?.firstRun) return Promise.resolve();
    const control = new AbortController(), skip = el.querySelector('.hvb-skip');
    return new Promise(resolve => {
      const leave = () => { control.abort(); resolve(); };
      // Mạng yếu: không giữ người chơi ở màn tải. Phần còn lại tải nốt trong lúc chơi.
      const offer = setTimeout(() => { if (skip) { skip.hidden = false; skip.onclick = leave; } }, 20000);
      pack.firstRun({ squad, foes: upcomingFoes(1), signal: control.signal, onProgress: show })
        .catch(() => {}).then(() => { clearTimeout(offer); if (skip) skip.hidden = true; resolve(); });
    });
  }
  function scheduleBattleWarmup(profile, ids, critical) {
    const saveData = () => window.navigator?.connection?.saveData;
    if (window.HV_PACK?.inspect?.()) { window.HV_PACK.background({ soon: upcomingFoes(4), ids }); return; }
    if (!ids.length || saveData()) return;
    let offset = 0;
    const visited = new Set(critical);
    const allowed = () => !document.hidden && (!ST?.screen || ST.screen === 'hub') &&
      !document.querySelector?.('#hvBattleOverlay.is-open') && !saveData();
    const again = fn => setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 2000 });
      else fn();
    }, 1400);
    let batch = [], currentId;
    async function warm() {
      if (profileKey() !== profile || saveData()) return;
      if (!allowed()) { again(warm); return; }
      if (!batch.length) {
        if (offset >= ids.length) return;
        currentId = ids[offset++];
        if (P.heroes[currentId]?.owned) batch = (await urlsFor(currentId)).filter(src => !visited.has(src));
        if (profileKey() !== profile || saveData()) return;
        if (!allowed()) { again(warm); return; }
      }
      if (!P.heroes[currentId]?.owned) batch = [];
      const urls = batch.splice(0, 2);
      await Promise.all(urls.map(src => {
        visited.add(src);
        return loadImg(src, false);
      }));
      if (batch.length || offset < ids.length) again(warm);
    }
    again(warm);
  }
  function loadImg(src, blocking = true) {
    return new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      if (!blocking) im.fetchPriority = 'low';
      let fin = false;
      const done = () => {
        if (fin) return;
        fin = true;
        clearTimeout(deadline);
        im.onload = im.onerror = null;
        res();
      };
      const deadline = setTimeout(done, 20000);
      im.onload = () => {
        if (!blocking || !im.decode) { done(); return; }
        im.decode().catch(() => {}).then(done);
      };
      im.onerror = done; im.src = src;
    });
  }
  function battleSet(urls, ready) {
    const n = window.navigator || {};
    const ios = /iPad|iPhone|iPod/i.test(String(n.userAgent || '')) ||
      (n.platform === 'MacIntel' && Number(n.maxTouchPoints || 0) > 1);
    return urls.flatMap(src => {
      const v = Object.hasOwn(ready, src) ? ready[src] : null;
      const pick = v && (ios ? (v.mobile || v.desktop) : v.desktop);
      return pick ? (/\/idle-atlas\.webp$/.test(src) ? [pick, src] : [pick]) : [src];
    });
  }
  function squadIds(owned, owner = P) {
    const ownedSet = new Set(owned);
    const squad = [...new Set((Array.isArray(owner.squad) ? owner.squad : [])
      .map(pick => typeof pick === 'string' ? pick : pick?.id))]
      .filter(id => ownedSet.has(id)).slice(0, 6);
    return squad.length ? squad : owned.slice(0, 1);
  }
  function run() {
    if (shown) return shown;
    const st = document.createElement('style'); st.id = 'hvBootCss'; st.textContent = css; document.head.append(st);
    const el = document.createElement('div'); el.id = 'hvBoot';
    el.innerHTML = '<img class="hvb-logo" src="assets/ui/an-ba-dao/logo-v1.webp" alt="An Bá Đạo"><div class="hvb-box"><div class="hvb-label">Đang tải…</div><div class="hvb-bar" role="progressbar" aria-label="Tiến độ tải game" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="hvb-trough"><div class="hvb-fill"></div></div><div class="hvb-pct">0%</div></div><div class="hvb-tip">Mẹo: Xếp tướng đỡ đòn ở hàng trước để che chắn cho cả đội.</div><button type="button" class="hvb-skip" hidden>Vào game ngay</button></div>';
    document.body.append(el);
    shown = afterPaint();
    const TIPS = ['Mẹo: Xếp tướng đỡ đòn ở hàng trước để che chắn cho cả đội.','Mẹo: Bấm Đội gợi ý nhiều lần để xem các kiểu đội khác nhau.','Mẹo: Mỗi tầng Hành Tẩu cho chọn một Phúc Duyên, chọn hợp với đội đang có.','Mẹo: Đấu Hạng mỗi tuần có thưởng theo bậc hạng.']; let tipI = 0; const tipEl = el.querySelector('.hvb-tip'); const tipT = setInterval(() => { if (!tipEl || !el.isConnected) { clearInterval(tipT); return; } tipI = (tipI + 1) % TIPS.length; tipEl.textContent = TIPS[tipI]; }, 3000);
    const bar = el.querySelector('.hvb-bar');
    const fill = el.querySelector('.hvb-fill'), pct = el.querySelector('.hvb-pct'), label = el.querySelector('.hvb-label');
    const owner = P, profile = profileKey();
    const owned = Object.keys(owner.heroes).filter(id => owner.heroes[id].owned && DATA.heroes?.[id]);
    const bootAll = new URLSearchParams(window.location?.search || '').get('bootAll') === '1';
    const squad = bootAll ? owned : squadIds(owned, owner);
    const squadSet = new Set(squad);
    const warmup = bootAll ? [] : [...squad, ...owned.filter(id => !squadSet.has(id))];
    let closed = false, critical = [];
    const close = () => {
      if (closed) return;
      closed = true;
      el.classList.add('is-done');
      setTimeout(() => { el.remove(); scheduleDeferredUI(); scheduleBattleWarmup(profile, warmup, critical); }, 600);
      window.HV_BOOT_DONE = true;
    };
    // Let the shell paint first. A stalled decorative image must not hold up entry.
    Promise.all([shown, waitAtMost(shellArt, 800)]).then(() => Promise.all(squad.map(id => urlsFor(id, bootAll ? 'battle' : 'hub')))).then(lists => {
      const all = critical = [...new Set(UI.concat(...lists))];
      let n = 0, k = 0;
      const total = all.length || 1;
      label.textContent = 'Đang tải tài nguyên…';
      const paint = v => { fill.style.width = v + '%'; pct.textContent = v + '%'; bar.setAttribute?.('aria-valuenow', String(v)); };
      const tick = () => paint(Math.floor(n / total * 100));
      const mb = bytes => Math.max(1, Math.round(bytes / 1048576));
      const packShow = (bytes, size) => {
        if (!size) return;
        paint(Math.min(99, Math.floor(bytes / size * 100)));
        label.textContent = 'Đang tải tài nguyên ' + Math.min(mb(bytes), mb(size)) + '/' + mb(size) + ' MB';
      };
      const worker = () => { const src = all[k++]; if (!src) return Promise.resolve(); return loadImg(src).then(() => { n++; tick(); return worker(); }); };
      return packFirstRun(squad, el, packShow).then(() => Promise.all(Array.from({ length: 6 }, worker))).then(() => { paint(100); label.textContent = 'Sẵn sàng!'; });
    }).finally(() => { clearInterval(tipT); setTimeout(close, 350); });
    return shown;
  }
  // bat dau ngay khi dang nhap xong (co du lieu tuong) va man dang nhap da dong
  const watch = setInterval(() => {
    try {
      if (typeof P !== 'object' || !P || !P.heroes || typeof DATA !== 'object') return;
      const login = document.getElementById('hvLoginContinue');
      if (login && login.offsetParent !== null) return;
      clearInterval(watch); run();
    } catch (_) {}
  }, 150);
  window.HV_BOOT = { run };
})();
