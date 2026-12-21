/* Owner 2026-11-04: man Goi Mong dung concept te dan (UI trong phim mo dau v56).
   Giu nguyen logic/DOM cu cua summon-runtime (an di), lop nay doc du lieu that tu DOM cu va bam lai nut cu. */
(() => {
  if (typeof document === 'undefined') return;
  const $ = (r, s) => r.querySelector(s);
  const txt = (r, s) => ($(r, s)?.textContent || '').trim();
  const num = s => (String(s).match(/[\d.,]+/) || [''])[0];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cost = n => {
    try { if (typeof GACHA === 'object' && GACHA) return n === 1 ? GACHA.cost1 : GACHA.cost10; } catch (_) {}
    try { return n === 1 ? GACHA_COST1 : GACHA_COST10; } catch (_) { return ''; }
  };

  function build(body) {
    const old = body; // DOM cu cua renderLacquer
    const locked = !!$(old, '[data-summon-lock]');
    const freeBtn = $(old, '[data-summon-pull="free"]');
    const starterBtn = $(old, '[data-summon-pull="starter"]');
    const starterNote = txt(old, '[data-summon-starter-note]');
    const freeTxt = txt(old, '[data-summon-free]');
    const wait = ($(old, '[data-summon-free] b')?.textContent || '').trim();
    const gems = num(txt(old, '[data-summon-gems]')) || '0';
    const spark = (txt(old, '[data-summon-spark]').match(/\d+\s*\/\s*\d+/) || ['0/0'])[0].replace(/\s/g, '');
    const pity = txt(old, '[data-summon-pity]') || '0';
    const pct = ($(old, '.hv-sum-meter u')?.style.width) || '0%';
    const rates = txt(old, '.hv-sum-meter small') || 'SSR 3% · SR 9% · S 18% · Mảnh SSR 70%';
    const [sNow, sNeed] = spark.split('/').map(Number);
    const sparkReady = sNeed > 0 && sNow >= sNeed;

    const box = document.createElement('div');
    box.className = 'hva';
    box.innerHTML = `<div class="hva-panel">
        <button class="hva-hit hva-close" type="button" aria-label="Về Thành Chính"></button>
        <div class="hva-plq hva-pity" title="Bảo hiểm SSR">SSR sau ${esc(pity)}</div>
        <div class="hva-plq hva-gems" title="Ngọc">${esc(gems)}</div>
        <button class="hva-hit hva-box b1 ${freeBtn && !locked ? 'ready' : ''}" type="button" aria-label="Lượt miễn phí"><em>${freeBtn ? 'Miễn phí' : esc(wait || 'Đã nhận')}</em></button>
        <button class="hva-hit hva-box b2" type="button" aria-label="Tỉ lệ"><em>Tỉ lệ</em></button>
        <button class="hva-hit hva-box b3 ${sparkReady ? 'ready' : ''}" type="button" aria-label="Hồi Ức Tuyển Chọn"><em>Hồi Ức ${esc(spark)}</em></button>
        ${locked ? '<div class="hva-lock">Chiêu Mộ tạm khóa: danh sách tướng chưa khớp cấu hình triệu hồi.</div>' : ''}
        <button class="hva-hit hva-btn hva-x1 ${freeBtn ? 'free' : ''}" type="button" data-hva-pull="${freeBtn ? 'free' : '1'}" ${locked ? 'disabled' : ''}>
          ${freeBtn ? 'MIỄN PHÍ x1<small>Lượt miễn phí hôm nay</small>' : `TRIỆU HỒI x1<small>💎 ${esc(cost(1))}</small>`}</button>
        <button class="hva-hit hva-btn hva-x10 ${starterBtn ? 'free' : ''}" type="button" data-hva-pull="${starterBtn ? 'starter' : '10'}" ${starterNote ? 'aria-describedby="hvaStarterNote"' : ''} ${locked ? 'disabled' : ''}>${starterBtn ? '×10<small>Quà tân thủ</small>' : `x10<small>💎 ${esc(cost(10))}</small>`}</button>
        ${starterBtn && starterNote ? `<div class="hva-starter-note" id="hvaStarterNote">${esc(starterNote)}</div>` : ''}
        <div class="hva-rates">Tỉ lệ: ${esc(rates)}</div>
        <div class="hva-paper">
          <div class="hva-meter"><span>Còn <b>${esc(pity)}</b> lượt nữa chắc chắn SSR</span><i><u style="width:${esc(pct)}"></u></i></div>
          <div class="hva-note">Mỗi lượt tích 1 Hồi Ức · đủ ${esc(sNeed || 120)} được tự chọn 1 SSR. Tướng trùng đổi thành mảnh hồn và Nội Đan.</div>
        </div>
        <canvas class="hva-fx"></canvas>
      </div>`;
    const click = sel => $(old, sel)?.click();
    $(box, '.hva-close').onclick = () => click('[data-summon-back]');
    box.querySelectorAll('[data-hva-pull]').forEach(b => b.addEventListener('click', () => click(`[data-summon-pull="${b.dataset.hvaPull}"]`)));
    $(box, '.b1').onclick = () => { if (freeBtn && !locked) click('[data-summon-pull="free"]'); else sheet(box, '<h4>Lượt miễn phí</h4><p>' + esc(freeTxt) + '</p>'); };
    $(box, '.b2').onclick = () => sheet(box, `<h4>Tỉ lệ Chiêu Mộ</h4><p><b>${esc(rates)}</b></p><p>Lượt ra Mảnh SSR nhận 5 mảnh của một tướng SSR. Sau ${esc(pity)} lượt nữa bảo đảm ra SSR (có thể trùng).</p>`);
    $(box, '.b3').onclick = () => {
      const picks = [...old.querySelectorAll('[data-summon-pick]')];
      const s = sheet(box, `<h4>Hồi Ức Tuyển Chọn · ${esc(spark)}</h4><p>Đủ ${esc(sNeed || 120)} Hồi Ức thì tự chọn 1 SSR.</p><div class="picks">${
        picks.map(p => `<button type="button" data-id="${esc(p.dataset.summonPick)}" ${p.disabled ? 'disabled' : ''}>${esc(p.textContent.trim())}</button>`).join('')}</div>`);
      s.querySelectorAll('.picks button').forEach(b => b.onclick = () => click(`[data-summon-pick="${b.dataset.id}"]`));
    };
    return box;
  }

  function sheet(box, html) {
    box.querySelector('.hva-sheet')?.remove();
    const s = document.createElement('div');
    s.className = 'hva-sheet';
    s.innerHTML = '<button class="x" type="button" aria-label="Đóng">×</button>' + html;
    s.querySelector('.x').onclick = () => s.remove();
    box.querySelector('.hva-panel').append(s);
    return s;
  }

  // #hvSummonRoot duoc summon-3d-runtime keo len <body> lam lop phu toan man -> gan lop te dan vao chinh no
  function mount() {
    const root = document.getElementById('hvSummonRoot');
    if (!root) return;
    if (root.querySelector(':scope > .hva')) { try { window.HV_SUMMON_FX?.idle(); } catch (_) {} return; }
    root.classList.add('hv-altar');
    root.append(build(root));
    try { window.HV_SUMMON_FX?.idle(); } catch (_) {}
  }

  // te dan tu linh (owner 21/12/2026 lam lai): bon nhip gong/phong/cao trao/du am theo bac, ve bang atlas ve san
  // trong summon-fx.js. Khong con hat tron, vong ve bang code va chop trang toan man nhu ban cu.
  function charge(best) {
    const panel = document.querySelector('#hvSummonRoot .hva-panel');
    const fx = window.HV_SUMMON_FX;
    if (!panel || !fx || !fx.charge) return Promise.resolve();
    return fx.charge(best, panel);
  }

  let pend = 0;
  function boot() {
    new MutationObserver(() => {
      if (pend) return;
      pend = requestAnimationFrame(() => { pend = 0; mount(); });
    }).observe(document.body, { childList: true });
    const sb = document.getElementById('summonBody');
    if (sb) new MutationObserver(() => mount()).observe(sb, { childList: true });
    mount();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.HV_SUMMON_ALTAR = { charge, mount };
})();
