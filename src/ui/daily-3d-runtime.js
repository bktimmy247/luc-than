(() => {
  if (typeof document === 'undefined' || !document.body) return;

  const hoist = () => {
    const nodes = [...document.querySelectorAll('#hvDailyRoot')];
    if (!nodes.length) return null;
    // A rerender creates the current panel in dailyBody, before the previous
    // body overlay in document order. Keep the new panel, not the stale overlay.
    const root = document.querySelector('#dailyBody #hvDailyRoot') || nodes[nodes.length - 1];
    const previous = nodes.find(node => node !== root && node.parentElement === document.body && node.classList.contains('is-open'));
    const scrollTop = previous?.scrollTop ?? null;
    if (previous?.classList.contains('is-tile-open')) {
      root.dataset.dcity = previous.dataset.dcity;
      root.classList.add('is-tile-open');
    }
    nodes.filter(node => node !== root).forEach(node => node.remove());
    if (root.parentElement !== document.body) document.body.append(root);
    root.setAttribute('aria-label', 'Nhật Ký Mơ');
    return { root, scrollTop };
  };

  const TILES = [
    { id: 'sign', name: 'Điểm danh', img: 'assets/ui/daily/tiles/diem-danh.jpg' },
    { id: 'nap', name: 'Chợp Mắt', img: 'assets/ui/daily/tiles/chop-mat.jpg' },
    { id: 'idle', name: 'Ca Trực', img: 'assets/ui/daily/tiles/ca-truc.jpg' },
    { id: 'quest', name: 'Việc Vặt', img: 'assets/ui/daily/tiles/viec-vat.jpg' },
    { id: 'week', name: 'Việc Tuần', img: 'assets/ui/daily/tiles/viec-tuan.jpg' },
    { id: 'journal', name: 'Nhật Ký', img: 'assets/ui/daily/tiles/nhat-ky.jpg' }
  ];

  const ensureCity = root => {
    if (!root) return;
    root.classList.add('hv-city');
    let city = root.querySelector('#hvDailyCity');
    if (!city) {
      city = document.createElement('div');
      city.id = 'hvDailyCity';
      city.innerHTML = TILES.map(t =>
        `<button type="button" class="hv-dtile" data-dcity="${t.id}"><img src="${t.img}" alt=""><b>${t.name}</b></button>`
      ).join('');
      root.append(city);
      city.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-dcity]');
        if (!btn) return;
        root.dataset.dcity = btn.getAttribute('data-dcity');
        root.classList.add('is-tile-open');
      });
      root.addEventListener('click', ev => {
        if (!root.classList.contains('is-tile-open')) return;
        if (!ev.target.closest('[data-daily-back]')) return;
        ev.stopPropagation();
        root.classList.remove('is-tile-open');
        root.dataset.dcity = '';
      }, true);
    }
  };

  const syncOpen = name => {
    const panel = hoist();
    if (!panel) return;
    const { root, scrollTop } = panel;
    const open = name === 'daily';
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('daily-3d-active', open);
    if (open) {
      if (!root.classList.contains('hv-dream-log')) ensureCity(root);
      if (scrollTop !== null) root.scrollTop = scrollTop;
    }
  };

  const baseShowScreen = showScreen;
  showScreen = function showScreenWithDaily3d(name) {
    baseShowScreen(name);
    syncOpen(ST.screen);
  };

  if (typeof renderDaily === 'function') {
    const baseRender = renderDaily;
    renderDaily = function renderDailyWith3d() {
      baseRender.apply(this, arguments);
      syncOpen(typeof ST === 'object' ? ST.screen : 'daily');
    };
  }

  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();
