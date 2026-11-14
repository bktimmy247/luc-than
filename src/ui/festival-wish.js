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
  function scrollKey() { const id = current(); const hd = P.hoadang || {}; return [id, P.wishHero || '', id ? stars(id) : 0, id ? (P.shards[id] || 0) : 0, hd.count || 0, hd.theme || '', hd.marks || 0, isPortrait() ? 'p' : 'l'].join('|'); }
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


  // Owner 2026-11-14: màn Hoa Đăng dựng đúng mẫu 3 đã duyệt (nền/nút cắt từ ảnh mẫu GPT), không dùng giao diện cũ.
  const THEMES = [['ankhang', 31.1], ['duyenpho', 42.2], ['khailo', 54.1]];
  const PORTRAIT_SEALS = [['ankhang', 9.3], ['duyenpho', 38.7], ['khailo', 67.3]];
  const isPortrait = () => typeof window !== 'undefined' && window.innerWidth < window.innerHeight * 0.85;
  let lastPortrait = null;
  if (typeof window !== 'undefined') window.addEventListener('resize', () => {
    const now = isPortrait();
    if (now !== lastPortrait) { lastPortrait = now; document.querySelectorAll('[data-hd-ink]').forEach(n => n.remove()); document.querySelectorAll('[data-wish-root]').forEach(n => n.remove()); mount(); }
  });
  function inkHtml() {
    const hd = P.hoadang || {};
    const per = (typeof HOADANG_PER_DAY === 'number' && HOADANG_PER_DAY) || (typeof HOADANG === 'object' && HOADANG.perDay) || 5;
    const used = Math.min(hd.count || 0, per);
    const theme = hd.theme || 'ankhang';
    const marks = hd.marks || 0;
    const next = [3, 7, 12].find(n => n > marks) || 12;
    // Owner 2026-11-14: màn dọc dùng mẫu dọc 2 (cả màn hồ đèn, 3 ấn tròn).
    const portrait = isPortrait();
    const plates = portrait
      ? PORTRAIT_SEALS.map(([id, left]) => `<button type="button" class="hv-hd-theme hv-hd-seal${theme === id ? ' is-on' : ''}" data-hd-theme="${id}" style="left:${left}%" aria-label="${id}"></button>`).join('')
      : THEMES.map(([id, top]) => `<button type="button" class="hv-hd-theme${theme === id ? ' is-on' : ''}" data-hd-theme="${id}" style="top:${top}%" aria-label="${id}"></button>`).join('');
    return `<div class="hv-hd${portrait ? ' is-portrait' : ''}" data-hd-ink>
      <img class="hv-hd-bg" src="${A}${portrait ? 'hoadang-bg-portrait.webp' : 'hoadang-bg.webp'}" alt="">
      <div class="hv-hd-status">Hôm nay <b>${used}/${per}</b> đèn${used === 0 ? ' · đèn đầu miễn phí' : ''} · Lễ Ấn <b>${marks}</b>/${next}</div>
      ${plates}
      <button type="button" class="hv-hd-release" data-hd-release ${used >= per ? 'disabled' : ''} aria-label="Thả Hoa Đăng"></button>
      <div class="hv-hd-wishslot" data-hd-wishslot></div>
    </div>`;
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
    host.classList.add('hv-hd-host');
    host.querySelectorAll('[data-hd-ink]').forEach(n => n.remove());
    host.insertAdjacentHTML('beforeend', inkHtml());
    const slot = host.querySelector('[data-hd-wishslot]');
    (slot || host).insertAdjacentHTML('beforeend', scrollHtml());
    host.querySelectorAll('[data-hd-theme]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      if (typeof setLanternTheme === 'function') setLanternTheme(b.dataset.hdTheme);
      mount();
    }));
    const rel = host.querySelector('[data-hd-release]');
    if (rel) rel.addEventListener('click', ev => {
      ev.stopPropagation();
      if (typeof releaseLantern === 'function') releaseLantern();
      setTimeout(mount, 0);
    });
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
