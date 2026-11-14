// Le Hoi mau B: dat chu trang thai len tung bang-ron (khung/minh hoa la asset GPT, khong ve lai).
(() => {
  if (typeof document === 'undefined') return;
  const fmt = n => Number(n || 0).toLocaleString('vi-VN');
  const state = () => {
    const out = {};
    try {
      const hd = (typeof P === 'object' && P.hoadang) || {};
      const per = typeof HOADANG_PER_DAY === 'number' ? HOADANG_PER_DAY : 3;
      out.lamp = `Hôm nay ${Math.min(hd.count || 0, per)}/${per} đèn · ${fmt(hd.marks)} Lễ Ấn`;
    } catch (_) { out.lamp = ''; }
    try {
      const bb = (typeof P === 'object' && P.bachBao) || {};
      const left = bb.spinLeft != null ? bb.spinLeft : (bb.spinsLeft != null ? bb.spinsLeft : null);
      out.wheel = left != null ? `Còn ${left} lượt quay · ${fmt(bb.pts)} điểm` : `${fmt(bb.pts)} điểm tích luỹ`;
    } catch (_) { out.wheel = ''; }
    try {
      const bb = (typeof P === 'object' && P.bachBao) || {};
      out.chest = `Rương Báu ×${bb.chests || 0}${bb.supreme ? ` · Chí Bảo ×${bb.supreme}` : ''}`;
    } catch (_) { out.chest = ''; }
    return out;
  };

  function paint() {
    const city = document.querySelector('#hvFestCity');
    if (!city) return;
    const st = state();
    city.querySelectorAll('.hv-ftile[data-fcity]').forEach(tile => {
      const id = tile.getAttribute('data-fcity');
      if (!tile.querySelector('small')) {
        const s = document.createElement('small');
        tile.append(s);
        const r = document.createElement('i');
        r.className = 'hv-fest-ribbon';
        tile.append(r);
      }
      const small = tile.querySelector('small');
      const ribbon = tile.querySelector('.hv-fest-ribbon');
      if (small && st[id]) small.textContent = st[id];
      if (ribbon) ribbon.textContent = id === 'lamp' ? 'Đang mở' : id === 'wheel' ? 'Hôm nay' : 'Sẵn sàng';
    });
  }

  const baseShow = window.showScreen;
  if (typeof baseShow === 'function') {
    window.showScreen = function showScreenFestivalInk(n) {
      baseShow.apply(this, arguments);
      if (typeof ST === 'object' && ST.screen === 'festival') setTimeout(paint, 60);
    };
  }
  document.addEventListener('click', ev => {
    if (!ev.target.closest('#hvFestivalRoot')) return;
    setTimeout(paint, 80);
  }, true);
  setTimeout(paint, 400);
  window.HV_FEST_INK = { paint };
})();
