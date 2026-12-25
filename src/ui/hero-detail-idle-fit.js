// Owner 2026-11-28: MỘT khung chi tiết cho toàn bộ roster — Tịch Dao là chuẩn.
//
// Khung của Tịch Dao không phải một bộ số đặt tay: nó là kết quả của (1) canvas cao theo
// --vc-idle-h, rộng auto đúng tỉ lệ gốc của atlas, canh giữa sân khấu, và (2) đáy hình
// (footline) hạ đúng lên đường .vc-power-row. Ở đây ta ĐO hai đại lượng đó từ alpha của
// chính atlas đang vẽ, rồi ghi ra CSS var. Không tướng nào còn cỡ cứng riêng (48.2% /
// 480×440 / idleShiftU khai tay), nên mọi tướng dùng đúng một khung; chỉ icon kỹ năng và
// chỉ số là khác.
//
// Owner 2026-11-28 (QA 3 tướng FAIL): chiều cao vẫn lấy union bbox qua mọi khung (đo cả
// hình, khỏi cắt mũ/áo choàng), nhưng ĐÁY ĐỂ HẠ XUỐNG VÒNG SÀN là trung vị của "dải chân"
// (alpha đặc, chạy ngang ≥2 px, dải giữa 15–85% bề ngang) — không phải hạt/tia VFX lẻ ở
// mép canvas (luc_anh có 1 px tia ở x=6% làm đáy bbox thấp hơn chân 0.073 cell ≈ 19 px),
// và không phải khung dập dềnh của animation (bich_diep nhấp nhô ~2 hàng mẫu ≈ 9 px).
// Vì thế footline là TRUNG VỊ TRÊN CẢ VÒNG IDLE, không phụ thuộc QA bắt được khung nào:
// tướng có atlas authored thì đo thẳng mọi ô của atlas (tức thì, không chờ animation);
// tướng có renderer riêng thì lấy trung vị qua các khung sống.
//
// Owner 2026-12-25 ("hoả cơ thì bị rung giật ko ổn định"): mỗi lần màn chi tiết vẽ lại, canvas
// mới hiện ở cỡ tạm rồi mới nhảy về khung đo được; vẽ lại CÙNG tướng thì kẹt luôn ở cỡ tạm.
// Nay trạng thái "đã căn" gắn vào chính canvas: canvas chưa căn thì CSS giữ ẩn, và mount() gọi
// tick() ngay nên tướng đã đo rồi được căn trước lần vẽ đầu tiên, không còn khung hình lệch.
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
  // Renderer riêng (không có atlas): một vòng idle có thể dài ~4 s (luc_anh: camera trượt
  // làm đỉnh hình đổi 5 hàng mẫu), nên lấy mẫu 16 khung / 140 ms ≈ 2.2 s để union đỉnh–đáy
  // ổn định giữa các lần mở, thay vì phụ thuộc cửa sổ 1.1 s bắt được khung nào.
  const SAMPLES = 16;
  const SAMPLE_MS = 140;
  const FOOT_ALPHA = 90;    // chân là pixels đặc, không phải khói/tia mờ
  const FOOT_RUN = 2;       // ...và phải chạy ngang ≥2 px liền nhau
  const FOOT_X0 = 0.15;     // bỏ 2 mép canvas (VFX hay buông ở đó)
  const FOOT_X1 = 0.85;
  const IMAGE_TIMEOUT_MS = 4000;
  const BASE_TOP_PCT = 7.6; // mốc top của nhánh canvas chung trong CSS (trước khi dịch chân)
  const POLL_MS = 250;
  const cache = new Map();  // heroId -> {figTop, figBottom, foot}

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rootEl = () => document.getElementById('hvHeroDetailRoot');
  const stageEl = () => document.querySelector('#hdBody > .hstage');

  const median = values => {
    if (!values.length) return null;
    const s = [...values].sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };

  // Toán thuần: từ bbox alpha (phân số theo chiều cao cell) + mốc sân khấu ra chiều cao
  // canvas và độ dịch chân, cả hai tính bằng px/đơn vị artboard ở cỡ màn hình hiện tại.
  function fitBox(input) {
    const { stageW, stageH, powerTop, figTop, figBottom } = input;
    // `foot` = đáy chân đem hạ lên vòng sàn (trung vị dải chân trên cả vòng idle); mặc định
    // = đáy bbox nên mọi nơi gọi cũ (và Tịch Dao, nơi chân chạm đáy cell) giữ nguyên kết quả.
    const foot = input.foot == null ? figBottom : input.foot;
    const figureU = input.figureU || FIGURE_U;
    const defaultTopPct = input.defaultTopPct == null ? BASE_TOP_PCT : input.defaultTopPct;
    const u = stageW / 864;
    const span = figBottom - figTop;
    if (!(u > 0) || !(span > 0) || !(stageH > 0) || !(foot > 0)) return null;
    let heightPx = (figureU * u) / span;
    // Đầu hình không được chui ra ngoài sân khấu: thu nhỏ quanh điểm chân, chân vẫn trên vòng sàn.
    if (powerTop - span * heightPx < 4) heightPx = Math.max(0, (powerTop - 4) / span);
    if (!(heightPx > 0)) return null;
    const topPx = powerTop - foot * heightPx;
    return {
      heightPx,
      heightPct: (heightPx / stageH) * 100,
      // CSS đặt top mặc định rồi dịch bằng translate theo đơn vị artboard.
      shiftU: (topPx - (defaultTopPct / 100) * stageH) / u,
    };
  }

  // Một lượt quét alpha: union top/bottom của toàn hình + đáy "dải chân" (hàng cuối có ≥2 px
  // alpha đặc nằm trong dải giữa). Dùng chung cho canvas sống và cho từng ô atlas.
  function scanAlpha(data, w, h, x0, x1) {
    let top = -1, bottom = -1, foot = -1;
    for (let y = 0; y < h; y++) {
      let row = false, run = 0;
      for (let x = 0; x < w; x++) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > ALPHA_MIN) row = true;
        if (x >= x0 && x < x1) {
          if (a > FOOT_ALPHA) { if (++run >= FOOT_RUN) foot = y; } else run = 0;
        }
      }
      if (!row) continue;
      if (top < 0) top = y;
      bottom = y;
    }
    return { top, bottom, foot };
  }

  function scratchFor(cellW, cellH) {
    const sw = Math.min(SAMPLE_W, cellW);
    const sh = Math.max(8, Math.round((sw * cellH) / cellW));
    const scratch = document.createElement('canvas');
    scratch.width = sw; scratch.height = sh;
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    return { sw, sh, ctx, x0: Math.floor(sw * FOOT_X0), x1: Math.ceil(sw * FOOT_X1) };
  }

  // Gộp các lượt quét: union cho chiều cao, trung vị dải chân cho điểm hạ chân.
  function combine(scans, sh) {
    const foots = [], bots = [];
    let top = -1, bottom = -1;
    for (const s of scans) {
      if (s.bottom < 0) continue;
      if (top < 0 || s.top < top) top = s.top;
      if (s.bottom > bottom) bottom = s.bottom;
      bots.push((s.bottom + 1) / sh);
      if (s.foot >= 0) foots.push((s.foot + 1) / sh);
    }
    if (bottom < 0) return null;
    const footMed = median(foots);
    return {
      figTop: top / sh,
      figBottom: (bottom + 1) / sh,
      foot: footMed == null ? median(bots) : footMed,
      footFrames: foots.length,
    };
  }

  function loadImage(src) {
    return new Promise(resolve => {
      const img = new Image();
      let done = false;
      const finish = value => { if (!done) { done = true; resolve(value); } };
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      setTimeout(() => finish(null), IMAGE_TIMEOUT_MS);
      img.src = src;
    });
  }

  // Atlas authored: đo MỌI ô idle → tức thì và không phụ thuộc khung đang hiển thị.
  async function measureAtlas(m) {
    if (!m || !m.src || !(m.cellW > 0) || !(m.cellH > 0) || !(m.frames > 0) || !(m.cols > 0)) return null;
    const img = await loadImage(m.src);
    if (!img || !img.naturalWidth) return null;
    const s = scratchFor(m.cellW, m.cellH);
    if (!s) return null;
    const scans = [];
    for (let i = 0; i < m.frames; i++) {
      const sx = (i % m.cols) * m.cellW, sy = Math.floor(i / m.cols) * m.cellH;
      s.ctx.clearRect(0, 0, s.sw, s.sh);
      try { s.ctx.drawImage(img, sx, sy, m.cellW, m.cellH, 0, 0, s.sw, s.sh); } catch { return null; }
      scans.push(scanAlpha(s.ctx.getImageData(0, 0, s.sw, s.sh).data, s.sw, s.sh, s.x0, s.x1));
    }
    return combine(scans, s.sh);
  }

  // Renderer riêng (không có atlas authored): lấy trung vị qua các khung sống. Canvas đã
  // được vẽ bằng atlas nên đây chính là "đo footline từ atlas", chỉ khác là đọc qua khung
  // hình đang sống.
  async function measureCanvas(cv) {
    const s = scratchFor(cv.width, cv.height);
    if (!s) return null;
    const scans = [];
    for (let i = 0; i < SAMPLES; i++) {
      s.ctx.clearRect(0, 0, s.sw, s.sh);
      try { s.ctx.drawImage(cv, 0, 0, s.sw, s.sh); } catch { return null; }
      scans.push(scanAlpha(s.ctx.getImageData(0, 0, s.sw, s.sh).data, s.sw, s.sh, s.x0, s.x1));
      await sleep(SAMPLE_MS);
    }
    return combine(scans, s.sh);
  }

  function authoredAtlas(heroId, cv) {
    // Chỉ dùng atlas khi canvas đúng là canvas authored (renderer riêng vẽ atlas khác).
    if (cv.id !== 'authoredDetailIdle') return null;
    const all = typeof AUTHORED_DETAIL_IDLE === 'object' ? AUTHORED_DETAIL_IDLE : null;
    return all && all[heroId] ? all[heroId] : null;
  }

  // Không căn được (thiếu mốc sân khấu): vẫn cho hiện ở cỡ tạm, đừng để tướng biến mất.
  function release(cv) {
    cv.classList.remove('vc-idle-fitting');
    cv.dataset.vcIdleFit = 'default';
  }

  async function applyFor(root, stage, cv) {
    const heroId = stage.dataset.heroId || root.dataset.heroId || '';
    let fig = cache.get(heroId);
    if (!fig) {
      cv.classList.add('vc-idle-fitting');
      const m = authoredAtlas(heroId, cv);
      // Tướng có atlas: ảnh tải chậm thì lượt sau đo lại ngay, đừng tốn ~2 s lấy mẫu canvas còn trống.
      fig = m ? await measureAtlas(m) : await measureCanvas(cv);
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
    if (!power) { release(cv); return false; }
    const powerBox = power.getBoundingClientRect();
    const fit = fitBox({
      stageW: stageBox.width,
      stageH: stageBox.height,
      powerTop: powerBox.top - stageBox.top,
      figTop: fig.figTop,
      figBottom: fig.figBottom,
      foot: fig.foot,
    });
    if (!fit) { release(cv); return false; }
    root.style.setProperty('--vc-idle-h', fit.heightPct.toFixed(3) + '%');
    root.style.setProperty('--vc-idle-shift-u', fit.shiftU.toFixed(2));
    root.style.removeProperty('--vc-idle-shift-x-u');
    root.removeAttribute('data-vc-idle-pending');
    root.dataset.vcIdleFit = 'ok';
    root.dataset.vcIdleFoot = fig.foot.toFixed(4);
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
    // mount() xoá --vc-idle-h và có thể thay canvas mới cho cùng một tướng: cả hai đều phải căn lại.
    const fitted = cv.dataset.vcIdleFit === 'ok' && root.style.getPropertyValue('--vc-idle-h') !== '';
    if (fitted && key === lastKey) return;
    // Tướng đã đo thì căn ngay, không chờ lượt đo của tướng khác đang chạy.
    if (busy && !cache.has(stage.dataset.heroId || '')) return;
    const mine = !busy;
    if (mine) busy = true;
    try {
      if (await applyFor(root, stage, cv)) lastKey = key;
    } finally { if (mine) busy = false; }
  }

  setInterval(tick, POLL_MS);
  if (typeof window !== 'undefined') {
    window.__hvIdleFit = { fitBox, cache, tick, FIGURE_U, median, scanAlpha, combine };
    window.addEventListener('resize', () => { lastKey = ''; tick(); });
  }
})();
