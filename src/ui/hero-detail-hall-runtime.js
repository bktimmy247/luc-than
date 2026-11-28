(() => {
  if (typeof document === 'undefined' || !document.body) return;
  const body = document.getElementById('hdBody');
  if (!body || document.getElementById('hvHeroDetailRoot')) return;

  const root = document.createElement('section');
  root.id = 'hvHeroDetailRoot';
  root.setAttribute('aria-label', 'Hồ sơ tướng');
  root.innerHTML = `<header class="hv-hd-top">
    <button type="button" class="hv-hd-back" data-hd-close aria-label="Về danh sách tướng">‹</button>
    <b data-hd-title></b>
    <span></span>
  </header>
  <div class="hv-hd-stage"></div>`;
  root.querySelector('.hv-hd-stage').append(body);
  document.body.append(root);

  // Owner 2026-11-28: the detail screen always shows the shared reference-v3 background,
  // exactly like Tich Dao. The old per-hero SHOWCASE jpg (10 ids) is gone, so no hero can
  // paint a different stage than the reference frame.
  const clearShowcase = () => {
    const stage = body.querySelector('.hstage');
    if (!stage) return;
    stage.classList.remove?.('hv-depth-bg');
    stage.style?.removeProperty?.('--hero-detail-bg');
    if (stage.removeAttribute) stage.removeAttribute('style');
  };

  const syncOpen = name => {
    const open = name === 'heroDetail';
    if (!open) root.querySelector('.vc-detail-sheet[open]')?.close?.();
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('hero-detail-hall-active', open);
    if (open) {
      const title = document.getElementById('hdName')?.textContent || 'Tướng';
      const chip = root.querySelector('[data-hd-title]');
      // Tướng dùng mẫu hồ sơ chung: chỉ hiện tên chính (bỏ danh hiệu sau ' — ').
      if (chip) chip.textContent = root.hasAttribute?.('data-vc-layout') ? title.split(' — ')[0].trim() : title;
      clearShowcase();
    }
  };

  const baseShowScreen = showScreen;
  showScreen = function showScreenWithHeroDetailHall(name) {
    baseShowScreen(name);
    syncOpen(ST.screen);
  };

  if (typeof renderHeroDetail === 'function') {
    const baseRender = renderHeroDetail;
    renderHeroDetail = function renderHeroDetailWithHall(id) {
      baseRender.apply(this, arguments);
      clearShowcase();
      syncOpen(typeof ST === 'object' ? ST.screen : 'heroDetail');
    };
  }

  root.querySelector('[data-hd-close]').addEventListener('click', () => navTo('heroes'));
  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();

