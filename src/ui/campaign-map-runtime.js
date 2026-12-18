// Chiến Dịch · Giang Hồ Đồ (owner chọn Mẫu B 09/11).
// Như Hành Tẩu / Săn Boss: nút, khung, ấn sáp VẼ SẴN trong ảnh gpt_image
// (assets/ui/campaign/giang-ho-do.webp, 941x1672). Ở đây chỉ đặt chữ + vùng
// bấm trong suốt theo toạ độ % đo trên ảnh. Không đụng logic chinh chiến cũ:
// "Vào ải" đóng bản đồ để lộ màn treo máy; ấn chương mở cốt truyện chương đó.
(() => {
  if (typeof document === 'undefined' || !document.body) return;

  // Toạ độ tâm 6 ấn sáp trên cuộn (% theo ảnh), theo thứ tự chương 1→6.
  const NODES = [
    [16.0, 63.2], [23.7, 50.7], [32.9, 41.3], [61.5, 44.0], [76.3, 31.3], [80.4, 25.9]
  ];
  let open = false;

  function unlocked() {
    const value = typeof P === 'object' && P ? P.unlockedChapters : null;
    if (Array.isArray(value)) {
      return value.reduce((highest, index) => Number.isInteger(index) && index >= 0 && index < NODES.length
        ? Math.max(highest, index + 1) : highest, 1);
    }
    return Math.max(1, Math.min(NODES.length, Number(value) || 1));
  }
  function chapters() {
    return (typeof DATA === 'object' && Array.isArray(DATA.chapters)) ? DATA.chapters : [];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function render(root) {
    const chs = chapters();
    const un = unlocked();
    const cur = Math.min(un, chs.length || 6) - 1;
    const ch = chs[cur] || { name: '', desc: '' };
    const gold = (typeof P === 'object' && P) ? (P.gold || 0) : 0;
    const cleared = (typeof P === 'object' && P && Array.isArray(P.clearedChapters)) ? P.clearedChapters : [];
    const swept = typeof sweepRun === 'function' && cleared.length ? Math.max.apply(null, cleared) : -1;
    const fmt = n => (typeof fmtNum === 'function' ? fmtNum(n) : Number(n).toLocaleString('vi-VN'));
    root.innerHTML = `
      <div class="hvcm-stage">
        <button type="button" class="hvcm-back" data-cm-back aria-label="Về Thành Chính"></button>
        <span class="hvcm-plaque">Giang Hồ Đồ</span>
        <span class="hvcm-gold"><b>${fmt(gold)}</b></span>
        ${NODES.map(([x, y], i) => {
          const state = i < cur ? 'is-done' : i === cur ? 'is-now' : (i < un ? 'is-open' : 'is-lock');
          const c = chs[i] || {};
          return `<button type="button" class="hvcm-node ${state}" style="left:${x}%;top:${y}%" data-cm-ch="${i}" ${i >= un ? 'disabled' : ''} aria-label="Chương ${i + 1}: ${esc(c.name)}"><span>${i + 1}</span></button>`;
        }).join('')}
        <section class="hvcm-info">
          <small>Chương ${cur + 1}/6</small>
          <b>${esc(ch.name)}</b>
          <p>${esc(ch.desc)}</p>
        </section>
        ${swept >= 0 ? `<button type="button" class="hvcm-sweep" data-cm-sweep>Càn Quét Ch.${swept + 1} ×3 · 18⚡</button>` : ''}
        <button type="button" class="hvcm-go" data-cm-go><span>Vào ải</span></button>
        <button type="button" class="hvcm-story" data-cm-story><span>Truyện</span></button>
      </div>`;
  }

  function close() {
    const root = document.getElementById('hvCampMap');
    if (root) root.hidden = true;
    open = false;
  }

  function show() {
    let root = document.getElementById('hvCampMap');
    if (!root) {
      root = document.createElement('section');
      root.id = 'hvCampMap';
      root.setAttribute('aria-label', 'Giang Hồ Đồ');
      document.body.append(root);
      root.addEventListener('click', ev => {
        const t = ev.target.closest('button');
        if (!t || t.disabled) return;
        if (t.hasAttribute('data-cm-back')) { close(); if (typeof navTo === 'function') navTo('hub'); return; }
        if (t.hasAttribute('data-cm-go')) { close(); return; }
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
          render(root);
          return;
        }
        const idx = t.hasAttribute('data-cm-story') ? unlocked() - 1 : (t.dataset.cmCh != null ? Number(t.dataset.cmCh) : -1);
        if (idx >= 0) {
          close();
          if (typeof startChapter === 'function') startChapter(idx);
        }
      });
    }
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
