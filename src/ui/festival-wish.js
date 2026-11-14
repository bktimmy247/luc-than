// Owner 2026-11-14 (mẫu 3): tranh cuộn Tướng Tâm Nguyện trong màn Hoa Đăng + nút trong chi tiết tướng.
// Khung, ấn, nút là asset GPT (assets/ui/festival/wish/*), chỉ đặt chữ/ảnh tướng lên trên.
(() => {
  if (typeof document === 'undefined') return;
  const A = 'assets/ui/festival/wish/';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const owned = () => Object.keys(DATA.heroes).filter(id => P.heroes[id] && P.heroes[id].owned);
  const stars = id => (typeof heroStars === 'function' ? heroStars(id) : 1);
  const art = id => (typeof characterAsset === 'function' && (characterAsset(id, 'avatar') || characterAsset(id, 'card') || characterAsset(id, 'icon'))) || '';
  const current = () => (typeof freeShardTarget === 'function' ? freeShardTarget() : P.wishHero);

  const initials = name => String(name || '?').split(/\s+|—/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  function scrollKey() { const id = current(); return [id, P.wishHero || '', id ? stars(id) : 0, id ? (P.shards[id] || 0) : 0].join('|'); }
  function scrollHtml() {
    const id = current();
    const h = id && DATA.heroes[id];
    const img = id ? art(id) : '';
    const shards = id ? (P.shards[id] || 0) : 0;
    const chosen = P.wishHero && P.wishHero === id;
    return `<div class="hv-wish" data-wish-root data-wish-key="${esc(scrollKey())}">
      <div class="hv-wish-scroll">
        <img class="hv-wish-frame" src="${A}scroll.webp" alt="">
        <div class="hv-wish-paper">
          ${img ? `<img class="hv-wish-hero" src="${esc(img)}" alt="${esc(h && h.name)}">` : (h ? `<span class="hv-wish-ink">${esc(initials(h.name))}</span>` : '')}
          <img class="hv-wish-seal" src="${A}seal.webp" alt="Tâm Nguyện">
          <div class="hv-wish-name">${esc(h ? h.name : 'Chưa chọn')}</div>
          <div class="hv-wish-sub">${h ? `${stars(id)}/6 sao · ${shards} mảnh` : ''}${h && !chosen ? '<br>(tạm chọn)' : ''}</div>
        </div>
      </div>
      <button type="button" class="hv-wish-btn" data-wish-open aria-label="Đổi tướng"><img src="${A}btn-doi.webp" alt="Đổi tướng"></button>
    </div>`;
  }

  function pickerHtml() {
    const list = owned().sort((a, b) => stars(a) - stars(b));
    const tiles = list.map(id => {
      const max = stars(id) >= 6;
      return `<button type="button" class="hv-wish-tile${P.wishHero === id ? ' is-on' : ''}" data-wish-pick="${esc(id)}" ${max ? 'disabled' : ''}>
        ${art(id) ? `<span class="hv-wish-tile-art" style="background-image:url('${esc(art(id))}')"></span>` : `<span class="hv-wish-tile-art hv-wish-ink">${esc(initials(DATA.heroes[id].name))}</span>`}
        <b>${esc(DATA.heroes[id].name)}</b><small>${max ? 'Đủ 6 sao' : stars(id) + '/6 sao · ' + (P.shards[id] || 0) + ' mảnh'}</small></button>`;
    }).join('');
    return `<div class="hv-wish-modal" data-wish-modal><div class="hv-wish-sheet">
      <img class="hv-wish-sheet-seal" src="${A}seal.webp" alt="Tâm Nguyện">
      <div class="hv-wish-grid">${tiles || '<p>Chưa có tướng nào.</p>'}</div>
      <button type="button" class="hv-wish-close" data-wish-close aria-label="Đóng">✕</button>
    </div></div>`;
  }

  function mount() {
    watch();
    const root = (document.getElementById('hvFestivalRoot') || document.getElementById('festivalBody'));
    if (!root || typeof DATA !== 'object' || typeof P !== 'object') return;
    // Màn Lễ Hội mới: Hoa Đăng là panel .hv-fest-panel khi mở ô "lamp"; chưa mở thì không gắn.
    const host = root.querySelector('.hv-fest-panel');
    const want = host ? scrollKey() : '';
    root.querySelectorAll('[data-wish-root]').forEach(n => { if (!host || n.parentElement !== host || n.dataset.wishKey !== want) n.remove(); });
    if (!host || host.querySelector('[data-wish-root]')) return;
    host.classList.add('hv-wish-host');
    host.insertAdjacentHTML('beforeend', scrollHtml());
    const ob = host.querySelector('[data-wish-open]');
    if (ob) ob.addEventListener('click', ev => { ev.stopPropagation(); openPicker(); });
  }
  function openPicker() { closePicker(); document.body.insertAdjacentHTML('beforeend', pickerHtml()); }
  function closePicker() { document.querySelectorAll('[data-wish-modal]').forEach(n => n.remove()); }

  document.addEventListener('click', ev => {
    const t = ev.target;
    if (t.closest('[data-fcity]')) { setTimeout(mount, 0); return; }
    if (t.closest('[data-wish-open]')) { openPicker(); return; }
    if (t.closest('[data-wish-close]') || t.matches('[data-wish-modal]')) { closePicker(); return; }
    const pick = t.closest('[data-wish-pick]');
    if (pick && typeof setWishHero === 'function') {
      if (setWishHero(pick.dataset.wishPick)) {
        closePicker();
        if (typeof toast === 'function') toast('Tâm Nguyện: ' + DATA.heroes[pick.dataset.wishPick].name);
        mount(); paintDetail();
      }
      return;
    }
    const det = t.closest('[data-wish-set]');
    if (det && typeof setWishHero === 'function' && setWishHero(det.dataset.wishSet)) {
      if (typeof toast === 'function') toast('Tâm Nguyện: ' + DATA.heroes[det.dataset.wishSet].name);
      paintDetail();
    }
  });

  // Chi tiết tướng: ấn Tâm Nguyện đóng lên khung chân dung; bấm để đặt.
  let detailId = null;
  function paintDetail() {
    const scr = document.getElementById('heroDetailScreen');
    if (!scr || !detailId) return;
    document.querySelectorAll('[data-wish-set]').forEach(n => n.remove());
    const h = P.heroes[detailId];
    if (!h || !h.owned || stars(detailId) >= 6) return;
    const on = P.wishHero === detailId;
    document.body.insertAdjacentHTML('beforeend', `<button type="button" class="hv-wish-stamp${on ? ' is-on' : ''}" data-wish-set="${detailId}" title="${on ? 'Đang là Tâm Nguyện' : 'Đặt làm Tâm Nguyện'}"><img src="${A}seal.webp" alt="Tâm Nguyện"></button>`);
  }

  const wrap = (name, after) => {
    const base = window[name];
    if (typeof base !== 'function') return;
    window[name] = function () { const r = base.apply(this, arguments); try { after.apply(this, arguments); } catch (_) {} return r; };
  };
  wrap('renderFestival', mount);
  function watch() {
    const body = (document.getElementById('hvFestivalRoot') || document.getElementById('festivalBody'));
    if (!body || body.__hvWishObs) return;
    body.__hvWishObs = new MutationObserver(() => { if (!body.querySelector('.hv-fest-panel [data-wish-root]')) mount(); });
    body.__hvWishObs.observe(body, { childList: true, subtree: true });
  };
  watch(); document.addEventListener('DOMContentLoaded', watch);
  wrap('showScreen', name => { if (name !== 'heroDetail') document.querySelectorAll('[data-wish-set]').forEach(n => n.remove()); });
  wrap('renderHeroDetail', id => { detailId = id; paintDetail(); });
  window.HonVietWish = { mount, openPicker, paintDetail };
})();
