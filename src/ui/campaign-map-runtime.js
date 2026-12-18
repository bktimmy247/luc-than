// Chiến Dịch · Giang Hồ Đồ (owner chọn Mẫu B 09/11).
// Nền tranh 941×1672 đã bỏ dấu chương và đường chấm cũ. Nút vẽ theo toạ độ
// chuẩn hoá từ artwork. Chọn ấn chỉ đổi thông tin bản đồ.
// "Vào ải" mở màn treo máy của chương đã chọn; "Truyện" chỉ đọc lời dẫn.
(() => {
  if (typeof document === 'undefined' || !document.body) return;

  // Toạ độ tâm 6 ấn sáp trên cuộn (% theo ảnh), theo thứ tự chương 1→6.
  const NODES = [
    [16.0, 63.2], [23.7, 50.7], [32.9, 41.3], [61.5, 44.0], [76.3, 31.3], [80.4, 25.9]
  ];
  const ROUTE = 'M16 63.2 C13 58 20 55 23.7 50.7 S28 41.5 32.9 41.3 C45 39.4 54 49 61.5 44 C69 39 70 34 76.3 31.3 Q79 29.6 80.4 25.9';
  let open = false;
  let selected = null;
  const rippleTimers = new Map();

  function unlocked() {
    const value = typeof P === 'object' && P ? P.unlockedChapters : null;
    const count = Math.max(1, Math.min(NODES.length, Math.floor(Number(value) || 1)));
    return new Set(Array.isArray(value) ? value : Array.from({ length: count }, (_, i) => i));
  }
  function clearedChapters() {
    return typeof P === 'object' && Array.isArray(P?.clearedChapters) ? P.clearedChapters : [];
  }
  function defaultChapter(available) {
    const options = chapters().map((_, index) => index).filter(index => available.has(index));
    // Legacy saves without clear history previously opened the highest unlocked seal.
    const hasClearHistory = typeof P === 'object' && Array.isArray(P?.clearedChapters);
    const active = hasClearHistory ? options.find(index => !clearedChapters().includes(index)) : null;
    return active ?? options.at(-1) ?? (chapters()[0] ? 0 : null);
  }
  function hasChapter(index) {
    return Number.isInteger(index) && index >= 0 && index < NODES.length && !!chapters()[index];
  }
  function canEnter(index, available = unlocked()) {
    return hasChapter(index) && available.has(index);
  }
  function chapterLabel(index, available) {
    return index === null ? 'Chưa có chương mở'
      : 'Chương ' + (index + 1) + '/6' + (canEnter(index, available) ? '' : ' · Chưa mở');
  }
  function chapterDescription(index, available) {
    const ch = chapters()[index];
    if (!ch) return '';
    if (!canEnter(index, available)) return index > 0
      ? 'Hoàn thành Chương ' + index + ' để mở.'
      : 'Chương này chưa mở.';
    return ch.desc || '';
  }
  function chapters() {
    return (typeof DATA === 'object' && Array.isArray(DATA.chapters)) ? DATA.chapters : [];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function render(root) {
    const chs = chapters();
    const available = unlocked();
    const cur = defaultChapter(available);
    if (!hasChapter(selected)) selected = cur;
    const enterable = canEnter(selected, available);
    const ch = chs[selected] || { name: '', desc: '' };
    const gold = (typeof P === 'object' && P) ? (P.gold || 0) : 0;
    const cleared = clearedChapters();
    const swept = typeof sweepRun === 'function' && cleared.length ? Math.max.apply(null, cleared) : -1;
    const fmt = n => (typeof fmtNum === 'function' ? fmtNum(n) : Number(n).toLocaleString('vi-VN'));
    root.innerHTML = `
      <div class="hvcm-stage has-clean-map">
        <div class="hvcm-atmosphere" aria-hidden="true"><i></i><i></i><i></i></div>
        <svg class="hvcm-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${ROUTE}" vector-effect="non-scaling-stroke"/></svg>
        <div class="hvcm-ripple-layer" aria-hidden="true"></div>
        <button type="button" class="hvcm-back" data-cm-back aria-label="Về Thành Chính"></button>
        <span class="hvcm-plaque">Giang Hồ Đồ</span>
        <span class="hvcm-gold"><b>${fmt(gold)}</b></span>
        ${NODES.map(([x, y], i) => {
          const enabled = canEnter(i, available);
          const state = !enabled ? 'is-lock' : i === cur ? 'is-now' : cleared.includes(i) ? 'is-done' : 'is-open';
          const c = chs[i] || {};
          return `<button type="button" class="hvcm-node ${state}" style="left:${x}%;top:${y}%" data-cm-ch="${i}" ${hasChapter(i) ? '' : 'disabled'} aria-pressed="${i === selected}" aria-label="Chương ${i + 1}: ${esc(c.name)}"><span>${i + 1}</span></button>`;
        }).join('')}
        <section class="hvcm-info" aria-live="polite" aria-atomic="true">
          <small>${chapterLabel(selected, available)}</small>
          <b>${esc(ch.name)}</b>
          <p>${esc(chapterDescription(selected, available))}</p>
        </section>
        ${swept >= 0 ? `<button type="button" class="hvcm-sweep" data-cm-sweep>Càn Quét Ch.${swept + 1} ×3 · 18⚡</button>` : ''}
        <button type="button" class="hvcm-go" data-cm-go ${enterable ? '' : 'disabled'}><span>Vào ải</span></button>
        <button type="button" class="hvcm-story" data-cm-story ${enterable ? '' : 'disabled'}><span>Truyện</span></button>
      </div>
      <dialog class="hvcm-story-dialog" aria-labelledby="hvcmStoryTitle">
        <button type="button" class="hvcm-story-close" data-cm-story-close aria-label="Đóng truyện">×</button>
        <small>TRUYỆN MỞ ĐẦU</small>
        <h2 id="hvcmStoryTitle"></h2>
        <div data-cm-story-lines></div>
      </dialog>`;
  }

  function selectNode(root, index) {
    if (!hasChapter(index)) return;
    selected = index;
    const ch = chapters()[index];
    for (const node of root.querySelectorAll('[data-cm-ch]')) {
      node.setAttribute('aria-pressed', String(Number(node.dataset.cmCh) === index));
    }
    const available = unlocked();
    const disabled = !canEnter(index, available);
    root.querySelector('[data-cm-go]').disabled = disabled;
    root.querySelector('[data-cm-story]').disabled = disabled;
    root.querySelector('.hvcm-info small').textContent = chapterLabel(index, available);
    root.querySelector('.hvcm-info b').textContent = ch.name || ch.title || '';
    root.querySelector('.hvcm-info p').textContent = chapterDescription(index, available);
  }

  function showStory(root) {
    if (!canEnter(selected)) return;
    const ch = chapters()[selected];
    const story = root.querySelector('.hvcm-story-dialog');
    if (story.open) return;
    const title = story.querySelector('h2');
    const body = story.querySelector('[data-cm-story-lines]');
    title.textContent = ch.title || ch.name || 'Chương ' + (selected + 1);
    body.replaceChildren();
    // Reuse the real opening dialogue, never call the stateful story engine:
    // a scene can unlock a hero, start combat, or change campaign progress.
    const seen = new Set();
    let id = ch.first;
    while (id && !seen.has(id) && seen.size < 16) {
      const frame = typeof SCENES === 'object' ? SCENES?.[id] : null;
      if (!frame || (frame.type && frame.type !== 'dialogue') || typeof frame.text !== 'string') break;
      seen.add(id);
      const line = document.createElement('p');
      line.textContent = frame.text;
      body.append(line);
      id = frame.next;
    }
    if (!seen.size) {
      const line = document.createElement('p');
      line.textContent = ch.desc || 'Chưa có lời dẫn cho chương này.';
      body.append(line);
    }
    story.showModal();
  }

  function removeRipple(el) {
    clearTimeout(rippleTimers.get(el));
    rippleTimers.delete(el);
    el.remove();
  }
  function clearRipples() {
    for (const el of rippleTimers.keys()) removeRipple(el);
  }
  function rippleAt(root, ev) {
    if (!open || ev.button !== 0 || ev.isPrimary === false ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const layer = root.querySelector('.hvcm-ripple-layer');
    const stage = layer.parentElement;
    const button = ev.target.closest('button');
    // Nodes belong to the map. Back, chapter card, sliders and actions do not.
    if (ev.target !== stage && (!button?.hasAttribute('data-cm-ch') || button.disabled)) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (ev.clientX - rect.left) / rect.width;
    const y = (ev.clientY - rect.top) / rect.height;
    if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
    while (rippleTimers.size >= 3) removeRipple(rippleTimers.keys().next().value);
    const el = document.createElement('i');
    el.className = 'hvcm-ripple';
    el.style.left = (x * 100) + '%';
    el.style.top = (y * 100) + '%';
    layer.append(el);
    el.addEventListener('animationend', event => {
      if (event.pseudoElement === '::after') removeRipple(el);
    });
    rippleTimers.set(el, setTimeout(() => removeRipple(el), 740));
  }

  function close() {
    const root = document.getElementById('hvCampMap');
    if (root) {
      const story = root.querySelector('.hvcm-story-dialog');
      if (story?.open) story.close();
      root.hidden = true;
    }
    clearRipples();
    open = false;
  }

  function show() {
    let root = document.getElementById('hvCampMap');
    if (!root) {
      root = document.createElement('section');
      root.id = 'hvCampMap';
      root.setAttribute('aria-label', 'Giang Hồ Đồ');
      document.body.append(root);
      root.addEventListener('pointerdown', ev => rippleAt(root, ev), { passive: true });
      root.addEventListener('click', ev => {
        const t = ev.target.closest('button');
        if (!t || t.disabled) return;
        if (t.hasAttribute('data-cm-back')) { close(); if (typeof navTo === 'function') navTo('hub'); return; }
        if (t.hasAttribute('data-cm-story-close')) { root.querySelector('.hvcm-story-dialog').close(); return; }
        if (t.hasAttribute('data-cm-go')) {
          if (canEnter(selected) && window.HonVietCampaignScene?.selectChapter?.(selected)) close();
          return;
        }
        if (t.hasAttribute('data-cm-story')) { showStory(root); return; }
        if (t.hasAttribute('data-cm-sweep')) {
          // Càn Quét: đánh lại chương cao nhất đã vượt, 3 lượt, 6⚡ mỗi lượt. Lần đầu tặng Chó Đốm.
          if (typeof refreshStamina === 'function') refreshStamina();
          const r = sweepRun(3);
          if (typeof toast === 'function') {
            toast(r && r.ok
              ? 'Càn Quét Chương ' + r.ch + ' ×' + r.runs + ': +🪙 ' + r.gold + (r.shards ? ' · +' + r.shards + ' mảnh' : '') + (r.gift ? ' · 🐕 Chó Đốm về nhà!' : '')
              : ((r && r.msg) || 'Chưa Càn Quét được.'));
          }
          if (typeof refreshResbar === 'function') refreshResbar();
          clearRipples();
          render(root);
          root.querySelector('[data-cm-sweep]')?.focus();
          return;
        }
        if (t.dataset.cmCh != null) selectNode(root, Number(t.dataset.cmCh));
      });
    }
    if (!open) selected = defaultChapter(unlocked());
    clearRipples();
    render(root);
    root.hidden = false;
    open = true;
  }

  window.HonVietCampMap = Object.freeze({ show, close, isOpen: () => open });

  if (typeof showScreen === 'function') {
    const base = showScreen;
    showScreen = function showScreenWithCampMap(name) {
      const r = base.apply(this, arguments);
      if (name === 'campaign') show();
      else close();
      return r;
    };
  }
})();
