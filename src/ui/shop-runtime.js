(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareShopOpen !== 'function') return;

  function commitShop(next, commandId, source) {
    if (next.shop) P.shop = next.shop;
    if (next.gold != null) P.gold = next.gold;
    if (next.gems != null) P.gems = next.gems;
    if (next.shards) P.shards = next.shards;
    if (next.stamina != null) P.stamina = next.stamina;
    if (next.tinh != null) P.tinh = next.tinh;
    if (next.hoat != null) P.hoat = next.hoat;
    persist?.();
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    if (run) {
      run({
        commandId: commandId || (source + ':' + (P.revision || 0)),
        source,
        reason: 'shop',
        mutate: () => ({ ok: true })
      });
    }
    return { ok: true };
  }

  function liveShopRoot() {
    const nodes = [...document.querySelectorAll('#hvShopRoot')];
    const keep = nodes[nodes.length - 1] || null;
    nodes.forEach(el => { if (keep && el !== keep) el.remove(); });
    return keep;
  }

  function closeShop() {
    document.querySelectorAll('#hvShopRoot').forEach(el => {
      el.hidden = true;
      el.classList.remove('is-open');
    });
    document.body.classList.remove('shop-3d-active');
    if (typeof navTo === 'function') navTo('hub');
    else if (typeof showScreen === 'function') showScreen('hub');
  }

  function adoptShop(opened) {
    if (!opened?.ok || !opened.shop) return;
    P.shop = opened.shop;
    if (opened.refreshed) persist?.();
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function dayNow() {
    return typeof today === 'function' ? today() : (typeof shopDayIndex === 'function' ? shopDayIndex() : 0);
  }

  function heroCatalog() {
    const data = typeof DATA === 'object' && DATA?.heroes ? DATA.heroes : {};
    const ids = (typeof OFFICIAL_ROSTER_12_IDS !== 'undefined' && OFFICIAL_ROSTER_12_IDS.length)
      ? activeRosterIds()
      : Object.keys(data).filter(id => !isRetiredHero(id));
    const allSsr = ids.filter(id => data[id]?.rarity === 'ssr' || data[id]?.rarity === 'ss');
    // Mảnh S+ ở Hắc Thị ưu tiên tướng trong đội hình, rồi tướng đã có, để nâng sao được tướng mình dùng.
    const focus = typeof shardFocusPool === 'function' ? shardFocusPool('ssr') : [];
    const ssr = focus.length ? focus : allSsr;
    const allNonSsr = ids.filter(id => data[id] && data[id].rarity !== 'ssr' && data[id].rarity !== 'ss');
    const ownNonSsr = allNonSsr.filter(id => P?.heroes?.[id]?.owned);
    // Gói 10 mảnh 320 vàng (pool nonSsr) chỉ ra tướng không phải S+; ưu tiên tướng đã có, thiếu thì lấy cả pool non-S+.
    const nonSsr = ownNonSsr.length >= 3 ? ownNonSsr : allNonSsr;
    return { nonSsr, ssr, allSsr, allow: ids };
  }

  function heroName(id) {
    return DATA?.heroes?.[id]?.name || id || 'Người Giữ Ấn';
  }

  function stallIcon(it) {
    if (it.type === 'craftpack') {
      if (it.k === 'binh_tinh') return 'assets/items/materials/tinh-luc.png';
      if (it.k === 'lo_hoat') return 'assets/items/materials/hoat-luc.png';
      return 'assets/ui/menu-v3233/icons/forge.png';
    }
    if (it.type === 'gold') return 'assets/items/materials/gold.png';
    if (it.type === 'stam') return 'assets/ui/menu-v3233/icons/daily.png';
    return 'assets/ui/menu-v3233/icons/summon.png';
  }

  function shardTier(id) {
    const raw = String(DATA?.heroes?.[id]?.rarity || '').toLowerCase();
    const tier = raw === 'sr' ? 'ss' : raw;
    if (!['ssr', 'ss', 's', 'a', 'b'].includes(tier)) return { cls: 't-mat', label: '', art: null };
    const label = typeof heroTierLabel === 'function' ? heroTierLabel(tier) : (tier === 'ss' ? 'SR' : tier.toUpperCase());
    const portrait = typeof characterAsset === 'function' ? characterAsset(id, 'icon') : null;
    const category = tier === 'ssr' ? 'assets/ui/festival/bbr/sh_ssr.png' : tier === 'ss' ? 'assets/ui/festival/bbr/sh_ss.png' : null;
    return { cls: 't-' + tier, label, art: portrait || category };
  }

  function stallWhat(it) {
    if (it.type === 'shards') return it.qty + ' mảnh ' + heroName(it.hero) + (shardTier(it.hero).label ? ' · ' + shardTier(it.hero).label : '');
    if (it.type === 'stam') return '+' + it.qty + '⚡ Độ Tỉnh Táo';
    if (it.type === 'craftpack') {
      const a = it.tinh ? ('⚗ ' + it.tinh) : '';
      const b = it.hoat ? ('🔥 ' + it.hoat) : '';
      return [a, b].filter(Boolean).join(' + ') || 'Tinh/Hoạt';
    }
    return '+🪙 ' + it.qty + ' vàng';
  }


  const SRC = {
    shop: { name: 'Chợ Lục Châu', go: 'shop' },
    forge: { name: 'Rèn', go: 'forge' },
    fest: { name: 'Bách Bảo Rương', go: 'festival' },
    camp: { name: 'Chinh chiến', go: 'campaign' },
    daily: { name: 'Nhiệm vụ ngày', go: 'daily' },
    arena: { name: 'Đấu trường', go: 'arena' },
    hunt: { name: 'Săn Boss', go: 'hunt' },
    mail: { name: 'Hòm thư', go: 'mail' },
    summon: { name: 'Gọi tướng', go: 'summon' },
    jobs: { name: 'Giao việc', go: 'jobs' }
  };

  const TIPS = {
    sh10: {
      what: 'Mảnh một tướng trong đội hình đang dùng.',
      use: 'Đủ mảnh thì mở tướng (S 30 · SR 50 · SSR 50). Thêm mảnh để lên sao, tăng lực chiến.',
      tone: 'shard', how: ['shop', 'fest', 'summon', 'camp']
    },
    sh5ssr: {
      what: 'Mảnh tướng theo phẩm cấp thực tế.',
      use: 'Mảnh dùng để mở tướng và lên sao theo phẩm cấp. Dùng ở Đội hình / chi tiết tướng.',
      tone: 'shard', how: ['shop', 'fest', 'summon']
    },
    stam: {
      what: 'Độ Tỉnh Táo — thể lực đánh trận.',
      use: 'Tiêu khi Chinh chiến, Tháp, Săn, Đài. Tự hồi +1 mỗi 5 phút, trần 120.',
      tone: 'stam', how: ['shop', 'daily', 'camp']
    },
    gold: {
      what: 'Vàng — tiền tệ chính.',
      use: 'Lên cấp tướng, trả rèn/cường hoá, mua quầy vàng.',
      tone: 'gold', how: ['camp', 'daily', 'mail', 'fest']
    },
    craft: {
      what: 'Túi Tinh Lực + Hoạt Lực.',
      use: 'Rèn trang bị (20 Tinh/lần). Chế 10 sò Bách Bảo (25 Tinh + 25 Hoạt, 2 lần/ngày).',
      tone: 'craft', how: ['shop', 'daily', 'fest']
    },
    binh_tinh: {
      what: 'Bình Tinh Lực.',
      use: 'Rèn đồ (20/lần) hoặc chế sò ở Rèn (25/lần).',
      tone: 'craft', how: ['shop', 'daily', 'fest']
    },
    lo_hoat: {
      what: 'Lò Hoạt Lực.',
      use: 'Cường hoá trang bị ở Rèn, hoặc chế sò Bách Bảo (25 Hoạt).',
      tone: 'craft', how: ['shop', 'fest']
    },
    goi_ngoc: {
      what: 'Gói Tinh Hoả — 80 Tinh + 80 Hoạt.',
      use: 'Dự trữ ngày thiếu. Đổ vào Rèn / chế sò. Trần mua 1 lần/ngày.',
      tone: 'gem', how: ['shop']
    }
  };

  let tipInfo = null;
  let tipOpener = null;

  function hideTip({ restoreFocus = true } = {}) {
    const tip = document.getElementById('hvItemTip');
    if (!tip) return;
    tip.hidden = true;
    tip.classList.remove('is-open');
    if (restoreFocus && tipOpener?.isConnected && tipOpener.getClientRects().length) tipOpener.focus({ preventScroll: true });
    tipOpener = null;
  }

  function goScreen(name) {
    hideTip({ restoreFocus: false });
    if (typeof navTo === 'function') navTo(name);
    else if (typeof showScreen === 'function') showScreen(name);
  }

  const tipText = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  function paintTip() {
    const tip = document.getElementById('hvItemTip');
    if (!tip || !tipInfo) return;
    const info = tipInfo, t = tipText;
    const how = [...new Set(info.how || [])].map(id => SRC[id]).filter(Boolean);
    const icon = info.icon
      ? `<img src="${t(info.icon)}" alt="">`
      : `<span class="hv-tip-ic">${t(info.ic || '◆')}</span>`;
    const stars = Math.max(0, Math.min(5, Number(info.stars) || 0));
    const starHtml = stars ? `<span class="hv-tip-stars" aria-label="${stars} sao">${'★'.repeat(stars)}</span>` : '';
    const rcls = String(info.cls || '').match(/t-(?:ssr|ss|s|a|b|mat)\b/)?.[0] || 't-mat';
    const RL = { 't-ssr': 'Huyền thoại · SSR', 't-ss': 'Sử thi · SS', 't-s': 'Hiếm · S', 't-a': 'Tinh xảo · A', 't-b': 'Thường · B' };
    const rarTxt = info.tone === 'shard' ? (info.heroTier || 'Mảnh tướng') : (RL[rcls] || 'Vật phẩm');
    const lvl = info.lvl != null ? Number(info.lvl) : null;
    const kind = info.kind || (info.tone === 'shard' ? 'Mảnh tướng' : 'Vật phẩm');
    const qty = info.qty != null ? (typeof fmtN === 'function' ? fmtN(info.qty) : Number(info.qty).toLocaleString('vi-VN')) : null;
    const ownership = Array.isArray(info.ownership) ? info.ownership.filter(row => row?.name && row.qty != null) : [];
    const it = info.item || null;
    const maxLvl = it && typeof gearMaxLvl === 'function' ? gearMaxLvl(it) : 15;
    const rows = [];
    let moldTxt = '';
    if (it) {
      const sn = (typeof DATA !== 'undefined' && DATA.items && DATA.items.statName && DATA.items.statName[it.slot]) || '';
      const sv = typeof itemStat === 'function' ? (globalThis.hvShownItemStat?.(it) ?? itemStat(it)) : 0;
      if (sn) rows.push({ k: sn.charAt(0) + sn.slice(1).toLowerCase(), v: '+' + Number(sv).toLocaleString('vi-VN') });
      const mold = (typeof FORGE_MOLDS !== 'undefined' && it.mold && FORGE_MOLDS[it.mold]) ? FORGE_MOLDS[it.mold] : null;
      if (mold) moldTxt = `<p class="tf-mold"><b>${t(mold.name)}</b> ${t(mold.desc || '')}</p>`;
      const aff = typeof affixLines === 'function' ? affixLines(it) : [];
      for (const a of aff) { if (rows.length >= 4) break; const m = String(a.text || '').match(/^([+\-]?\d[\d.,]*%?)\s+(.+)$/); rows.push({ k: m ? m[2] : a.text, v: m ? m[1] : '', sp: !!a.special }); }
    }
    const progress = it && Number.isFinite(lvl) && maxLvl > 0
      ? `<div class="tf-upgrade"><span>Cường hoá</span><b>+${lvl}/${maxLvl}</b><progress value="${Math.max(0,Math.min(lvl,maxLvl))}" max="${maxLvl}" aria-label="Cấp cường hoá"></progress></div>` : '';
    const srcs = how.map(s => `<button type="button" class="hv-tip-src" data-tip-go="${t(s.go)}">${t(s.name)}</button>`).join('');
    const action = info.action || info.act;
    const canAct = !!(action && (info.buyKey || info.go));
    // A shard's existing explanation includes its actual unlock requirement; preserve it.
    const description = info.use || info.what || '';
    const shardDescription = info.tone === 'shard' && info.what && info.use && info.what !== info.use ? `<p>${t(info.what)}</p>` : '';
    const owned = ownership.length ? ownership.map(row => `<span>${t(row.name)}: <b>${t(typeof fmtN === 'function' ? fmtN(row.qty) : Number(row.qty).toLocaleString('vi-VN'))}</b></span>`).join('') : (qty !== null ? `<span>Sở hữu: <b>${t(qty)}</b></span>` : '');
    tip.innerHTML = `<div class="hv-tip-card hv-tip-ghd">
      <header class="hv-tip-top"><h2 id="hvItemTipTitle">${t(info.title || 'Vật phẩm')}</h2><button type="button" class="hv-tip-x" data-tip-close aria-label="Đóng thông tin vật phẩm">×</button></header>
      <div class="hv-tip-scroll" tabindex="0" role="region" aria-label="Nội dung vật phẩm">
        <div class="hv-tip-head"><div class="tf-art ${rcls}">${icon}</div>${owned || starHtml ? `<div class="tf-meta">${owned}${starHtml}</div>` : ''}</div>
        ${it || info.tone === 'shard' ? `<div class="tf-identity"><span>${t(kind)}</span><span class="${rcls}">${t(rarTxt)}</span></div>` : ''}
        ${rows.length || progress ? `<section class="hv-tip-panel"><h3>Chỉ số</h3><div class="tf-rows">${rows.map(r => `<div class="tf-row${r.sp ? ' sp' : ''}"><span>${t(r.k)}</span><b>${t(r.v)}</b></div>`).join('')}</div>${progress}</section>` : ''}
        <section class="hv-tip-panel tf-desc"><h3>Công dụng</h3>${moldTxt}${shardDescription}${description ? `<p>${t(description)}</p>` : ''}</section>
        ${srcs ? `<section class="hv-tip-panel"><h3 class="hv-tip-how-title" data-tip-how>Cách nhận</h3><div class="hv-tip-sources">${srcs}</div></section>` : ''}
      </div>
      <footer class="hv-tip-footer">${canAct ? `<button type="button" class="hv-tip-act" data-tip-act>${t(action)}</button>` : ''}<button type="button" class="tf-close" data-tip-close>Đóng</button></footer>
    </div>`;
  }

  window.hvShowItemTip = function hvShowItemTip(info, opener = document.activeElement) {
    let tip = document.getElementById('hvItemTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'hvItemTip';
      tip.className = 'hv-item-tip-ghd';
      tip.setAttribute('role', 'dialog');
      tip.setAttribute('aria-modal', 'true');
      tip.setAttribute('aria-labelledby', 'hvItemTipTitle');
      document.body.append(tip);
      tip.addEventListener('click', ev => {
        if (ev.target.closest('[data-tip-how]')) return;
        const go = ev.target.closest('[data-tip-go]');
        if (go) { goScreen(go.getAttribute('data-tip-go')); return; }
        if (ev.target.closest('[data-tip-act]')) {
          const k = tipInfo && tipInfo.buyKey;
          if (k && typeof buyShop === 'function') { hideTip(); buyShop(k); }
          else if (tipInfo && tipInfo.go) goScreen(tipInfo.go);
          return;
        }
        if (ev.target === tip || ev.target.closest('[data-tip-close]')) hideTip();
      });
      tip.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hideTip(); return; }
        if (ev.key !== 'Tab') return;
        const list = [...tip.querySelectorAll('button:not(:disabled), [tabindex="0"]')].filter(e => e.getClientRects().length);
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      });
    }
    if (tip.hidden || !tip.classList.contains('is-open')) tipOpener = opener;
    tipInfo = info || {};
    tip.hidden = false;
    tip.classList.add('is-open');
    paintTip();
    tip.querySelector('[data-tip-close]')?.focus({ preventScroll: true });
  };

  function purchaseStatus(it, bought) {
    const result = shopPurchaseAvailability(P, it, { bought, stamCap: DATA?.daily?.stamCap });
    if (result.ok) return { state: 'ready', label: 'Mua', message: '' };
    const labels = {
      ALREADY_BOUGHT: ['sold', 'Đã mua'],
      NOT_ENOUGH_GOLD: ['funds', 'Thiếu Vàng'],
      NOT_ENOUGH_GEMS: ['funds', 'Thiếu Ngọc'],
      STAMINA_FULL: ['blocked', 'Thể lực đầy'],
      STAMINA_PACK_NO_ROOM: ['blocked', 'Chưa đủ chỗ']
    };
    const [state, label] = labels[result.code] || ['blocked', 'Chưa mở'];
    return { state, label, message: result.message };
  }

  function showUse(k, opener) {
    const it = (P.shop && P.shop.stock || []).find(x => x.k === k);
    const tip = TIPS[k] || { what: 'Vật phẩm ngày.', use: 'Xem mô tả trên thẻ.', tone: 'gold', how: ['shop'] };
    const status = purchaseStatus(it, (P.shop?.bought || []).includes(k));
    let qty = 0;
    if (it?.type === 'shards') qty = (P.shards && it.hero && P.shards[it.hero]) || 0;
    else if (it?.type === 'stam') qty = P.stamina || 0;
    else if (it?.type === 'gold') qty = P.gold || 0;
    else if (it?.type === 'craftpack') qty = it.hoat && !it.tinh ? (P.hoat || 0) : (P.tinh || 0);
    const shard = it?.type === 'shards' ? shardTier(it.hero) : null;
    window.hvShowItemTip({
      cls: shard?.cls,
      heroTier: shard?.label,
      icon: it ? (it.type === 'gold' ? 'assets/items/materials/gold.png' : it.type === 'stam' ? 'assets/ui/menu-v3233/icons/lossless-v1/resource-energy-imagen.webp' : shard ? (shard.art || '') : displayArt(it)) : '',
      title: it ? displayName(it) : k,
      what: shard ? stallWhat(it) : tip.what,
      use: status.message ? tip.use + ' ' + status.message.replace('💎', 'Ngọc') : tip.use,
      tone: tip.tone,
      how: tip.how,
      qty,
      ownership: it?.type === 'craftpack' && it.tinh && it.hoat ? [{ name: 'Tinh Lực', qty: P.tinh || 0 }, { name: 'Hoạt Lực', qty: P.hoat || 0 }] : []
    }, opener);
  }

  function openArgs() {
    return { day: dayNow(), heroes: heroCatalog(), rng: Math.random.bind(Math), stamCap: DATA?.daily?.stamCap || 120 };
  }

  function currentShop() {
    const opened = prepareShopOpen(P, openArgs());
    return opened.ok ? opened : { ok: false, shop: typeof normalizeShop === 'function' ? normalizeShop(P.shop) : (P.shop || emptyShop()) };
  }

  function shopText(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  }

  const GOLD_ICO = 'assets/items/materials/gold.png';
  const GEM_ICO = 'assets/ui/menu-v3233/icons/resource-gem-imagen.png';
  function displayName(it) {
    return it.k === 'sh5ssr' ? 'Mảnh tướng' + (shardTier(it.hero).label ? ' ' + shardTier(it.hero).label : '') : it.name;
  }

  const NIGHT_ART = Object.freeze({ sh10:'scroll', sh5ssr:'jade', stam:'coffee', gold:'pig', craft:'pouch' });
  function displayArt(it) {
    const art = NIGHT_ART[it.k];
    if (art) return 'assets/ui/shop/hac-thi-' + art + '.webp';
    return stallIcon(it);
  }

  function purchaseMarkup(it, status) {
    const cost = fmt(it.gold || it.gems) + (it.gold ? ' Vàng' : ' Ngọc');
    return status.state === 'ready' ? 'Mua · ' + cost : status.label + ' · ' + cost;
  }

  function renderLacquer() {
    const screen = document.getElementById('shopScreen');
    const body = document.getElementById('shopBody');
    if (!body) return;
    screen?.classList.add('hv-shop-live');
    const opened = currentShop();
    adoptShop(opened);
    const shop = opened.shop || P.shop;
    const stock = (shop.stock || []).slice(0, 8);
    const sold = new Set(shop.bought || []);
    let root = liveShopRoot();
    const activeNight = root?.classList.contains('is-tile-open') && root.dataset.scity === 'night';
    const oldLeft = activeNight ? root.querySelector('[data-shop-shelf]')?.scrollLeft || 0 : 0;
    const wanted = activeNight ? root.querySelector('[data-shop-select][aria-pressed="true"]')?.dataset.shopSelect : '';
    const oldFocus = activeNight && root.contains(document.activeElement) ? document.activeElement.dataset : null;

    const slots = stock.map(it => `
      <button type="button" class="hv-night-slot" data-shop-card="${shopText(it.k)}" data-shop-select="${shopText(it.k)}"
          aria-pressed="false" aria-label="${shopText(displayName(it))}${it.type === 'shards' && it.hero ? ', ' + shopText(stallWhat(it)) : ''}${sold.has(it.k) ? ', đã mua' : ''}" ${sold.has(it.k) ? 'data-sold' : ''}>
        <img src="${displayArt(it)}" alt="" decoding="async" loading="lazy">
        ${sold.has(it.k) ? '<span aria-hidden="true">✓</span>' : ''}
      </button>`).join('');

    const inner = `
      <button type="button" class="hv-shopc-x" data-shop-back aria-label="Đóng chợ">×</button>
      <div class="hv-shopf hv-night">
        <header class="hv-night-head">
          <h2 id="hvNightShopTitle" data-shop-title>Hắc Thị</h2>
          <div class="hv-night-wallet">
            <span data-shop-gold><img class="hv-cur-ico" src="${GOLD_ICO}" alt="Vàng"> ${fmt(P.gold)}</span>
            <span data-shop-gems><img class="hv-cur-ico" src="${GEM_ICO}" alt="Ngọc"> ${fmt(P.gems)}</span>
          </div>
          <button type="button" class="hv-night-close hv-shop-back" data-shop-back aria-label="Về Chợ Lục Châu">×</button>
        </header>
        <div class="hv-night-stage"><img data-shop-art alt="" decoding="async" loading="lazy" hidden></div>
        <div class="hv-night-info" aria-live="polite">
          <div>
            <h3 data-shop-item-name></h3>
            <p data-shop-description></p>
          </div>
          <button type="button" class="hv-night-detail" data-shop-detail aria-label="Xem công dụng vật phẩm">?</button>
        </div>
        <div class="hv-night-purchase">
          <button class="hv-night-buy" type="button" data-shop-buy disabled>Không có món</button>
          <span class="hv-night-status" data-shop-status role="status"></span>
        </div>
        <div class="hv-night-shelf" data-shop-shelf role="group" aria-label="Kệ hàng, vuốt ngang để xem thêm">${slots}</div>
        <footer class="hv-night-foot"><span data-shop-sold>Đã mua ${sold.size}/${stock.length}</span> · Đổi hàng lúc nửa đêm</footer>
      </div>`;

    if (!root) {
      body.innerHTML = `<div id="hvShopRoot" data-testid="hv-shop">${inner}</div>`;
      root = body.querySelector('#hvShopRoot');
    } else root.innerHTML = inner;
    if (root.parentElement !== document.body) document.body.append(root);
    root.hidden = false;
    root.classList.add('is-open', 'hv-shopl');
    const shelf = root.querySelector('[data-shop-shelf]');
    const art = root.querySelector('[data-shop-art]');
    const name = root.querySelector('[data-shop-item-name]');
    const desc = root.querySelector('[data-shop-description]');
    const details = root.querySelector('[data-shop-detail]');
    const buy = root.querySelector('[data-shop-buy]');
    const statusLine = root.querySelector('[data-shop-status]');
    let selected = null;

    function select(it) {
      if (!it || selected?.k === it.k) return;
      selected = it;
      const status = purchaseStatus(it, sold.has(it.k));
      art.src = displayArt(it);
      art.hidden = false;
      art.classList.remove('is-revealed');
      void art.offsetWidth;
      art.classList.add('is-revealed');
      name.textContent = displayName(it);
      desc.textContent = stallWhat(it);
      details.dataset.shopDetail = it.k;
      buy.dataset.shopBuy = it.k;
      buy.dataset.shopState = status.state;
      buy.textContent = purchaseMarkup(it, status);
      buy.disabled = status.state !== 'ready';
      statusLine.textContent = status.state === 'sold' ? 'Đã mua món này hôm nay.' : (status.message || '').replace('💎', 'Ngọc').replace('🪙', 'Vàng');
      shelf.querySelectorAll('[data-shop-select]').forEach(slot => slot.setAttribute('aria-pressed', String(slot.dataset.shopSelect === it.k)));
    }
    select(stock.find(it => it.k === wanted) || stock.find(it => it.k === 'sh5ssr' && !sold.has(it.k)) || stock.find(it => !sold.has(it.k)) || stock[0]);
    if (!selected) {
      name.textContent = 'Kệ hàng đang trống';
      details.disabled = true;
    }

    root.querySelectorAll('[data-shop-back]').forEach(btn => btn.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      closeShop();
    }));
    shelf.addEventListener('click', ev => {
      const slot = ev.target.closest('[data-shop-select]');
      if (slot) select(stock.find(it => it.k === slot.dataset.shopSelect));
    });
    details.addEventListener('click', () => {
      if (selected) showUse(selected.k, details);
    });
    buy.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      if (buy.disabled || !selected) return;
      // A day change must not substitute a different reward after the buyer saw this one.
      if (shop.day !== dayNow()) {
        toast?.('Hắc Thị vừa đổi hàng. Anh chọn lại món nhé.');
        renderShop();
        return;
      }
      buyShop(selected.k);
    });
    if (activeNight && (oldLeft || oldFocus)) requestAnimationFrame(() => {
      if (!shelf.isConnected || root.hidden || !root.classList.contains('is-tile-open') || root.dataset.scity !== 'night') return;
      shelf.scrollLeft = oldLeft;
      const key = oldFocus?.shopBuy || oldFocus?.shopSelect;
      if (key) [...shelf.querySelectorAll('[data-shop-select]')].find(slot => slot.dataset.shopSelect === key)?.focus({ preventScroll: true });
    });
  }

  const baseEnsure = typeof ensureShop === 'function' ? ensureShop : null;
  ensureShop = function honVietShopEnsure() {
    const opened = prepareShopOpen(P, openArgs());
    if (!opened.ok) {
      if (baseEnsure) return baseEnsure();
      return;
    }
    adoptShop(opened);
  };

  const baseRender = typeof renderShop === 'function' ? renderShop : null;
  renderShop = function honVietShopRender() {
    if (typeof refreshStamina === 'function') refreshStamina();
    renderLacquer();
    if (!document.getElementById('hvShopRoot') && baseRender) baseRender();
  };

  const baseBuy = typeof buyShop === 'function' ? buyShop : null;
  buyShop = function honVietShopBuy(k) {
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareShopBuy(P, k, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return;
    }
    if (commitShop(result, 'shop.buy:' + k + ':' + result.shop.day, 'shop.buy').ok) {
      questProgress?.('shop', 1);
      refreshResbar?.();
      toast?.('Đã mua: ' + (result.item?.name || 'món chợ'));
      renderShop();
    } else if (baseBuy) {
      return baseBuy(k);
    }
  };

  window.HonVietShop = {
    render: renderShop,
    buy: buyShop
  };
})();
