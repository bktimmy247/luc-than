// Installed once by the static build. Uses the existing shell router and art.
(() => {
  const state = { element: 'all', scope: 'owned', sort: 'default', query: '', scrollTop: 0, selectedId: null };
  const screen = document.getElementById('heroesScreen');
  const root = document.createElement('section');
  root.id = 'hvHeroRosterV4';
  root.dataset.rosterConcept = 'dark-hall';
  root.setAttribute('aria-label', 'Danh sách tướng');
  // Same paint surface as Trợ trận: body-level fixed overlay. Mounting inside
  // #heroesScreen (a .wrap > .screen) lets iOS/Grok iframe clip the card grid
  // to header height. Overflow auto + min-height on cards cannot collapse.
  if (screen) screen.replaceChildren();
  document.body.append(root);
  root.hidden = ST.screen !== 'heroes';
  root.classList.toggle('is-open', ST.screen === 'heroes');
  const scrollSurface = () => root.querySelector('.v4-grid');
  const rememberScroll = () => { state.scrollTop = scrollSurface()?.scrollTop || 0; };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const number = value => Number(value || 0).toLocaleString('vi-VN');
  // Clean-up for saves touched by the short-lived GRANT_NEW_HEROES (2026-10-24): it marked every DATA.heroes entry,
  // legacy ones included, as owned + granted. Official heroes keep what they have; legacy ones go back to locked.
  try {
    const official = new Set(OFFICIAL_ROSTER_12_IDS);
    let touched = false;
    for (const [id, e] of Object.entries(P.heroes || {})) {
      if (!e || e.granted !== true) continue;
      if (!official.has(id)) e.owned = false;
      delete e.granted; touched = true;
    }
    if (touched && typeof persist === 'function') persist();
  } catch (_) { /* roster still renders */ }
  const nav = [['hub', 'hub', 'Thành Chính'], ['heroes', 'heroes', 'Tướng'],
    ['team', 'team', 'Trợ trận'], ['daily', 'daily', 'Lịch Luyện'], ['campaign', 'expedition', 'Chinh chiến']];

  renderHeroes = function renderPlayerRoster() {
    const view = buildRosterView({
      // Owner 2026-10-24: the grid stopped at 24 cards. Show exactly the official roster (no legacy tail, no cap).
      ids: [...new Set(['bach_dien', 'linh_dong', ...OFFICIAL_ROSTER_12_IDS])].filter(id => DATA.heroes[id]),
      heroes: DATA.heroes, player: P,
      powerFor: heroPower, portraitFor: id => rosterPortraitSource(id, portraitSrc(id, 'card')),
      ...state, element: 'all' });
    const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
    const cards = view.cards.filter(card => normalize(card.name).includes(normalize(state.query)) &&
      (state.element === 'all' || (HE[card.element]?.nm || card.element) === (HE[state.element]?.nm || state.element)));
    root.innerHTML = `<header class="v4-top"><div class="v4-profile">
      <button class="v4-avatar" data-roster-nav="hub" aria-label="Về Thành Chính">‹</button>
      <div><div class="v4-name"><img src="assets/ui/an-ba-dao/logo-v1.webp" alt="An Bá Đạo"></div><div class="v4-sub">Bộ sưu tập tướng</div></div>
      <div class="v4-res"><span aria-label="Vàng" data-roster-gold><img class="v4-ico" src="assets/items/materials/gold.png" alt=""> ${number(view.gold)}</span>
      <span aria-label="Ngọc" data-roster-gems>💎 ${number(view.gems)}</span></div></div>
      <div class="v4-roster-heading"><h1>TƯỚNG</h1><span>${view.owned}/${view.total}</span></div>
      <label class="v4-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Tìm kiếm tướng..." aria-label="Tìm kiếm tướng" value="${esc(state.query)}" data-roster-search></label>
      <div class="v4-tabs" role="group" aria-label="Chế độ danh sách">
      ${[['owned', 'Tướng'], ['all', 'Đồ Giám']].map(([key, label]) =>
        `<button class="v4-tab ${state.scope === key ? 'active' : ''}" data-roster-scope="${key}" aria-pressed="${state.scope === key}">${label}</button>`).join('')}
      <label class="v4-sort">Sắp xếp <select aria-label="Sắp xếp tướng" data-roster-sort>
      ${[['default', 'Mặc định'], ['power', 'Lực chiến'], ['level', 'Cấp độ'], ['name', 'Tên']].map(([key, label]) =>
        `<option value="${key}" ${state.sort === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label></div>
      <div class="v4-filter" role="group" aria-label="Lọc hệ">
      ${['all', 'hoa', 'kim', 'moc', 'thuy', 'tho'].map(key =>
        `<button data-roster-element="${key}" class="${state.element === key ? 'active' : ''}" aria-label="${key === 'all' ? 'Tất cả hệ' : 'Hệ ' + HE[key].nm}" aria-pressed="${state.element === key}"><i class="v4-el-dot" data-el="${key}">${key === 'all' ? '✦' : ''}</i><small>${key === 'all' ? 'Tất cả' : HE[key].nm}</small></button>`).join('')}</div></header>
      <div class="v4-grid" aria-label="Thẻ tướng">
      ${cards.map(card => {
        const grade = ({ SSR: 'S+', SS: 'S', S: 'S', A: 'A', B: 'B' }[card.rarity] || 'B');
        const gradeFile = grade === 'S+' ? 'splus' : grade.toLowerCase();
        const starN = Math.max(0, Math.min(5, card.stars || 0));
        const stars = Array.from({ length: 5 }, (_, i) => '<i class="' + (i < starN ? 'on' : '') + '">★</i>').join('');
        return `<button class="v4-card r-${grade === 'S+' ? 'splus' : grade.toLowerCase()} ${card.owned ? '' : 'is-locked'}" data-hero-id="${esc(card.id)}" aria-label="${esc(card.name)}${card.owned ? ', cấp ' + card.level + ', ' + card.stars + ' sao, lực chiến ' + card.power : ', chưa sở hữu'}">
        <div class="v4-art"><img src="${esc(card.portrait)}" style="${rosterPortraitStyle(card.portrait)}" data-portrait-reviewed="${Boolean(rosterPortraitLandmark(card.portrait))}" alt="" loading="lazy" decoding="async"></div>
        <div class="v4-grade">${esc(card.rarity)}</div><div class="v4-level">${card.owned ? 'Lv.' + card.level : '🔒'}</div>
        <div class="v4-veil">
          <div class="v4-element"><i class="v4-el-dot" data-el="${esc(card.element)}"></i></div>
          <div class="v4-stars">${stars}</div>
          <div class="v4-cardname" title="${esc(card.name)}">${esc(card.shortName)}</div>
        </div></button>`;
      }).join('')}
      ${cards.length ? '' : '<p class="v4-empty" role="status">Chưa có tướng phù hợp với bộ lọc này.</p>'}</div>
      <nav class="v4-dock" aria-label="Quản lý tướng">${[['roster','♟','Tướng'],['skills','⚔','Kỹ năng'],['equipment','♜','Trang bị'],['star','★','Thăng sao'],['details','▤','Chi tiết']].map(([target, icon, label]) =>
        `<button data-roster-action="${target}" ${target === 'roster' ? 'aria-current="page"' : !state.selectedId ? 'disabled title="Chọn một tướng trước"' : ''}><i aria-hidden="true">${icon}</i>${label}</button>`).join('')}</nav>`;
    root.dataset.rosterTargetTotal = String(view.catalog.targetTotal);
    root.dataset.rosterActiveTotal = String(view.catalog.activeTotal);
    root.dataset.rosterTargetCounts = JSON.stringify(view.catalog.targetCounts);
    scrollSurface().scrollTop = state.scrollTop;
  };

  // Native click supports touch, mouse and keyboard without three command owners.
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.rosterNav) { navTo(button.dataset.rosterNav); return; }
    if (button.dataset.rosterAction) {
      const action = button.dataset.rosterAction;
      if (action === 'roster' || !state.selectedId || !P.heroes[state.selectedId]?.owned) return;
      rememberScroll(); renderHeroDetail(state.selectedId); showScreen('heroDetail');
      const detail = document.getElementById('hvHeroDetailRoot');
      const target = action === 'skills' ? detail?.querySelector('.hv-scene-skill') :
        detail?.querySelectorAll('.vc-feature')[{equipment:0,star:1,details:2}[action]];
      target?.click(); return;
    }
    if (button.dataset.rosterElement || button.dataset.rosterScope) {
      if (button.dataset.rosterElement) state.element = button.dataset.rosterElement;
      if (button.dataset.rosterScope) state.scope = button.dataset.rosterScope;
      state.scrollTop = 0; renderHeroes(); return;
    }
    const id = button.dataset.heroId;
    if (!DATA.heroes[id]) return;
    if (!P.heroes[id]?.owned) { toast('Chưa sở hữu tướng này.'); return; }
    state.selectedId = id; rememberScroll();
    renderHeroDetail(id); showScreen('heroDetail');
  });
  root.addEventListener('change', event => {
    if (!event.target.matches('[data-roster-sort]')) return;
    state.sort = event.target.value; state.scrollTop = 0; renderHeroes();
  });
  root.addEventListener('input', event => {
    if (!event.target.matches('[data-roster-search]')) return;
    const position = event.target.selectionStart;
    state.query = event.target.value; state.scrollTop = 0; renderHeroes();
    const input = root.querySelector('[data-roster-search]');
    input.focus({ preventScroll: true });
    if (position != null) input.setSelectionRange(position, position);
  });
  root.addEventListener('scroll', () => { if (ST.screen === 'heroes') rememberScroll(); }, { capture: true, passive: true });

  // Keep one route owner. Overlay visibility follows the heroes route.
  const baseShowScreen = showScreen;
  showScreen = function showScreenWithRosterState(name) {
    const fromDetail = ST.screen === 'heroDetail';
    if (ST.screen === 'heroes') rememberScroll();
    if (name !== 'heroDetail' && typeof _lucDetailRaf !== 'undefined') {
      cancelAnimationFrame(_lucDetailRaf); _lucDetailRaf = 0;
    }
    baseShowScreen(name);
    root.hidden = ST.screen !== 'heroes';
    root.classList.toggle('is-open', ST.screen === 'heroes');
    document.body.classList.toggle('hero-roster-active', ST.screen === 'heroes');
    if (name === 'heroes') {
      if (scrollSurface()) scrollSurface().scrollTop = state.scrollTop;
      if (fromDetail && state.selectedId) {
        root.querySelector(`[data-hero-id="${state.selectedId}"]`)?.focus({ preventScroll: true });
      }
    }
  };

  const baseRefresh = refreshResbar;
  refreshResbar = function refreshRosterResources() {
    baseRefresh();
    if (ST.screen !== 'heroes') return;
    const gold = root.querySelector('[data-roster-gold]'), gems = root.querySelector('[data-roster-gems]');
    if (gold) gold.innerHTML = '<img class="v4-ico" src="assets/items/materials/gold.png" alt=""> ' + number(P.gold);
    if (gems) gems.innerHTML = '<img class="v4-ico" src="assets/ui/festival/bbr/gems.png" alt=""> ' + number(P.gems);
  };

  // Upgrade buttons used to redraw the entire detail on each click, restarting
  // Lục Ảnh's idle loop. Move the existing canvas into the refreshed detail.
  const baseDetail = renderHeroDetail;
  renderHeroDetail = function renderDetailWithoutIdleRestart(id) {
    const canvas = ST.screen === 'heroDetail' && ST._heroDetailId === id
      ? (document.getElementById('lucAnhDetailIdle') || document.getElementById('linhDongDetailIdle') || document.getElementById('bachDienDetailIdle') || document.getElementById('kyVanDetailIdle') || document.getElementById('tieuPhongDetailIdle')) : null;
    const raf = canvas ? _lucDetailRaf : 0;
    const startLucIdle = startLucAnhDetailIdle;
    const startLinhIdle = typeof startLinhDongDetailIdle === 'function' ? startLinhDongDetailIdle : null;
    const startBachIdle = typeof startBachDienDetailIdle === 'function' ? startBachDienDetailIdle : null;
    const startKyIdle = typeof startKyVanDetailIdle === 'function' ? startKyVanDetailIdle : null;
    const startFanIdle = typeof startTieuPhongDetailIdle === 'function' ? startTieuPhongDetailIdle : null;
    if (canvas) {
      startLucAnhDetailIdle = () => {};
      if (startLinhIdle) startLinhDongDetailIdle = () => {};
      if (startBachIdle) startBachDienDetailIdle = () => {};
      if (startKyIdle) startKyVanDetailIdle = () => {};
      if (startFanIdle) startTieuPhongDetailIdle = () => {};
    }
    try { baseDetail(id); }
    finally {
      startLucAnhDetailIdle = startLucIdle;
      if (startLinhIdle) startLinhDongDetailIdle = startLinhIdle;
      if (startBachIdle) startBachDienDetailIdle = startBachIdle;
      if (startKyIdle) startKyVanDetailIdle = startKyIdle;
      if (startFanIdle) startTieuPhongDetailIdle = startFanIdle;
    }
    if (canvas) {
      const next = document.getElementById(canvas.id);
      if (next) next.replaceWith(canvas);
      _lucDetailRaf = raf;
    }
  };

  // Make the authored back control keyboard-accessible without adding another
  // pointer/touch handler or shadow route.
  const oldBack = document.querySelector('#heroDetailScreen [data-nav="heroes"]');
  if (oldBack) {
    const back = document.createElement('button');
    back.type = 'button'; back.className = oldBack.className; back.textContent = '‹';
    back.dataset.nav = 'heroes'; back.setAttribute('aria-label', 'Quay lại danh sách tướng');
    back.addEventListener('click', () => navTo('heroes')); oldBack.replaceWith(back);
  }
  document.body.classList.toggle('hero-roster-active', ST.screen === 'heroes');
  root.classList.toggle('is-open', ST.screen === 'heroes');
  if (ST.screen === 'heroes') renderHeroes();
})();





