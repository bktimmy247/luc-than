// Owner 2026-11-28: MỘT khung chi tiết cho toàn bộ roster — Tịch Dao là chuẩn.
//
// Khung của Tịch Dao không phải một bộ số đặt tay: nó là kết quả của (1) canvas cao theo
// --vc-idle-h, rộng auto đúng tỉ lệ gốc của atlas, canh giữa sân khấu, và (2) đáy hình
// (footline) hạ đúng lên đường .vc-power-row. Ở đây ta ĐO hai đại lượng đó từ alpha của
// chính atlas đang vẽ (union bbox qua nhiều khung idle), rồi ghi ra CSS var. Không tướng
// nào còn cỡ cứng riêng (48.2% / 480×440 / idleShiftU khai tay), nên mọi tướng dùng đúng
// một khung; chỉ icon kỹ năng và chỉ số là khác.
(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (globalThis.__HV_IDLE_FIT__) return;
  globalThis.__HV_IDLE_FIT__ = true;

  // Chiều cao HÌNH (không phải canvas) theo đơn vị artboard 864×1536, hiệu chuẩn bằng chính
  // script này trên khung Tịch Dao đã duyệt: canvas 432.91px cao ở stage 746.66px, alpha bbox
  // của hình chiếm 0.56758 cell ⇒ 432.91 × 0.56758 / (420/864) = 505.6u.
  // Mọi tướng khác suy canvas từ đúng con số này + alpha bbox của atlas của họ.
  const FIGURE_U = 505.6;
  const ALPHA_MIN = 8;      // alpha 0-255 coi là pixels của hình
  const SAMPLE_W = 96;      // bề ngang canvas nháp để quét alpha (đủ mịn, rất rẻ)
  const SAMPLES = 14;       // số khung idle lấy union (tránh rung theo từng frame)
  const SAMPLE_MS = 80;
  const BASE_TOP_PCT = 7.6; // mốc top của nhánh canvas chung trong CSS (trước khi dịch chân)
  const POLL_MS = 250;
  const cache = new Map();  // heroId -> {figTop, figBottom} đã đo

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rootEl = () => document.getElementById('hvHeroDetailRoot');
  const stageEl = () => document.querySelector('#hdBody > .hstage');

  // Toán thuần: từ bbox alpha (phân số theo chiều cao cell) + mốc sân khấu ra chiều cao
  // canvas và độ dịch chân, cả hai tính bằng px/đơn vị artboard ở cỡ màn hình hiện tại.
  function fitBox(input) {
    const { stageW, stageH, powerTop, figTop, figBottom } = input;
    const figureU = input.figureU || FIGURE_U;
    const defaultTopPct = input.defaultTopPct == null ? BASE_TOP_PCT : input.defaultTopPct;
    const u = stageW / 864;
    const span = figBottom - figTop;
    if (!(u > 0) || !(span > 0) || !(stageH > 0)) return null;
    let heightPx = (figureU * u) / span;
    // Đầu hình không được chui ra ngoài sân khấu: thu nhỏ quanh điểm chân, chân vẫn trên vòng sàn.
    if (powerTop - span * heightPx < 4) heightPx = Math.max(0, (powerTop - 4) / span);
    if (!(heightPx > 0)) return null;
    const topPx = powerTop - figBottom * heightPx;
    return {
      heightPx,
      heightPct: (heightPx / stageH) * 100,
      // CSS đặt top mặc định rồi dịch bằng translate theo đơn vị artboard.
      shiftU: (topPx - (defaultTopPct / 100) * stageH) / u,
    };
  }

  // Union bbox alpha của canvas đang vẽ qua vài khung idle. Canvas đã được vẽ bằng atlas
  // nên đây chính là "đo footline từ atlas", chỉ khác là đọc qua khung hình đang sống.
  async function measureCanvas(cv) {
    const cellW = cv.width, cellH = cv.height;
    if (!(cellW > 0 && cellH > 0)) return null;
    const sw = Math.min(SAMPLE_W, cellW);
    const sh = Math.max(8, Math.round((sw * cellH) / cellW));
    const scratch = document.createElement('canvas');
    scratch.width = sw; scratch.height = sh;
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    let top = -1, bottom = -1;
    for (let i = 0; i < SAMPLES; i++) {
      ctx.clearRect(0, 0, sw, sh);
      try { ctx.drawImage(cv, 0, 0, sw, sh); } catch { return null; }
      const data = ctx.getImageData(0, 0, sw, sh).data;
      for (let y = 0; y < sh; y++) {
        let row = false;
        for (let x = 0; x < sw; x++) {
          if (data[(y * sw + x) * 4 + 3] > ALPHA_MIN) { row = true; break; }
        }
        if (!row) continue;
        if (top < 0 || y < top) top = y;
        if (y > bottom) bottom = y;
      }
      await sleep(SAMPLE_MS);
    }
    if (bottom < 0) return null;
    return { figTop: top / sh, figBottom: (bottom + 1) / sh };
  }

  async function applyFor(root, stage, cv) {
    const heroId = stage.dataset.heroId || root.dataset.heroId || '';
    let fig = cache.get(heroId);
    if (!fig) {
      cv.classList.add('vc-idle-fitting');
      fig = await measureCanvas(cv);
      if (!fig) {
        // Chưa có khung hình nào: để lần poll sau thử lại, đừng đoán số.
        cv.classList.remove('vc-idle-fitting');
        root.dataset.vcIdleFit = 'pending';
        return false;
      }
      cache.set(heroId, fig);
    }
    if (!cv.isConnected || stage.querySelector(':scope > canvas') !== cv) {
      // Tướng khác đã mount trong lúc đang đo: bỏ kết quả, lần poll sau đo lại.
      cv.classList.remove('vc-idle-fitting');
      return false;
    }
    const stageBox = stage.getBoundingClientRect();
    const power = stage.querySelector('.vc-power-row');
    if (!power) { cv.classList.remove('vc-idle-fitting'); return false; }
    const powerBox = power.getBoundingClientRect();
    const fit = fitBox({
      stageW: stageBox.width,
      stageH: stageBox.height,
      powerTop: powerBox.top - stageBox.top,
      figTop: fig.figTop,
      figBottom: fig.figBottom,
    });
    if (!fit) { cv.classList.remove('vc-idle-fitting'); return false; }
    root.style.setProperty('--vc-idle-h', fit.heightPct.toFixed(3) + '%');
    root.style.setProperty('--vc-idle-shift-u', fit.shiftU.toFixed(2));
    root.style.removeProperty('--vc-idle-shift-x-u');
    root.removeAttribute('data-vc-idle-pending');
    root.dataset.vcIdleFit = 'ok';
    cv.classList.remove('vc-idle-fitting');
    cv.dataset.vcIdleFit = 'ok';
    return true;
  }

  let busy = false, lastKey = '';
  async function tick() {
    const root = rootEl();
    if (!root || !root.hasAttribute('data-vc-layout') || root.hidden || !root.classList.contains('is-open')) return;
    const stage = stageEl();
    const cv = stage && stage.querySelector(':scope > canvas');
    if (!cv) return;
    const key = (stage.dataset.heroId || '') + ':' + cv.width + 'x' + cv.height;
    if (busy) return;
    if (root.dataset.vcIdleFit === 'ok' && key === lastKey) return;
    busy = true;
    try {
      if (await applyFor(root, stage, cv)) lastKey = key;
    } finally { busy = false; }
  }

  setInterval(tick, POLL_MS);
  if (typeof window !== 'undefined') {
    window.__hvIdleFit = { fitBox, cache, tick, FIGURE_U };
    window.addEventListener('resize', () => { lastKey = ''; });
  }
})();
