(() => {
  if (typeof document === 'undefined' || !document.body) return;
  const body = document.getElementById('mailBody');
  if (!body || document.getElementById('hvMailRoot')) return;

  const root = document.createElement('section');
  root.id = 'hvMailRoot';
  root.setAttribute('aria-labelledby', 'hvMailTitle');
  root.innerHTML = `<div class="hv-mail-frame">
    <header class="hv-mail-top"><button type="button" class="hv-mail-back" data-mail-close aria-label="Về Thành Chính"><span aria-hidden="true">‹</span></button><h2 id="hvMailTitle">Hòm thư</h2></header>
    <div class="hv-mail-stage"></div>
  </div>`;
  root.querySelector('.hv-mail-stage').append(body);
  document.body.append(root);

  // Thư Niêm Sáp: the presentation does not own any reward writes.
  const ui = { tab: null, sel: null, scroll: { gift: 0, sys: 0 } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ago = t => {
    if (!t) return '';
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'Vừa xong';
    if (m < 60) return m + ' phút trước';
    const h = Math.round(m / 60);
    if (h < 24) return h + ' giờ trước';
    return Math.round(h / 24) + ' ngày trước';
  };
  const ENV = '<svg viewBox="0 0 44 32" aria-hidden="true"><rect x="1" y="1" width="42" height="30" rx="3" fill="#f3e3bf" stroke="#a7834a"/><path d="M1.5 2.5 22 18 42.5 2.5" fill="none" stroke="#a7834a" stroke-width="1.6"/><circle cx="22" cy="17" r="6.2" fill="#8e1d14" stroke="#5a0f08"/><circle cx="22" cy="17" r="3.2" fill="none" stroke="#e08a6a" stroke-width="1"/></svg>';
  const heroName = id => {
    try { const h = DATA.heroes[id]; return (h && (h.name || h.n)) || id; } catch (_) { return id; }
  };
  function shardTier(id) {
    const raw = String(DATA?.heroes?.[id]?.rarity || '').toLowerCase();
    const tier = raw === 'sr' ? 'ss' : raw;
    if (!['ssr', 'ss', 's', 'a', 'b'].includes(tier)) return { cls: 't-mat', label: '', art: null };
    const label = typeof heroTierLabel === 'function' ? heroTierLabel(tier) : (tier === 'ss' ? 'SR' : tier.toUpperCase());
    const portrait = typeof characterAsset === 'function' ? characterAsset(id, 'icon') : null;
    const category = tier === 'ssr' ? 'assets/ui/festival/bbr/sh_ssr.png' : tier === 'ss' ? 'assets/ui/festival/bbr/sh_ss.png' : null;
    return { cls: 't-' + tier, label, art: portrait || category };
  }

  const items = rw => {
    if (!rw) return [];
    const out = [];
    if (rw.gold) out.push({ img: 'assets/items/materials/gold.png', n: rw.gold, label: 'Vàng', r: 'r-gold' });
    if (rw.gems) out.push({ img: 'assets/ui/festival/bbr/gems.png', n: rw.gems, label: 'Ngọc', r: 'r-blue' });
    if (rw.tinh) out.push({ img: 'assets/items/materials/tinh-luc.png', n: rw.tinh, label: 'Tinh Lực', r: 'r-blue' });
    if (rw.hoat) out.push({ img: 'assets/items/materials/hoat-luc.png', n: rw.hoat, label: 'Hoạt Lực', r: 'r-green' });
    if (rw.shards && rw.shardHero) {
      const shown = shardTier(rw.shardHero);
      const frame = { 't-ssr': 'r-gold', 't-ss': 'r-purple', 't-s': 'r-blue', 't-a': 'r-green' }[shown.cls] || '';
      out.push({ img: shown.art, n: rw.shards, label: 'Mảnh ' + heroName(rw.shardHero) + (shown.label ? ' · ' + shown.label : ''), r: frame });
    }
    return out;
  };
  // Legacy saves keep their original letter and receipt. Only the built-in
  // welcome letter (reserved id/timestamp and original copy) gets new display text.
  function mailStoryCopy(letter) {
    if (letter.id === 1 && letter.t === 0 && letter.from === 'Giang Hồ' &&
        letter.title === 'Chào mừng Kẻ Mất Ngủ mới' &&
        letter.body === 'Thành phố ngủ mãi cần một người còn thức. Quà nhập môn gửi kèm — nhận rồi đi cứu giấc ngủ nào.') {
      return { title: 'Quà nhập môn Giang Hồ',
        body: 'Bé An vừa rời nhà đi tìm Ba. Giang Hồ gửi chút lộ phí cho chuyến đi. Hẹn gặp ở Trấn Đình Làng!' };
    }
    return letter;
  }
  function draw({ focus } = {}) {
    const all = (typeof P === 'object' && P && P.mail) || [];
    const gift = all.filter(m => m.reward);
    const sys = all.filter(m => !m.reward);
    if (!ui.tab) ui.tab = gift.length ? 'gift' : 'sys';
    const list = ui.tab === 'gift' ? gift : sys;
    if (!list.some(m => m.id === ui.sel)) ui.sel = list.length ? list[0].id : null;
    const sel = list.find(m => m.id === ui.sel) || null;
    if (sel && !sel.read) sel.read = true;
    const openGifts = gift.filter(m => !m.claimed);
    const sysNew = sys.filter(m => !m.read).length;

    const rows = list.map(m => {
      const pending = m.reward && !m.claimed;
      const {title} = mailStoryCopy(m);
      return `<button type="button" class="mx-row${m.id === ui.sel ? ' on' : ''}" data-mail="${esc(m.id)}" aria-pressed="${m.id === ui.sel}" aria-controls="hvMailReader">
        <span class="mx-env">${ENV}${pending || !m.read ? '<span class="mx-unread"></span>' : ''}</span>
        <span class="mx-tx"><span class="mx-t">${esc(title)}</span><span class="mx-f"><span>${esc(m.from)}</span><span>${esc(ago(m.t))}</span></span></span>
        ${m.reward ? `<small class="mx-row-state">${m.claimed ? 'Đã nhận' : 'Có quà'}</small>` : ''}
      </button>`;
    }).join('');

    let reader = '', action = '';
    if (sel) {
      const its = items(sel.reward);
      const copy = mailStoryCopy(sel);
      const slots = its.map(it => `<span class="mx-slot ${it.r}">
        ${it.img ? `<img src="${esc(it.img)}" width="54" height="54" alt="" decoding="async">` : '<span aria-hidden="true">◆</span>'}
        <strong>×${Number(it.n).toLocaleString('vi-VN')}</strong><span>${esc(it.label)}</span>
      </span>`).join('');
      reader = `<article id="hvMailReader" class="mx-read" aria-labelledby="hvMailLetterTitle">
        <h3 id="hvMailLetterTitle" class="mx-dt">${esc(copy.title)}</h3><div class="mx-rule" aria-hidden="true">◆</div>
        <div class="mx-from">Từ: ${esc(sel.from)}</div><div class="mx-db">${esc(copy.body)}</div>
        ${slots ? `<div class="mx-slots" aria-label="Quà đính kèm">${slots}</div>` : ''}
      </article>`;
      action = !sel.reward ? '' : sel.claimed
        ? '<span class="mx-claimed" role="status">Đã nhận quà</span>'
        : `<button type="button" class="mx-btn one" data-claim="${esc(sel.id)}">Nhận quà</button>`;
    }
    const badge = count => count ? `<i>${count}</i>` : '';
    body.innerHTML = `<div class="mx-tabs" role="group" aria-label="Loại thư">
      <button type="button" class="mx-tab" data-tab="sys" aria-pressed="${ui.tab === 'sys'}">Thư hệ thống${badge(sysNew)}</button>
      <button type="button" class="mx-tab" data-tab="gift" aria-pressed="${ui.tab === 'gift'}">Thư quà${badge(openGifts.length)}</button>
      </div><div class="mx-list" role="region" aria-label="Danh sách thư" tabindex="0">${rows || '<p class="mx-empty">Chưa có thư nào.</p>'}</div>
      ${reader}${action || (ui.tab === 'gift' && openGifts.length > 1) ? `<footer class="mx-actions">${action}
      ${ui.tab === 'gift' && openGifts.length > 1 ? '<button type="button" class="mx-btn all" data-claim-all>Nhận tất cả</button>' : ''}</footer>` : ''}`;
    const scroll = body.querySelector('.mx-list');
    scroll.scrollTop = ui.scroll[ui.tab];
    if (focus === 'tab') body.querySelector(`[data-tab="${ui.tab}"]`)?.focus({ preventScroll: true });
    if (focus === 'row' || focus === 'claim') {
      const target = focus === 'claim' ? body.querySelector('[data-claim], [data-claim-all]') : null;
      (target || body.querySelector('.mx-row.on'))?.focus({ preventScroll: true });
    }
  }

  body.addEventListener('click', ev => {
    const t = ev.target.closest('[data-tab],[data-mail],[data-claim],[data-claim-all]');
    if (!t || !body.contains(t)) return;
    ui.scroll[ui.tab] = body.querySelector('.mx-list')?.scrollTop || 0;
    if (t.dataset.tab) { ui.tab = t.dataset.tab; ui.sel = null; draw({ focus: 'tab' }); return; }
    if (t.dataset.mail) { ui.sel = +t.dataset.mail; draw({ focus: 'row' }); return; }
    if (t.dataset.claim) {
      if (typeof claimMail === 'function' && claimMail(+t.dataset.claim)) {
        if (typeof toast === 'function') toast('Đã nhận quà thư.');
      }
      draw({ focus: 'claim' }); return;
    }
    if (t.hasAttribute('data-claim-all')) {
      const n = typeof claimAllMail === 'function' ? claimAllMail() : 0;
      if (n && typeof toast === 'function') toast('Nhận ' + n + ' thư.');
      draw({ focus: 'claim' });
    }
  });

  if (typeof renderMail === 'function') {
    renderMail = function renderMailLacquer() { draw(); };
  }

  const syncOpen = name => {
    const open = name === 'mail';
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('mail-hall-active', open);
    if (open) draw();
  };

  const baseShowScreen = showScreen;
  showScreen = function showScreenWithMailHall(name) {
    baseShowScreen(name);
    syncOpen(ST.screen);
  };

  root.querySelector('[data-mail-close]').addEventListener('click', () => navTo('hub'));
  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();
