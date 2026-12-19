(() => {
  if (typeof document === 'undefined' || !document.body) return;

  const hoist = () => {
    const all = Array.from(document.querySelectorAll('#hvFestivalRoot'));
    if (!all.length) return null;
    const mounted = all.find(el => el.parentElement === document.body);
    // A committed wish or theme change replaces the body; keep the fresh lantern controls.
    const rendered = mounted?.dataset.fcity === 'lamp' && document.querySelector('#festivalBody > #hvFestivalRoot');
    const root = rendered || mounted || all[0];
    all.forEach(el => { if (el !== root) el.remove(); });
    if (root.parentElement !== document.body) document.body.append(root);
    root.setAttribute('aria-label', 'Lễ Hội');
    return root;
  };

  const TILES = [
    { id: 'lamp', name: 'Hoa Đăng', fact: 'lantern', intro: 'Chọn điều ước, thả đèn xuống sông' },
    { id: 'wheel', name: 'Bách Bảo Rương', fact: 'wheel', intro: 'Dùng Sò quay vòng, nhận phần thưởng' },
    { id: 'chest', name: 'Rương Báu', fact: 'chest', intro: 'Mở rương đã nhận từ vòng quay' }
  ];
  function paintCitySummary(root, city) {
    const player = typeof P === 'object' && P ? P : {};
    const lantern = player.hoadang || {};
    const chest = player.bachBao || {};
    const count = n => (Number(n) || 0).toLocaleString('vi-VN');
    const stocks = {
      lamp: 'Đèn ' + count(lantern.count) + '/' + (root.dataset.festLampMax || '—'),
      wheel: count(player.so) + ' Sò',
      chest: count((Number(chest.chests) || 0) + (Number(chest.supreme) || 0)) + ' rương',
      themes: (Array.isArray(lantern.themesUsed) ? lantern.themesUsed.length : 0) + '/3',
      marks: count(lantern.marks)
    };
    city.querySelectorAll('[data-fcity-stock]').forEach(node => {
      node.textContent = stocks[node.dataset.fcityStock];
    });
  }

  let prevFcity = '';
  let prevTileOpen = false;

  const ensureCity = root => {
    if (!root) return;
    root.classList.add('hv-city');
    let city = root.querySelector('#hvFestCity');
    if (!city) {
      city = document.createElement('div');
      city.id = 'hvFestCity';
      city.setAttribute('aria-label', 'Các hoạt động Lễ Hội');
      city.innerHTML = TILES.map(t =>
        '<button type="button" class="hv-ftile" data-fcity="' + t.id + '" data-fact="' + t.fact + '">' +
        '<i class="hv-city-picture" aria-hidden="true"></i><span class="hv-city-label"><b>' + t.name +
        '</b><small>' + t.intro + '</small><span class="hv-city-stock" data-fcity-stock="' + t.id +
        '"></span></span><i class="hv-city-chevron" aria-hidden="true">›</i></button>'
      ).join('') + '<div class="hv-city-progress" aria-label="Tiến độ hôm nay">' +
        '<span>Tam Nguyện <b data-fcity-stock="themes"></b></span>' +
        '<span>Lễ Ấn <b data-fcity-stock="marks"></b></span></div>';
      root.append(city);
      const hero = root.querySelector('.hv-fest-hero');
      if (hero) {
        const heading = document.createElement('div');
        heading.className = 'hv-city-heading';
        heading.innerHTML = '<span>Lục Châu</span><h1>Lễ Hội</h1>';
        hero.append(heading);
      }
      city.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-fcity]');
        if (!btn) return;
        root.dataset.fcity = btn.getAttribute('data-fcity');
        root.classList.add('is-tile-open');
        prevFcity = root.dataset.fcity;
        prevTileOpen = true;
        paintVault(root);
        paintLamp(root);
        setBackLabel(root);
        root.scrollTop = 0;
      });
      root.addEventListener('click', ev => {
        if (!ev.target.closest('[data-fest-back]')) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (root.classList.contains('is-tile-open')) {
          root.classList.remove('is-tile-open');
          root.dataset.fcity = '';
          prevFcity = '';
          prevTileOpen = false;
          setBackLabel(root);
          paintCitySummary(root, city);
          root.scrollTop = 0;
          return;
        }
        if (typeof navTo === 'function') navTo('hub');
      }, true);
    }
    paintCitySummary(root, city);
    paintVault(root);
    paintLamp(root);
  };

  function paintLamp(root) {
    if (!root || root.dataset.fcity !== 'lamp') return;
    const hero = root.querySelector('.hv-fest-hero');
    if (!hero || hero.querySelector('.hv-lamp-heading')) return;
    const title = document.createElement('h1');
    title.className = 'hv-lamp-heading hv-fest-plate-title';
    title.textContent = 'Hoa Đăng';
    hero.append(title);
  }

  function lootArt(result, kind) {
    const g = result && result.grant;
    if (g) {
      if (g.type === 'gems') return 'assets/ui/festival/bbr/gems.png';
      if (g.type === 'gold') return 'assets/items/materials/gold.png';
      if (g.type === 'shards') {
        return g.rarity === 'ssr' ? 'assets/ui/festival/bbr/sh_ssr.png' : 'assets/ui/festival/bbr/sh_ss.png';
      }
      if (g.type === 'equip') return 'assets/ui/festival/bbr/supreme.png';
    }
    const msg = String((result && result.msg) || '');
    if (/Ngọc|💎/.test(msg)) return 'assets/ui/festival/bbr/gems.png';
    if (/mảnh/i.test(msg) && /S\+|SSR/.test(msg)) return 'assets/ui/festival/bbr/sh_ssr.png';
    if (/mảnh/i.test(msg)) return 'assets/ui/festival/bbr/sh_ss.png';
    if (/\+\d+|trang bị|⚔️|🗡️/.test(msg)) return 'assets/ui/festival/bbr/supreme.png';
    return kind === 'supreme' ? 'assets/ui/festival/bbr/supreme.png' : 'assets/ui/festival/bbr/chest.png';
  }

  // Reuse only two already-authored frames per chest. The reveal never needs
  // to download an atlas or keep a canvas running after the dialog closes.
  const CHEST_ART = 'assets/ui/festival/fx/png/';
  const REVEAL_MS = 700;
  let revealTimer;
  function ensureFx() {
    let fx = document.getElementById('hvChestFx');
    if (fx) return fx;
    fx = document.createElement('dialog');
    fx.id = 'hvChestFx';
    fx.setAttribute('aria-labelledby', 'hvChestFxTitle');
    fx.innerHTML = `
      <div class="hv-chest-fx-card">
        <h2 id="hvChestFxTitle"></h2>
        <div class="hv-chest-fx-stage" aria-hidden="true">
          <i class="hv-chest-fx-halo"></i>
          <img class="hv-chest-closed" alt="">
          <img class="hv-chest-opened" alt="">
        </div>
        <p class="hv-chest-fx-wait" role="status">Đang mở rương…</p>
        <div class="hv-chest-fx-loot" aria-live="polite" hidden>
          <span class="hv-chest-fx-frame"><img alt=""></span>
          <b></b>
        </div>
        <button type="button" data-chest-fx-done>Xem quà</button>
      </div>`;
    document.body.append(fx);
    fx.addEventListener('close', () => {
      clearTimeout(revealTimer);
      fx.classList.remove('is-opening', 'is-revealed');
      const root = document.getElementById('hvFestivalRoot');
      const opener = root?.querySelector('[data-vault-open="' + fx.dataset.kind + '"]:not(:disabled)');
      (opener || root?.querySelector('[data-fest-back]'))?.focus({ preventScroll: true });
    });
    fx.addEventListener('click', ev => {
      if (!ev.target.closest('[data-chest-fx-done]')) return;
      if (fx.classList.contains('is-opening')) revealChest(fx);
      else fx.close();
    });
    fx.addEventListener('cancel', ev => {
      if (!fx.classList.contains('is-opening')) return;
      ev.preventDefault();
      revealChest(fx);
    });
    return fx;
  }

  function revealChest(fx) {
    clearTimeout(revealTimer);
    if (!fx.open) return;
    fx.classList.remove('is-opening');
    fx.classList.add('is-revealed');
    fx.querySelector('.hv-chest-fx-wait').hidden = true;
    fx.querySelector('.hv-chest-fx-loot').hidden = false;
    fx.querySelector('[data-chest-fx-done]').textContent = 'Nhận';
  }

  function playChestFx(kind, result) {
    const fx = ensureFx();
    if (fx.open) return;
    const supreme = kind === 'supreme';
    const name = supreme ? 'Rương Chí Bảo' : 'Rương Báu';
    const frame = supreme ? 'supreme' : 'chest';
    fx.dataset.kind = kind;
    fx.querySelector('#hvChestFxTitle').textContent = name;
    fx.querySelector('.hv-chest-closed').src = CHEST_ART + frame + '-0001.png';
    fx.querySelector('.hv-chest-opened').src = CHEST_ART + frame + '-0120.png';
    const loot = fx.querySelector('.hv-chest-fx-loot');
    loot.querySelector('img').src = lootArt(result, kind);
    loot.querySelector('b').textContent = result?.msg || (name + ' đã mở');
    loot.hidden = true;
    fx.querySelector('.hv-chest-fx-wait').hidden = false;
    const action = fx.querySelector('[data-chest-fx-done]');
    action.textContent = 'Xem quà';
    fx.classList.remove('is-revealed');
    fx.classList.add('is-opening');
    fx.showModal();
    action.focus();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) revealChest(fx);
    else revealTimer = setTimeout(() => revealChest(fx), REVEAL_MS);
  }

  function paintVault(root) {
    if (!root) return;
    let vault = root.querySelector('#hvFestVault');
    if (!vault) {
      vault = document.createElement('div');
      vault.id = 'hvFestVault';
      root.append(vault);
      vault.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-vault-open]');
        if (!btn) return;
        if (document.getElementById('hvChestFx')?.open) return;
        const kind = btn.getAttribute('data-vault-open');
        if (kind === 'supreme') {
          const count = Number(P.bachBao?.supreme || 0);
          window.HonVietSupremeChest?.show(() => {
            const result = openBachBaoChest('supreme');
            const live = document.getElementById('hvFestivalRoot') || root;
            paintVault(live);
            const city = live.querySelector('#hvFestCity');
            if (city) paintCitySummary(live, city);
            return result;
          }, count);
          return;
        }
        let result = null;
        if (typeof openBachBaoChest === 'function') result = openBachBaoChest(kind);
        else if (typeof honVietOpen === 'function') result = honVietOpen(kind);
        if (result && result.ok !== false) playChestFx(kind, result);
        const live = document.getElementById('hvFestivalRoot');
        paintVault(live || root);
      });
    }
    const bb = (typeof P === 'object' && P.bachBao) || {};
    const n = bb.chests || 0;
    const s = bb.supreme || 0;
    if (!vault.firstElementChild) vault.innerHTML = `
      <section class="hv-vault-card" aria-labelledby="hv-vault-normal-label">
        <div class="hv-vault-art hv-vault-art--normal"><h1 class="hv-fest-plate-title">Rương Báu</h1></div>
        <div class="hv-vault-plaque">
          <b id="hv-vault-normal-label">Rương Báu <span data-vault-count="normal"></span></b>
          <p>Mảnh SR · Mảnh SSR · Ngọc</p>
          <button type="button" data-vault-open="normal" aria-label="Mở Rương Báu">Mở</button>
        </div>
      </section>
      <section class="hv-vault-card" aria-labelledby="hv-vault-supreme-label">
        <div class="hv-vault-art hv-vault-art--supreme" aria-hidden="true"></div>
        <div class="hv-vault-plaque">
          <b id="hv-vault-supreme-label">Rương Chí Bảo <span data-vault-count="supreme"></span></b>
          <p>Mảnh SSR, đồ SSR +12/+15; một số gói có thêm Ngọc.</p>
          <button type="button" data-vault-open="supreme" aria-label="Mở Rương Chí Bảo">Mở</button>
        </div>
      </section>
      <p class="hv-vault-note">Bấm Thưởng ở Bách Bảo Rương để đưa rương về đây.</p>`;
    for (const [kind, count] of [['normal', n], ['supreme', s]]) {
      vault.querySelector('[data-vault-count="' + kind + '"]').textContent = '×' + count;
      vault.querySelector('[data-vault-open="' + kind + '"]').disabled = count < 1;
    }
  }

  function setBackLabel(root) {
    root.querySelector('[data-fest-back]')?.setAttribute('aria-label',
      root.classList.contains('is-tile-open') ? 'Về sảnh Lễ Hội' : 'Về Thành Chính');
  }

  const restoreCity = root => {
    if (!root) return;
    if (prevFcity) {
      root.dataset.fcity = prevFcity;
      root.classList.toggle('is-tile-open', prevTileOpen);
    }
  };

  const syncOpen = name => {
    const root = hoist();
    if (!root) return;
    const open = name === 'festival';
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('festival-3d-active', open);
    if (open) {
      ensureCity(root);
      restoreCity(root);
      paintLamp(root);
      setBackLabel(root);
    }
  };

  const baseShowScreen = showScreen;
  showScreen = function showScreenWithFestival3d(name) {
    baseShowScreen(name);
    syncOpen(ST.screen);
  };

  if (typeof renderFestival === 'function') {
    const baseRender = renderFestival;
    renderFestival = function renderFestivalWith3d() {
      const old = document.getElementById('hvFestivalRoot');
      const scroll = old?.classList.contains('is-tile-open') ? old.scrollTop : 0;
      if (old) {
        prevFcity = old.dataset.fcity || prevFcity;
        prevTileOpen = old.classList.contains('is-tile-open');
      }
      baseRender.apply(this, arguments);
      syncOpen(typeof ST === 'object' ? ST.screen : 'festival');
      const live = document.getElementById('hvFestivalRoot');
      if (live?.classList.contains('is-tile-open')) live.scrollTop = scroll;
    };
  }

  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();
