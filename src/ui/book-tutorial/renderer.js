// Thiên Thư — sách hướng dẫn đầu game (bản thử, owner 17/12/2026).
// Renderer + đạo diễn chuyển động, chỉ dùng canvas 2D (owner chọn Hướng 1: giữ 2D).
// Không đụng DOM ở đây: runtime (runtime.js) lo DOM, bước hướng dẫn và lưu tiến độ;
// file này cũng chạy được trong Node (@napi-rs/canvas) để quay video kiểm hình.
//
// Bìa và từng tờ giấy được vẽ sẵn vào canvas phụ, rồi chiếu phối cảnh theo dải dọc
// (48 dải) quanh gáy sách: bìa nặng có quán tính, tờ giấy cong theo mép khi lật,
// bóng đổ là gradient ăn theo góc. Chữ hiện dần như mực vừa viết.
(function (g) {
  'use strict';
  if (g.HonVietBookRenderer) return;

  const PI = Math.PI;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    inQuad: t => t * t,
    outQuad: t => 1 - (1 - t) * (1 - t),
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inCubic: t => t * t * t,
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    // Bìa gỗ bọc da: nhấc chậm (nặng), giữa nhanh, cuối hãm.
    heavy: t => (t < 0.35 ? 0.5 * Math.pow(t / 0.35, 2.4) * 0.35 / 0.5 * 0.5 : 0.175 + 0.825 * (1 - Math.pow(1 - (t - 0.35) / 0.65, 2.6))),
    outBack: (t, s = 1.6) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)
  };

  // Hạt ngẫu nhiên cố định để vân da / sợi giấy giống nhau mỗi lần vẽ.
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  // Độ phân giải vẽ sẵn: mọi canvas phụ (giấy, chữ, tranh, bìa) được vẽ ở RES điểm ảnh
  // cho mỗi điểm CSS, bằng devicePixelRatio của màn hình (iPhone = 3). Trước đây canvas phụ
  // chỉ có 1 điểm ảnh/điểm CSS rồi bị phóng lên 2-3 lần nên chữ và tranh trong sách bị mờ.
  let RES = 1;
  function makeCanvasPx(w, h) {
    const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h));
    if (typeof g.__HV_BOOK_CANVAS === 'function') return g.__HV_BOOK_CANVAS(W, H);
    const c = g.document.createElement('canvas');
    c.width = W; c.height = H; return c;
  }
  // Kích thước truyền vào là điểm CSS (logic); canvas thật lớn gấp RES.
  function makeCanvas(w, h) { return makeCanvasPx(w * RES, h * RES); }
  // Ngữ cảnh vẽ theo toạ độ logic: đã nhân sẵn RES.
  function hctx(c) {
    const x = c.getContext('2d');
    x.setTransform(RES, 0, 0, RES, 0, 0);
    if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    return x;
  }

  const FONTS = g.__HV_BOOK_FONTS || {};
  const FONT_BRUSH = FONTS.brush || "'HV Brush','Comforter Brush',cursive";
  const FONT_UI = FONTS.ui || "'HV UI','Asap',system-ui,sans-serif";
  const INK = '#3a2210';
  const CINNABAR = '#9c2a14';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function goldGrad(ctx, x0, y0, x1, y1) {
    const gr = ctx.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, '#fff1b8'); gr.addColorStop(0.22, '#e8b84e'); gr.addColorStop(0.5, '#a8701f');
    gr.addColorStop(0.72, '#f3cd6a'); gr.addColorStop(1, '#7a4b12');
    return gr;
  }

  // Mây cuộn (tường vân) — họa tiết góc của bộ Giang Hồ Đồ, vẽ bằng đường cong, có gờ nổi.
  function cloudPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.05 * s, -0.42 * s, 0.52 * s, -0.5 * s, 0.6 * s, -0.16 * s);
    ctx.bezierCurveTo(0.66 * s, 0.08 * s, 0.42 * s, 0.2 * s, 0.3 * s, 0.06 * s);
    ctx.bezierCurveTo(0.22 * s, -0.04 * s, 0.3 * s, -0.18 * s, 0.4 * s, -0.12 * s);
    ctx.bezierCurveTo(0.38 * s, -0.3 * s, 0.14 * s, -0.3 * s, 0.12 * s, -0.08 * s);
    ctx.bezierCurveTo(0.1 * s, 0.14 * s, 0.4 * s, 0.34 * s, 0.7 * s, 0.22 * s);
    ctx.bezierCurveTo(0.86 * s, 0.16 * s, 0.96 * s, 0.32 * s, 1.0 * s, 0.4 * s);
    ctx.bezierCurveTo(0.8 * s, 0.36 * s, 0.68 * s, 0.46 * s, 0.5 * s, 0.44 * s);
    ctx.bezierCurveTo(0.18 * s, 0.42 * s, -0.04 * s, 0.24 * s, 0, 0);
    ctx.closePath();
  }
  function drawCloud(ctx, x, y, s, rot, flip) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); if (flip) ctx.scale(-1, 1);
    // bóng đúc (khắc chìm vào da)
    ctx.save(); ctx.translate(s * 0.03, s * 0.04); cloudPath(ctx, s); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); ctx.restore();
    cloudPath(ctx, s); ctx.fillStyle = goldGrad(ctx, 0, -0.4 * s, s, 0.4 * s); ctx.fill();
    ctx.lineWidth = Math.max(0.6, s * 0.03); ctx.strokeStyle = '#5a3208'; ctx.stroke();
    // gờ sáng
    ctx.save(); ctx.translate(-s * 0.012, -s * 0.018); cloudPath(ctx, s); ctx.lineWidth = Math.max(0.5, s * 0.018); ctx.strokeStyle = 'rgba(255,246,200,.55)'; ctx.stroke(); ctx.restore();
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text).split(/\s+/); const out = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  // ---------- Vật liệu dựng sẵn ----------
  function leather(w, h, seed, tone) {
    const c = makeCanvas(w, h), x = hctx(c), r = rng(seed);
    const base = x.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, tone[0]); base.addColorStop(0.55, tone[1]); base.addColorStop(1, tone[2]);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    // vân da: hàng nghìn nốt nhỏ sáng/tối
    const n = Math.round(w * h / 90);
    for (let i = 0; i < n; i++) {
      const px = r() * w, py = r() * h, s = 0.4 + r() * 1.6;
      x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.12})` : `rgba(170,200,230,${0.02 + r() * 0.05})`;
      x.beginPath(); x.ellipse(px, py, s * (1 + r()), s, r() * PI, 0, 2 * PI); x.fill();
    }
    // nếp và vết xước nhẹ
    x.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const px = r() * w, py = r() * h, l = 6 + r() * w * 0.18, a = r() * PI;
      x.strokeStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`; x.lineWidth = 0.6 + r();
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (r() - 0.5) * 8, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    // vùng mòn sáng giữa bìa + tối dần ra mép
    const glow = x.createRadialGradient(w * 0.45, h * 0.4, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    glow.addColorStop(0, 'rgba(120,170,200,.16)'); glow.addColorStop(0.6, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(0,0,0,.45)');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    return c;
  }

  function paper(w, h, seed, img) {
    const c = makeCanvas(w, h), x = hctx(c), r = rng(seed);
    x.fillStyle = '#eddcb4'; x.fillRect(0, 0, w, h);
    if (img) { x.globalAlpha = 0.92; x.drawImage(img, 0, 0, w, h); x.globalAlpha = 1; }
    // sợi giấy dó
    x.lineCap = 'round';
    for (let i = 0; i < Math.round(w * h / 160); i++) {
      const px = r() * w, py = r() * h, l = 3 + r() * 14, a = r() * PI;
      x.strokeStyle = `rgba(${110 + r() * 40 | 0},${78 + r() * 30 | 0},${40 + r() * 20 | 0},${0.04 + r() * 0.07})`;
      x.lineWidth = 0.35 + r() * 0.6;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    // vết ố thời gian
    for (let i = 0; i < 14; i++) {
      const px = r() * w, py = r() * h, s = 6 + r() * Math.min(w, h) * 0.18;
      const gr = x.createRadialGradient(px, py, 0, px, py, s);
      gr.addColorStop(0, `rgba(150,96,36,${0.05 + r() * 0.07})`); gr.addColorStop(0.7, `rgba(150,96,36,${0.02})`); gr.addColorStop(1, 'rgba(150,96,36,0)');
      x.fillStyle = gr; x.fillRect(px - s, py - s, s * 2, s * 2);
    }
    // cháy mép
    const edge = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.58);
    edge.addColorStop(0, 'rgba(90,50,10,0)'); edge.addColorStop(0.8, 'rgba(110,66,20,.18)'); edge.addColorStop(1, 'rgba(80,42,8,.5)');
    x.fillStyle = edge; x.fillRect(0, 0, w, h);
    // mép giấy răng cưa (giấy dó xé tay)
    x.globalCompositeOperation = 'destination-in';
    x.beginPath();
    const step = 3; x.moveTo(0, 0);
    for (let px = 0; px <= w; px += step) x.lineTo(px, (r() * 1.4));
    for (let py = 0; py <= h; py += step) x.lineTo(w - r() * 1.4, py);
    for (let px = w; px >= 0; px -= step) x.lineTo(px, h - r() * 1.4);
    for (let py = h; py >= 0; py -= step) x.lineTo(r() * 1.4, py);
    x.closePath(); x.fillStyle = '#000'; x.fill();
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  // Tranh minh họa → tranh thủy mặc: khử màu, ngả mực nâu, giữ 30% màu gốc, mép loang.
  function inkPlate(img, w, h, crop, seed) {
    const c = makeCanvas(w, h), x = hctx(c);
    if (!img) return c;
    const iw = img.width, ih = img.height;
    const [cx, cy, cw, ch] = crop || [0, 0, 1, 1];
    let sx = cx * iw, sy = cy * ih, sw = cw * iw, sh = ch * ih;
    const ar = w / h; if (sw / sh > ar) { const nw = sh * ar; sx += (sw - nw) / 2; sw = nw; } else { const nh = sw / ar; sy += (sh - nh) / 2; sh = nh; }
    x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    try {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); // đọc/ghi điểm ảnh luôn ở hệ toạ độ điểm ảnh
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255;
        const k = Math.pow(l, 0.92);
        const ir = 58 + (236 - 58) * k, ig = 34 + (220 - 34) * k, ib = 16 + (180 - 16) * k;
        p[i] = ir * 0.7 + p[i] * 0.3; p[i + 1] = ig * 0.7 + p[i + 1] * 0.3; p[i + 2] = ib * 0.72 + p[i + 2] * 0.28;
      }
      x.putImageData(d, 0, 0);
      x.restore();
    } catch (_) { x.restore(); /* tranh khác nguồn: giữ màu gốc */ }
    // mép loang như mực thấm giấy
    const r = rng(seed || 7);
    x.globalCompositeOperation = 'destination-in';
    const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.62);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.72, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.beginPath();
    const pts = 40;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * 2 * PI, rad = 0.5 + (r() - 0.5) * 0.06;
      const px = w / 2 + Math.cos(a) * w * rad * 1.18, py = h / 2 + Math.sin(a) * h * rad * 1.12;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  // Khoét chữ/viền (âm bản) trên một canvas riêng rồi trừ đi ở hệ toạ độ gốc,
  // để không thủng nền bên dưới và chạy đúng cả trên @napi-rs/canvas.
  function punch(c, draw) {
    const m = makeCanvasPx(c.width, c.height), mx = hctx(m);
    mx.fillStyle = '#000'; mx.strokeStyle = '#000';
    draw(mx);
    const x = c.getContext('2d');
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0); x.restore();
  }

  function sealCanvas(S, seed, big) {
    const c = makeCanvas(S, S), x = hctx(c), r = rng(seed);
    const h = S * 0.44, o = S / 2, j = S * (big ? 0.02 : 0.035);
    x.beginPath();
    const n = big ? 10 : 6;
    for (let i = 0; i <= n; i++) x.lineTo(o - h + (i / n) * 2 * h, o - h + (r() - 0.5) * j);
    for (let i = 0; i <= n; i++) x.lineTo(o + h + (r() - 0.5) * j, o - h + (i / n) * 2 * h);
    for (let i = 0; i <= n; i++) x.lineTo(o + h - (i / n) * 2 * h, o + h + (r() - 0.5) * j);
    for (let i = 0; i <= n; i++) x.lineTo(o - h + (r() - 0.5) * j, o + h - (i / n) * 2 * h);
    x.closePath();
    const gr = x.createRadialGradient(o - h * 0.3, o - h * 0.3, 0, o, o, h * 1.5);
    gr.addColorStop(0, '#d23a24'); gr.addColorStop(1, '#a01c10');
    x.fillStyle = gr; x.fill();
    punch(c, m => {
      m.lineWidth = S * (big ? 0.028 : 0.05); m.strokeRect(o - h * 0.82, o - h * 0.82, h * 1.64, h * 1.64);
      if (big) { m.lineWidth = S * 0.01; m.strokeRect(o - h * 0.74, o - h * 0.74, h * 1.48, h * 1.48); }
      m.textAlign = 'center'; m.textBaseline = 'middle';
      if (big) {
        m.font = `700 ${S * 0.36}px ${FONT_BRUSH}`; m.fillText('Ấn', o, o - h * 0.26);
        m.font = `700 ${S * 0.25}px ${FONT_BRUSH}`; m.fillText('Phố', o, o + h * 0.42);
      } else { m.font = `700 ${S * 0.5}px ${FONT_BRUSH}`; m.fillText('Ấn', o, o + S * 0.02); }
      for (let i = 0; i < (big ? 140 : 24); i++) { m.globalAlpha = 0.25 + r() * 0.75; m.beginPath(); m.arc(o + (r() - 0.5) * 2 * h, o + (r() - 0.5) * 2 * h, r() * S * 0.012 + 0.3, 0, 2 * PI); m.fill(); }
      for (let i = 0; i < (big ? 6 : 2); i++) { m.globalAlpha = 0.5; m.beginPath(); m.ellipse(o + (r() - 0.5) * 1.6 * h, o + (r() - 0.5) * 1.6 * h, S * (0.04 + r() * 0.08), S * 0.012, r() * PI, 0, 2 * PI); m.fill(); }
    });
    return c;
  }

  // Ấn son nhỏ trên trang (dấu triện).
  function drawChop(ctx, x, y, s, text, seed) {
    const S = Math.max(8, Math.round(s * 1.1));
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06); ctx.globalAlpha *= 0.9;
    ctx.drawImage(sealCanvas(S, seed || 3, false), -S / 2, -S / 2, S, S);
    ctx.restore();
  }

  // Dấu son lớn đóng lên trang cuối: ấn vuông, viền kép, hai dòng chữ khắc âm, mực loang không đều.
  const sealCache = new Map();
  function drawSeal(ctx, size) {
    const S = Math.max(16, Math.round(size / 8) * 8);
    let c = sealCache.get(S);
    if (!c) { c = sealCanvas(S, 1234, true); if (sealCache.size > 24) sealCache.clear(); sealCache.set(S, c); }
    ctx.drawImage(c, -size / 2, -size / 2, size, size);
  }

  function create(opts) {
    const images = (opts && opts.images) || {};
    const cache = new Map();
    let L = null;

    function layout(W, H, res) {
      const r = res ? clamp(res, 1, 3) : (L ? L.res : RES);
      if (L && L.W === W && L.H === H && L.res === r) return L;
      RES = r; sealCache.clear();
      const portrait = H > W * 1.1;
      let pageW, pageH;
      if (portrait) { pageW = Math.min(W * 0.465, 300); pageH = pageW * 1.42; const maxH = H * 0.6; if (pageH > maxH) { pageH = maxH; pageW = pageH / 1.42; } }
      else { pageH = Math.min(H * 0.62, 520); pageW = pageH / 1.36; const maxW = W * 0.4; if (pageW > maxW) { pageW = maxW; pageH = pageW * 1.36; } }
      const m = pageW * 0.05;
      L = { W, H, res: r, portrait, pageW, pageH, m, boardW: pageW + m, boardH: pageH + 2 * m, cx: W / 2, cy: portrait ? H * 0.44 : H * 0.46, stack: Math.max(3, pageW * 0.03), persp: pageW * 3.4 };
      cache.clear();
      return L;
    }

    function cached(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }

    // Bìa ảnh (anh Cuong vẽ): da đỏ sẫm, trống đồng. Mặt trong, gáy, ánh lóe đổi tông theo bìa.
    const art = () => !!(images.cover && images.cover.width);
    const LEATHER_IN = () => art() ? ['#4a1410', '#33100c', '#1e0907'] : ['#16283a', '#0f1d2b', '#09121c'];
    const SPINE_CAP = () => art() ? '#2a0c08' : '#0d1a26';
    // vị trí khóa trên ảnh bìa (tỉ lệ theo bìa): mép trái, mép trên, rộng, cao
    const CLASP_BOX = { x: 0.8228, y: 0.3894, w: 0.1986, h: 0.1854 };

    function coverFront() {
      return cached('cover', () => {
        const { boardW: w, boardH: h, m } = L;
        const c = makeCanvas(w, h), x = hctx(c);
        if (art()) {
          x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
          x.drawImage(images.cover, 0, 0, w, h);
          return c;
        }
        x.save(); rr(x, 0, 0, w, h, m * 0.7); x.clip();
        x.drawImage(leather(w, h, 11, ['#1d3346', '#122335', '#0a1420']), 0, 0, w, h);
        // gờ bìa
        const inset = m * 0.8;
        x.lineWidth = m * 0.16; x.strokeStyle = 'rgba(0,0,0,.55)'; rr(x, inset + 1.2, inset + 1.6, w - inset * 2, h - inset * 2, m * 0.4); x.stroke();
        x.strokeStyle = goldGrad(x, 0, 0, w, h); rr(x, inset, inset, w - inset * 2, h - inset * 2, m * 0.4); x.stroke();
        x.lineWidth = m * 0.06; rr(x, inset * 1.55, inset * 1.55, w - inset * 3.1, h - inset * 3.1, m * 0.2); x.stroke();
        // góc mây
        const cs = w * 0.2;
        drawCloud(x, inset * 1.5, inset * 2.2, cs, 0, false);
        drawCloud(x, w - inset * 1.5, inset * 2.2, cs, 0, true);
        drawCloud(x, inset * 1.5, h - inset * 2.2, cs, 0, false);
        drawCloud(x, w - inset * 1.5, h - inset * 2.2, cs, 0, true);
        // tên sách
        x.textAlign = 'center'; x.textBaseline = 'middle';
        const ts = w * 0.16;
        x.font = `700 ${ts}px ${FONT_BRUSH}`;
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText('Thiên Thư', w / 2 + 1.5, h * 0.2 + 2);
        x.fillStyle = goldGrad(x, 0, h * 0.14, 0, h * 0.26); x.fillText('Thiên Thư', w / 2, h * 0.2);
        x.font = `600 ${w * 0.052}px ${FONT_UI}`; x.fillStyle = 'rgba(232,196,110,.8)';
        x.fillText('L Ụ C   T H Ầ N', w / 2, h * 0.86);
        // huy chương giữa: vòng vàng, cánh sen, ngọc bích khắc chữ Ấn
        const mx = w / 2, my = h * 0.53, R = w * 0.27;
        for (let i = 0; i < 12; i++) {
          x.save(); x.translate(mx, my); x.rotate(i * PI / 6);
          x.beginPath(); x.moveTo(0, -R * 0.78); x.bezierCurveTo(R * 0.2, -R * 0.95, R * 0.12, -R * 1.22, 0, -R * 1.3); x.bezierCurveTo(-R * 0.12, -R * 1.22, -R * 0.2, -R * 0.95, 0, -R * 0.78);
          x.fillStyle = 'rgba(0,0,0,.45)'; x.save(); x.translate(1.2, 1.8); x.fill(); x.restore();
          x.fillStyle = goldGrad(x, 0, -R * 1.3, 0, -R * 0.78); x.fill(); x.lineWidth = 0.8; x.strokeStyle = '#5a3208'; x.stroke();
          x.restore();
        }
        x.beginPath(); x.arc(mx, my, R * 0.86, 0, 2 * PI); x.fillStyle = 'rgba(0,0,0,.5)'; x.fill();
        x.beginPath(); x.arc(mx, my, R * 0.82, 0, 2 * PI); x.lineWidth = R * 0.12; x.strokeStyle = goldGrad(x, mx - R, my - R, mx + R, my + R); x.stroke();
        for (let i = 0; i < 24; i++) { const a = i * PI / 12; x.beginPath(); x.arc(mx + Math.cos(a) * R * 0.82, my + Math.sin(a) * R * 0.82, R * 0.022, 0, 2 * PI); x.fillStyle = '#fff3c4'; x.fill(); }
        const jade = x.createRadialGradient(mx - R * 0.22, my - R * 0.26, R * 0.05, mx, my, R * 0.74);
        jade.addColorStop(0, '#e6fff1'); jade.addColorStop(0.25, '#8fd9b5'); jade.addColorStop(0.62, '#2e8a66'); jade.addColorStop(1, '#0c3a2a');
        x.beginPath(); x.arc(mx, my, R * 0.74, 0, 2 * PI); x.fillStyle = jade; x.fill();
        // mặt cắt ngọc
        x.save(); x.beginPath(); x.arc(mx, my, R * 0.74, 0, 2 * PI); x.clip();
        for (let i = 0; i < 8; i++) {
          const a0 = i * PI / 4 + 0.2, a1 = a0 + PI / 4;
          x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(a0) * R, my + Math.sin(a0) * R); x.lineTo(mx + Math.cos(a1) * R, my + Math.sin(a1) * R); x.closePath();
          x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,30,20,.12)'; x.fill();
        }
        x.restore();
        x.font = `700 ${R * 0.78}px ${FONT_BRUSH}`;
        x.fillStyle = 'rgba(4,40,26,.75)'; x.fillText('Ấn', mx + 1, my + R * 0.06 + 1.5);
        x.fillStyle = 'rgba(214,255,232,.5)'; x.fillText('Ấn', mx - 0.6, my + R * 0.06 - 0.8);
        x.beginPath(); x.ellipse(mx - R * 0.25, my - R * 0.36, R * 0.22, R * 0.1, -0.5, 0, 2 * PI); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
        x.restore();
        // viền mép bìa
        x.lineWidth = 1.2; x.strokeStyle = 'rgba(0,0,0,.8)'; rr(x, 0.6, 0.6, w - 1.2, h - 1.2, m * 0.7); x.stroke();
        x.lineWidth = 1; x.strokeStyle = 'rgba(150,190,220,.25)'; rr(x, 1.8, 1.8, w - 3.6, h - 3.6, m * 0.6); x.stroke();
        return c;
      });
    }

    function boardInside(key, seed) {
      return cached(key, () => {
        const { boardW: w, boardH: h, m } = L;
        const c = makeCanvas(w, h), x = hctx(c);
        x.save(); rr(x, 0, 0, w, h, m * 0.7); x.clip();
        x.drawImage(leather(w, h, seed, LEATHER_IN()), 0, 0, w, h);
        x.restore();
        x.lineWidth = 1.2; x.strokeStyle = 'rgba(0,0,0,.8)'; rr(x, 0.6, 0.6, w - 1.2, h - 1.2, m * 0.7); x.stroke();
        return c;
      });
    }

    // Giấy bìa lót (mặt trong bìa trước): hoa văn mây in chìm.
    function endpaper() {
      return cached('endpaper', () => {
        const { pageW: w, pageH: h } = L;
        const c = makeCanvas(w, h), x = hctx(c);
        x.drawImage(paper(w, h, 41, images.paper), 0, 0, w, h);
        x.globalAlpha = 0.16;
        const s = w * 0.2;
        for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
          x.save(); x.translate((i + (j % 2) * 0.5) * w / 3.2 + s * 0.1, j * h / 6.2 + s * 0.2);
          cloudPath(x, s); x.fillStyle = '#8a5a1e'; x.fill(); x.restore();
        }
        x.globalAlpha = 1;
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = `700 ${w * 0.11}px ${FONT_BRUSH}`; x.fillStyle = 'rgba(120,60,20,.55)';
        x.fillText('Người Giữ Ấn', w / 2, h * 0.48);
        drawChop(x, w / 2, h * 0.64, w * 0.16, 'Ấn', 9);
        return c;
      });
    }

    function pageBase(seed) {
      return cached('paper' + seed, () => paper(L.pageW, L.pageH, seed, images.paper));
    }

    // Một trang: nền giấy + khung son + tranh (canvas "base") và lớp chữ (canvas "ink").
    function pageCanvases(content, side) {
      const key = 'page:' + side + ':' + (content ? content.key : 'blank');
      return cached(key, () => {
        const { pageW: w, pageH: h } = L;
        const base = makeCanvas(w, h), ink = makeCanvas(w, h);
        const b = hctx(base), k = hctx(ink);
        b.drawImage(pageBase(side === 'left' ? 23 : 37), 0, 0, w, h);
        const pad = w * 0.09;
        // khung son kép, góc vát
        b.strokeStyle = 'rgba(150,48,20,.55)'; b.lineWidth = Math.max(1, w * 0.006);
        const fr = (i) => { const o = pad * 0.55 + i, cut = w * 0.04; b.beginPath(); b.moveTo(o + cut, o); b.lineTo(w - o - cut, o); b.lineTo(w - o, o + cut); b.lineTo(w - o, h - o - cut); b.lineTo(w - o - cut, h - o); b.lineTo(o + cut, h - o); b.lineTo(o, h - o - cut); b.lineTo(o, o + cut); b.closePath(); b.stroke(); };
        fr(0); b.globalAlpha = 0.6; fr(w * 0.014); b.globalAlpha = 1;
        if (!content) return { base, ink, lines: [] };
        const lines = []; // [{y0,y1}] để chữ hiện dần theo dòng
        const push = (y0, y1) => lines.push({ y0, y1 });
        k.textBaseline = 'alphabetic'; k.textAlign = 'left';
        if (side === 'left') {
          let y = pad * 1.55;
          k.font = `700 ${Math.max(10.5, w * 0.054)}px ${FONT_UI}`; k.fillStyle = CINNABAR;
          k.fillText(String(content.kicker || '').toUpperCase(), pad, y + w * 0.045); push(y, y + w * 0.06); y += w * 0.08;
          // tựa bút lông, tự co cho vừa trang
          let ts = w * 0.15; k.font = `700 ${ts}px ${FONT_BRUSH}`;
          while (k.measureText(content.title).width > w - pad * 2 && ts > 12) { ts -= 1; k.font = `700 ${ts}px ${FONT_BRUSH}`; }
          k.fillStyle = INK; k.fillText(content.title, pad, y + ts * 0.85); push(y, y + ts * 1.05); y += ts * 1.12;
          // gạch bút lông dưới tựa
          k.strokeStyle = 'rgba(58,34,16,.75)'; k.lineCap = 'round';
          k.beginPath(); k.moveTo(pad, y); k.quadraticCurveTo(w * 0.4, y - 2.2, w * 0.62, y + 0.6); k.lineWidth = Math.max(1.2, w * 0.012); k.stroke();
          push(y - 2, y + 3); y += w * 0.05;
          // tranh thủy mặc
          const ph = h - y - pad * 1.9, pw = w - pad * 2;
          if (content.plate && images[content.plate.img]) {
            const plate = inkPlate(images[content.plate.img], pw, ph, content.plate.crop, content.key.length * 13);
            b.save(); b.globalCompositeOperation = 'multiply'; b.drawImage(plate, pad, y, pw, ph); b.restore();
            if (content.plate.overlay && images[content.plate.overlay]) {
              const ov = images[content.plate.overlay], oh = ph * 0.7, ow = oh * ov.width / ov.height;
              b.save(); b.globalAlpha = 0.92; b.drawImage(ov, pad + pw / 2 - ow / 2, y + ph * 0.14, ow, oh); b.restore();
            }
          }
          if (content.chop) drawChop(b, w - pad - w * 0.09, h - pad * 1.85, w * 0.15, content.chop, content.key.length);
        } else {
          let y = pad * 1.7;
          const fs = Math.max(12.5, Math.min(17, w * 0.074));
          k.font = `600 ${fs}px ${FONT_UI}`; k.fillStyle = INK;
          for (const para of content.lines || []) {
            for (const ln of wrapLines(k, para, w - pad * 2.1)) { k.fillText(ln, pad, y + fs); push(y, y + fs * 1.3); y += fs * 1.42; }
            y += fs * 0.55;
          }
          if (content.task) {
            y += fs * 0.2;
            const ts = Math.max(10, fs * 0.98);
            k.font = `700 ${ts}px ${FONT_UI}`;
            const tl = wrapLines(k, content.task, w - pad * 2.9);
            const bh = tl.length * ts * 1.36 + ts * 1.5;
            // thẻ việc cần làm: viền son, nền son nhạt, nút thắt bên trái
            b.save();
            b.fillStyle = 'rgba(160,40,18,.09)'; rr(b, pad, y, w - pad * 2, bh, 4); b.fill();
            b.strokeStyle = 'rgba(150,40,18,.75)'; b.lineWidth = Math.max(1, w * 0.007); rr(b, pad, y, w - pad * 2, bh, 4); b.stroke();
            b.fillStyle = 'rgba(150,40,18,.9)'; b.beginPath(); b.moveTo(pad, y + bh * 0.32); b.lineTo(pad + ts * 0.42, y + bh * 0.5); b.lineTo(pad, y + bh * 0.68); b.closePath(); b.fill();
            b.restore();
            k.font = `700 ${Math.max(8, ts * 0.7)}px ${FONT_UI}`; k.fillStyle = CINNABAR;
            k.fillText((content.taskLabel || 'VIỆC CẦN LÀM').toUpperCase(), pad + ts * 0.9, y + ts * 1.02); push(y, y + ts * 1.2);
            k.font = `700 ${ts}px ${FONT_UI}`; k.fillStyle = '#4a1606';
            let ty = y + ts * 1.15;
            for (const ln of tl) { k.fillText(ln, pad + ts * 0.9, ty + ts); push(ty, ty + ts * 1.3); ty += ts * 1.36; }
            y += bh + fs;
          }
        }
        // số trang
        if (content.pageNo) {
          k.font = `600 ${Math.max(8, w * 0.045)}px ${FONT_UI}`; k.fillStyle = 'rgba(90,50,20,.7)'; k.textAlign = 'center';
          k.fillText('— ' + content.pageNo + ' —', w / 2, h - pad * 0.95); push(h - pad * 1.4, h - pad * 0.7);
        }
        return { base, ink, lines };
      });
    }

    // Vẽ trang + lớp chữ hiện dần (mực thấm theo dòng, mép mềm).
    function composePage(ctx, pc, inkT, w, h) {
      ctx.drawImage(pc.base, 0, 0, w, h);
      if (inkT >= 1) { ctx.drawImage(pc.ink, 0, 0, w, h); return; }
      if (inkT <= 0 || !pc.lines.length) return;
      const n = pc.lines.length, per = 1 / (n * 0.62 + 0.38);
      for (let i = 0; i < n; i++) {
        const t0 = i * per * 0.62, lt = clamp((inkT - t0) / (per)); if (lt <= 0) continue;
        const { y0, y1 } = pc.lines[i], hh = y1 - y0 + 2;
        const sw = pc.ink.width / w;
        const revealW = w * E.outQuad(lt);
        ctx.save(); ctx.globalAlpha = Math.min(1, lt * 1.6);
        ctx.beginPath(); ctx.rect(0, y0 - 1, revealW, hh); ctx.clip();
        ctx.drawImage(pc.ink, 0, (y0 - 1) * sw, pc.ink.width, hh * sw, 0, y0 - 1, w, hh);
        ctx.restore();
      }
    }

    // Canvas mặt tờ (trang + bóng gáy), dùng cho chiếu phối cảnh. side quyết định bóng gáy.
    function faceCanvas(key, side, draw) {
      const c = cached('face:' + key, () => makeCanvas(L.pageW, L.pageH));
      const x = hctx(c); x.clearRect(0, 0, L.pageW, L.pageH);
      draw(x);
      gutter(x, side, L.pageW, L.pageH);
      return c;
    }

    function gutter(x, side, w, h) {
      const gr = side === 'left' ? x.createLinearGradient(w, 0, w * 0.82, 0) : x.createLinearGradient(0, 0, w * 0.18, 0);
      gr.addColorStop(0, 'rgba(60,30,8,.45)'); gr.addColorStop(0.35, 'rgba(60,30,8,.12)'); gr.addColorStop(1, 'rgba(60,30,8,0)');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }

    // Chiếu một tấm phẳng quay quanh gáy (spineX, cy). theta: 0 = nằm bên phải, PI = nằm bên trái.
    // curl > 0 làm mép ngoài đi trước (giấy cong). front/back: canvas hai mặt (back đã lật gương).
    function drawLeaf(ctx, opt) {
      const { spineX, cy, w, h, theta, curl = 0, front, back, inset = 0, shade = 1 } = opt;
      const strips = opt.strips || Math.max(24, Math.min(160, Math.ceil(w / 2.2)));
      const D = L.persp;
      let px = 0, pz = 0;
      const pts = [{ x: spineX, s: 1, z: 0 }];
      for (let i = 1; i <= strips; i++) {
        const u = i / strips;
        const th = clamp(theta + curl * Math.sin(u * PI * 0.5) * u, 0, PI);
        const du = w / strips;
        px += Math.cos(th) * du; pz += Math.sin(th) * du;
        const s = D / (D - pz);
        pts.push({ x: spineX + px * s, s, z: pz, th });
      }
      for (let i = 0; i < strips; i++) {
        const a = pts[i], b = pts[i + 1];
        const th = b.th;
        const showBack = th > PI / 2;
        const img = showBack ? back : front; if (!img) continue;
        const u0 = i / strips, u1 = (i + 1) / strips;
        const srcU0 = showBack ? 1 - u1 : u0;
        const sx = srcU0 * img.width, sw = img.width / strips;
        const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
        const dw = Math.max(0.6, x1 - x0 + 0.7);
        const s = (a.s + b.s) / 2, hh = h * s;
        ctx.drawImage(img, sx, 0, sw, img.height, x0, cy - hh / 2 - inset * s, dw, hh);
        // ánh sáng theo góc nghiêng: nghiêng ~90° thì tối, mặt hướng đèn sáng nhẹ
        if (shade) {
          const facing = Math.abs(Math.cos(th));
          const dark = (1 - facing) * 0.55 * shade;
          const lit = Math.max(0, Math.sin(th) * Math.cos(th) * (showBack ? -1 : 1)) * 0.22 * shade;
          if (dark > 0.01) { ctx.fillStyle = `rgba(20,10,4,${dark})`; ctx.fillRect(x0, cy - hh / 2 - inset * s, dw, hh); }
          if (lit > 0.01) { ctx.fillStyle = `rgba(255,236,190,${lit})`; ctx.fillRect(x0, cy - hh / 2 - inset * s, dw, hh); }
        }
      }
      return pts;
    }

    // Bóng mềm mà tấm đang lật đổ xuống trang bên dưới.
    function castShadow(ctx, spineX, cy, w, h, theta, toRight) {
      const lift = Math.sin(theta);
      if (lift < 0.02) return;
      const reach = Math.abs(Math.cos(theta)) * w + w * 0.25 * lift;
      const dir = toRight ? 1 : -1;
      const gr = ctx.createLinearGradient(spineX, 0, spineX + dir * reach, 0);
      gr.addColorStop(0, `rgba(30,14,4,${0.42 * lift})`); gr.addColorStop(0.55, `rgba(30,14,4,${0.22 * lift})`); gr.addColorStop(1, 'rgba(30,14,4,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(toRight ? spineX : spineX - reach, cy - h / 2, reach, h);
    }

    // ---------- Khung hình ----------
    function draw(ctx, W, H, st) {
      layout(W, H);
      const { pageW: pw, pageH: ph, m, boardW: bw, boardH: bh, stack } = L;
      ctx.save();
      // nền tối + quầng sáng ấm
      const dim = st.dim || 0;
      if (dim > 0) {
        ctx.fillStyle = `rgba(8,6,4,${0.62 * dim})`; ctx.fillRect(0, 0, W, H);
        const vg = ctx.createRadialGradient(L.cx, L.cy, Math.min(W, H) * 0.35, L.cx, L.cy, Math.hypot(W, H) * 0.62);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.55 * dim})`);
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        const gl = ctx.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, Math.max(W, H) * 0.6);
        gl.addColorStop(0, `rgba(255,190,110,${0.16 * dim})`); gl.addColorStop(1, 'rgba(255,190,110,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      }
      if (st.motes) drawMotes(ctx, st.motes, dim);
      if ((st.alpha || 0) <= 0) { ctx.restore(); return; }

      const open = st.cover; // 0 đóng .. PI mở
      const offX = -pw / 2 * (1 - clamp(open / PI));
      const bx = L.cx + offX + (st.x || 0) + (st.shakeX || 0), by = L.cy + (st.y || 0) + (st.shakeY || 0);
      const sc = st.scale || 1;
      // bóng sách trên "mặt bàn"
      const hgt = clamp(-(st.y || 0) / (ph * 0.4));
      ctx.save(); ctx.globalAlpha = st.alpha * (0.85 - hgt * 0.5);
      const shW = (bw + bw * clamp(open / PI)) * sc * (1 + hgt * 0.15), shH = bh * 0.16 * sc;
      const sg = ctx.createRadialGradient(L.cx + offX * 0.5, L.cy + bh * 0.52 * sc, 0, L.cx + offX * 0.5, L.cy + bh * 0.52 * sc, shW * 0.55);
      sg.addColorStop(0, 'rgba(0,0,0,.6)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.save(); ctx.translate(L.cx + offX * 0.5, L.cy + bh * 0.52 * sc); ctx.scale(1, shH / (shW * 0.55)); ctx.translate(-(L.cx + offX * 0.5), -(L.cy + bh * 0.52 * sc));
      ctx.fillRect(L.cx - shW, L.cy, shW * 2, bh * sc); ctx.restore();
      ctx.restore();

      ctx.translate(bx, by); ctx.rotate(st.rot || 0); ctx.scale(sc * (st.sqx || 1), sc * (st.sqy || 1));
      ctx.globalAlpha = st.alpha;
      const spineX = 0, cy = 0;

      // bìa sau + khối giấy (phải)
      ctx.drawImage(boardInside('back', 17), spineX, cy - bh / 2, bw, bh);
      for (let i = stack; i > 0; i -= 1) {
        ctx.fillStyle = i % 2 ? '#d9c497' : '#c9b080';
        ctx.fillRect(spineX, cy - ph / 2 + i * 0.6, pw + i * 0.55, ph);
      }
      ctx.fillStyle = 'rgba(80,50,20,.35)'; ctx.fillRect(spineX + pw, cy - ph / 2, stack * 0.55, ph + stack * 0.6);
      const openF = clamp(open / PI);
      const R = st.right, Lp = st.left;

      // trang phải hiện tại
      const rightPC = pageCanvases(R, 'right');
      const rightFace = faceCanvas('right', 'right', x => composePage(x, rightPC, st.inkRight == null ? 1 : st.inkRight, pw, ph));
      ctx.drawImage(rightFace, spineX, cy - ph / 2, pw, ph);
      // dấu ấn đóng xuống trang phải (nằm dưới bìa khi gập)
      if (st.stamp) drawStamp(ctx, st.stamp, pw, ph, spineX, cy);

      const leafFaces = lf => {
        const fr = pageCanvases(lf.front, 'right'), bk = pageCanvases(lf.back, 'left');
        return {
          front: faceCanvas('lf-f:' + lf.id, 'right', x => composePage(x, fr, lf.inkFront == null ? 1 : lf.inkFront, pw, ph)),
          back: faceCanvas('lf-b:' + lf.id, 'left', x => composePage(x, bk, lf.inkBack == null ? 1 : lf.inkBack, pw, ph))
        };
      };
      const drawCover = () => {
        const endC = faceCanvas('endpaper', 'left', x => x.drawImage(endpaper(), 0, 0, pw, ph));
        // mặt trong bìa = da + giấy lót, ghép thành một canvas cùng cỡ bìa (giấy lót sát gáy)
        const inside = cached('insideBoard', () => makeCanvas(bw, bh));
        const ix = hctx(inside); ix.clearRect(0, 0, bw, bh); ix.drawImage(boardInside('front-in', 29), 0, 0, bw, bh); ix.drawImage(endC, bw - pw, m, pw, ph);
        if (open < PI - 0.002) castShadow(ctx, spineX, cy, pw, ph, open, open < PI / 2);
        drawLeaf(ctx, { spineX, cy, w: bw, h: bh, theta: open, curl: 0, front: coverFront(), back: inside });
        // khóa cài vàng ở mép bìa (bật ra khi mở)
        if (open < 0.4 && (st.clasp || 0) < 1) drawClasp(ctx, spineX + bw * Math.cos(open), cy, bh, st.clasp || 0);
        // lóe sáng trượt trên bìa lúc chạm đất
        if (st.sheen > 0 && open < 1.2) sheen(ctx, spineX, cy, bw * Math.cos(open), bh, st.sheen);
      };

      // Thứ tự lớp như sách thật. Nửa trái: bìa nằm dưới cùng, rồi khối giấy, trang trái,
      // các tờ vừa lật (tờ lật sau nằm trên). Nửa phải: tờ sắp lật nằm dưới, bìa trên cùng.
      const leaves = st.leaves || [];
      const leftLeaves = leaves.filter(l => l.theta >= PI / 2).sort((a, b) => b.theta - a.theta);
      const rightLeaves = leaves.filter(l => l.theta < PI / 2).sort((a, b) => a.theta - b.theta);
      if (open >= PI / 2) {
        drawCover();
        if (openF > 0.7) {
          const lst = Math.round(stack * 0.6 * (st.leftStack || 0.6));
          for (let i = lst; i > 0; i--) { ctx.fillStyle = i % 2 ? '#d9c497' : '#c9b080'; ctx.fillRect(spineX - pw - i * 0.55, cy - ph / 2 + i * 0.6, pw, ph); }
        }
      }
      if (st.leftStatic && open >= PI / 2) {
        const leftPC = pageCanvases(Lp, 'left');
        const leftFace = faceCanvas('left', 'left', x => composePage(x, leftPC, st.inkLeft == null ? 1 : st.inkLeft, pw, ph));
        ctx.drawImage(leftFace, spineX - pw, cy - ph / 2, pw, ph);
      }
      for (const lf of leftLeaves) {
        const f = leafFaces(lf);
        drawLeaf(ctx, { spineX, cy, w: pw, h: ph, theta: lf.theta, curl: lf.curl || 0, front: f.front, back: f.back });
      }
      for (const lf of rightLeaves) {
        const f = leafFaces(lf);
        castShadow(ctx, spineX, cy, pw, ph, lf.theta, true);
        drawLeaf(ctx, { spineX, cy, w: pw, h: ph, theta: lf.theta, curl: lf.curl || 0, front: f.front, back: f.back });
      }
      // bóng của tờ đang nghiêng bên trái đổ lên trang trái
      for (const lf of leftLeaves) if (lf.theta < PI - 0.05) castShadow(ctx, spineX, cy, pw, ph, lf.theta, false);
      // gáy: rãnh tối giữa hai trang + gờ gáy lộ trên/dưới
      if (openF > 0.02) {
        const gw = pw * 0.07 * openF;
        const gg = ctx.createLinearGradient(spineX - gw, 0, spineX + gw, 0);
        gg.addColorStop(0, 'rgba(40,20,6,0)'); gg.addColorStop(0.5, `rgba(40,20,6,${0.5 * openF})`); gg.addColorStop(1, 'rgba(40,20,6,0)');
        ctx.fillStyle = gg; ctx.fillRect(spineX - gw, cy - ph / 2, gw * 2, ph);
        ctx.fillStyle = SPINE_CAP(); rr(ctx, spineX - m * 0.55, cy - bh / 2 - m * 0.12, m * 1.1, m * 0.9, m * 0.3); ctx.fill();
        rr(ctx, spineX - m * 0.55, cy + bh / 2 - m * 0.78, m * 1.1, m * 0.9, m * 0.3); ctx.fill();
        ctx.fillStyle = goldGrad(ctx, spineX - m, 0, spineX + m, 0);
        ctx.fillRect(spineX - m * 0.5, cy - bh / 2 + m * 0.2, m, m * 0.14); ctx.fillRect(spineX - m * 0.5, cy + bh / 2 - m * 0.34, m, m * 0.14);
      }

      // dải đánh dấu + tua rua (lắc theo quán tính)
      if (openF > 0.05) drawRibbon(ctx, spineX + pw * 0.035, cy - ph / 2, ph, st.ribbon || 0, openF);

      // lóe sáng quét qua trang khi mở
      if (st.sweep > 0 && st.sweep < 1) {
        const sx = lerp(-pw * 1.3, pw * 1.3, E.inOutCubic(st.sweep));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const sgr = ctx.createLinearGradient(sx - pw * 0.35, cy - ph / 2, sx + pw * 0.35, cy + ph / 2);
        sgr.addColorStop(0, 'rgba(255,220,150,0)'); sgr.addColorStop(0.5, `rgba(255,220,150,${0.22 * Math.sin(st.sweep * PI)})`); sgr.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = sgr; ctx.fillRect(-pw, cy - ph / 2, pw * 2, ph); ctx.restore();
      }

      if (open < PI / 2) drawCover();
      ctx.restore();

      if (st.particles && st.particles.length) drawParticles(ctx, st.particles);
      if (st.dust && st.dust.length) drawDust(ctx, st.dust);
    }

    function drawClasp(ctx, x, cy, bh, t) {
      const off = E.outCubic(t) * bh * 0.08, a = 1 - t;
      const k = images.coverClasp;
      if (art() && k && k.width) {
        // khóa đồng trong ảnh bìa: nằm đúng chỗ khi đóng, bật sang phải và mờ đi khi mở
        const bw = L.boardW, B = CLASP_BOX;
        ctx.save(); ctx.globalAlpha *= a;
        ctx.translate(x - bw + off, cy - bh / 2);
        ctx.rotate(E.outCubic(t) * 0.18);
        ctx.drawImage(k, bw * B.x, bh * B.y, bw * B.w, bh * B.h);
        ctx.restore();
        return;
      }
      ctx.save(); ctx.globalAlpha *= a; ctx.translate(x + off - bh * 0.03, cy);
      const w = bh * 0.1, h = bh * 0.16;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, -w * 0.5 + 1.5, -h / 2 + 2, w, h, w * 0.3); ctx.fill();
      ctx.fillStyle = goldGrad(ctx, 0, -h / 2, 0, h / 2); rr(ctx, -w * 0.5, -h / 2, w, h, w * 0.3); ctx.fill();
      ctx.strokeStyle = '#5a3208'; ctx.lineWidth = 1; ctx.stroke();
      const jade = ctx.createRadialGradient(-w * 0.08, -w * 0.08, 0, 0, 0, w * 0.3);
      jade.addColorStop(0, '#dfffee'); jade.addColorStop(0.5, '#3a9a72'); jade.addColorStop(1, '#0f3c2c');
      ctx.beginPath(); ctx.arc(0, 0, w * 0.26, 0, 2 * PI); ctx.fillStyle = jade; ctx.fill();
      ctx.restore();
    }

    function sheen(ctx, spineX, cy, w, h, t) {
      const x0 = spineX + Math.min(0, w), ww = Math.abs(w);
      const sx = x0 + lerp(-ww * 0.4, ww * 1.4, t);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, cy - h / 2, ww, h); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(sx - ww * 0.25, cy - h / 2, sx + ww * 0.25, cy + h / 2);
      const tone = art() ? '255,222,160' : '200,230,255', edge = art() ? '255,200,130' : '160,210,255';
      gr.addColorStop(0, `rgba(${edge},0)`); gr.addColorStop(0.5, `rgba(${tone},${0.28 * Math.sin(t * PI)})`); gr.addColorStop(1, `rgba(${edge},0)`);
      ctx.fillStyle = gr; ctx.fillRect(x0, cy - h / 2, ww, h); ctx.restore();
    }

    function drawRibbon(ctx, x, top, ph, swing, a) {
      ctx.save(); ctx.globalAlpha *= a;
      const len = ph * 1.08, wR = ph * 0.028;
      const ex = x + Math.sin(swing) * len * 0.25, ey = top + len * Math.cos(swing * 0.4);
      ctx.beginPath(); ctx.moveTo(x - wR / 2, top);
      ctx.quadraticCurveTo(x - wR / 2 + Math.sin(swing) * len * 0.06, top + len * 0.5, ex - wR / 2, ey);
      ctx.lineTo(ex + wR / 2, ey);
      ctx.quadraticCurveTo(x + wR / 2 + Math.sin(swing) * len * 0.06, top + len * 0.5, x + wR / 2, top);
      ctx.closePath();
      const rg = ctx.createLinearGradient(x - wR, 0, x + wR, 0); rg.addColorStop(0, '#6e0f08'); rg.addColorStop(0.5, '#c4291a'); rg.addColorStop(1, '#5a0c06');
      ctx.fillStyle = rg; ctx.fill();
      const tas = images.tassel;
      if (tas) {
        const th = ph * 0.32, tw = th * tas.width / tas.height;
        ctx.save(); ctx.translate(ex, ey - th * 0.08); ctx.rotate(-swing * 0.8);
        ctx.drawImage(tas, -tw / 2, 0, tw, th); ctx.restore();
      }
      ctx.restore();
    }

    function drawStamp(ctx, sp, pw, ph, spineX, cy) {
      const img = null; const t = sp.t;
      if (t <= 0) return;
      const x = spineX + pw * 0.5, y = cy + ph * 0.18;
      const size = pw * 0.52;
      // 0-.35: nhấc lên (đà), .35-.55: giáng xuống, va chạm .55, lan mực
      let s, a;
      if (t < 0.35) { const k = E.outCubic(t / 0.35); s = lerp(2.6, 2.9, k); a = k * 0.85; }
      else if (t < 0.55) { const k = E.inCubic((t - 0.35) / 0.2); s = lerp(2.9, 0.94, k); a = 0.85 + 0.15 * k; }
      else { const k = clamp((t - 0.55) / 0.45); s = 0.94 + 0.06 * E.outBack(k, 2.2); a = 1; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12 + (1 - clamp(t / 0.55)) * 0.2);
      if (t > 0.55) {
        // vòng mực lan
        const k = clamp((t - 0.55) / 0.35);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.5; ctx.strokeStyle = '#b2241a'; ctx.lineWidth = size * 0.04 * (1 - k);
        ctx.beginPath(); ctx.arc(0, 0, size * (0.5 + k * 0.45), 0, 2 * PI); ctx.stroke(); ctx.restore();
      }
      ctx.globalAlpha *= a;
      if (t < 0.55) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = size * 0.25 * (s - 0.9); ctx.shadowOffsetY = size * 0.12 * (s - 0.9); }
      if (t >= 0.55) ctx.globalCompositeOperation = 'multiply';
      drawSeal(ctx, size * s, img);
      ctx.restore();
    }

    function drawMotes(ctx, motes, dim) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const p of motes) {
        const a = p.a * dim; if (a <= 0.01) continue;
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        gr.addColorStop(0, `rgba(255,214,140,${a})`); gr.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = gr; ctx.fillRect(p.x - p.r * 3, p.y - p.r * 3, p.r * 6, p.r * 6);
      }
      ctx.restore();
    }

    function drawParticles(ctx, ps) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const p of ps) {
        const a = clamp(p.life / p.max) * p.a; if (a <= 0.01) continue;
        ctx.strokeStyle = `rgba(${p.c},${a})`; ctx.lineWidth = p.r;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); ctx.stroke();
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
        gr.addColorStop(0, `rgba(${p.c},${a * 0.8})`); gr.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = gr; ctx.fillRect(p.x - p.r * 3.2, p.y - p.r * 3.2, p.r * 6.4, p.r * 6.4);
      }
      ctx.restore();
    }

    function drawDust(ctx, ds) {
      ctx.save();
      for (const d of ds) {
        const k = 1 - clamp(d.life / d.max); const a = d.a * (1 - k) * Math.min(1, k * 6);
        if (a <= 0.01) continue;
        const r = d.r * (0.6 + k * 1.4);
        const gr = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r);
        gr.addColorStop(0, `rgba(196,170,130,${a})`); gr.addColorStop(0.6, `rgba(160,130,95,${a * 0.5})`); gr.addColorStop(1, 'rgba(160,130,95,0)');
        ctx.fillStyle = gr; ctx.fillRect(d.x - r, d.y - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Vòng gợi ý quanh nút cần bấm (sau khi gập sách): nét bút lông vàng xoay, nhịp thở.
    function drawHint(ctx, W, H, hint, now) {
      if (!hint || !hint.rect) return;
      const { x, y, w, h } = hint.rect; const a = hint.alpha == null ? 1 : hint.alpha; if (a <= 0) return;
      const cx = x + w / 2, cy = y + h / 2;
      const rx = w / 2 + 12, ry = h / 2 + 12;
      const t = now / 1000, breathe = 1 + Math.sin(t * 3.2) * 0.045;
      ctx.save(); ctx.globalAlpha = a;
      // quầng
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.6, cx, cy, Math.max(rx, ry) * 1.5);
      gr.addColorStop(0, 'rgba(255,200,90,0)'); gr.addColorStop(0.6, `rgba(255,190,80,${0.22 + Math.sin(t * 3.2) * 0.08})`); gr.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = gr; ctx.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4); ctx.restore();
      // nét bút xoay: 3 cung có đầu nhọn
      ctx.translate(cx, cy); ctx.scale(breathe, breathe);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a0 = t * 1.1 + i * (2 * PI / 3), len = 1.55;
        for (let k = 0; k < 10; k++) {
          const f = k / 10, aa = a0 + len * f, aa2 = a0 + len * (f + 0.1);
          ctx.lineWidth = 1 + 3.4 * Math.sin(f * PI);
          ctx.strokeStyle = `rgba(255,${214 - k * 4},${120 - k * 6},${0.95})`;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, aa, aa2); ctx.stroke();
        }
      }
      ctx.restore();
      // nhãn lụa chỉ dẫn
      if (hint.label) {
        ctx.save(); ctx.globalAlpha = a;
        const fs = 13; ctx.font = `700 ${fs}px ${FONT_UI}`;
        const tw = Math.min(W - 24, ctx.measureText(hint.label).width + 30), th = fs * 2.3;
        let lx = cx - tw / 2, ly = (cy - ry - th - 14 > 8) ? cy - ry - th - 14 : cy + ry + 14;
        lx = clamp(lx, 10, W - tw - 10);
        const bob = Math.sin(t * 2.4) * 2.5; ly += bob;
        ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        const pg = ctx.createLinearGradient(0, ly, 0, ly + th); pg.addColorStop(0, '#f6e6bd'); pg.addColorStop(1, '#e2c88e');
        ctx.fillStyle = pg; rr(ctx, lx, ly, tw, th, 6); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#9c2a14'; ctx.lineWidth = 1.5; rr(ctx, lx + 2.5, ly + 2.5, tw - 5, th - 5, 4); ctx.stroke();
        ctx.fillStyle = '#4a1606'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(hint.label, lx + tw / 2, ly + th / 2 + 1, tw - 20);
        ctx.restore();
      }
    }

    return { layout: (W, H, res) => layout(W, H, res), draw, drawHint, invalidate: () => cache.clear(), cacheKeys: () => [...cache.keys()] };
  }

  // ---------- Đạo diễn chuyển động ----------
  // Một timeline thuần (now → trạng thái khung hình), để trình duyệt và Node quay video dùng chung.
  function createDirector(renderer, opt) {
    const reduce = !!(opt && opt.reducedMotion);
    let seq = null; // {kind,t0,...}
    let spread = { left: null, right: null, leftStatic: false };
    let parts = [], dust = [], motes = [];
    let ribbon = 0, ribbonV = 0; let lastNow = null;
    let shake = { t0: -1, amp: 0, dur: 0 };
    const listeners = {};
    const emit = (n, d) => { (listeners[n] || []).forEach(f => f(d)); };
    const r = rng(77);
    let W = 0, H = 0;

    function burst(n, x, y, spd, color, life, size) {
      if (reduce) return;
      for (let i = 0; i < n; i++) {
        const a = r() * 2 * PI, v = spd * (0.35 + r());
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.3, life: life * (0.6 + r() * 0.6), max: life, r: size * (0.5 + r()), c: color, a: 0.9 });
      }
    }
    function puff(x, y, w) {
      if (reduce) return;
      for (let i = 0; i < 9; i++) dust.push({ x: x + (r() - 0.5) * w, y: y + (r() - 0.3) * 8, vx: (r() - 0.5) * 60 + (i % 2 ? 1 : -1) * 40, vy: -10 - r() * 20, r: 14 + r() * 22, life: 520 + r() * 300, max: 820, a: 0.28 });
    }
    function kick(amp, dur, t) { if (!reduce) shake = { t0: t, amp, dur }; }

    function openSeq(now, leftPage, rightPage, history) {
      const n = Math.max(1, Math.min(3, (history || []).length + 1));
      // tờ chạy theo bìa: tờ cuối cùng mang trang trái mới ở mặt sau
      const leaves = [];
      // Tờ thứ i mang trang phải của bước cũ ở mặt trước, trang trái của bước kế ở mặt sau.
      const hs = (history || []).slice(-(n - 1));
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        const h = hs[i], nx = hs[i + 1];
        leaves.push({ id: 'o' + i, front: last ? null : (h ? h.right : null), back: last ? leftPage : (nx ? nx.left : leftPage), start: 500 + i * 70, dur: 330 + i * 10 });
      }
      seq = { kind: 'open', t0: now, leaves, left: leftPage, right: rightPage, flags: {} };
      spread = { left: leftPage, right: rightPage, leftStatic: false };
    }
    function turnSeq(now, leftPage, rightPage) {
      const prev = spread;
      seq = { kind: 'turn', t0: now, from: prev, left: leftPage, right: rightPage, flags: {} };
    }
    function closeSeq(now, target) { seq = { kind: 'close', t0: now, target, flags: {} }; }
    function stampSeq(now) { seq = { kind: 'stamp', t0: now, flags: {} }; }

    function step(now) {
      const dt = lastNow == null ? 16 : Math.min(50, now - lastNow); lastNow = now;
      const st = { dim: 0, alpha: 0, cover: 0, scale: 1, y: 0, x: 0, rot: 0, left: spread.left, right: spread.right, leftStatic: spread.leftStatic, leaves: [], inkLeft: 1, inkRight: 1, clasp: 1, sheen: 0, sweep: 0 };
      const L = renderer.layout(W, H);
      if (!seq) { st.done = true; }
      else {
        const t = now - seq.t0, f = seq.flags;
        if (seq.kind === 'open') {
          const T = reduce ? 0.35 : 1;
          const tt = t / T;
          st.dim = E.outCubic(seg(tt, 0, 260));
          st.alpha = E.outQuad(seg(tt, 0, 120));
          // đà: nhấc nhẹ lên rồi rơi có trọng lượng
          if (tt < 90) { st.y = -L.pageH * 0.12 - E.outQuad(tt / 90) * L.pageH * 0.05; st.scale = 0.84; st.rot = -0.07; }
          else if (tt < 300) { const k = E.inQuad(seg(tt, 90, 300)); st.y = lerp(-L.pageH * 0.17, 0, k); st.scale = lerp(0.84, 1.02, k); st.rot = lerp(-0.07, 0.012, k); }
          else { const k = seg(tt, 300, 430); st.y = 0; st.scale = lerp(1.02, 1, E.outBack(k, 2)); st.rot = 0.012 * (1 - E.outCubic(k)); }
          // nén khi chạm đất
          if (tt >= 300 && tt < 400) { const k = Math.sin(seg(tt, 300, 400) * PI); st.sqx = 1 + 0.03 * k; st.sqy = 1 - 0.035 * k; }
          if (tt >= 300 && !f.impact) { f.impact = 1; kick(L.pageW * 0.022, 240, now); puff(L.cx - L.pageW / 2, L.cy + L.boardH * 0.5, L.boardW * 0.9); burst(16, L.cx - L.pageW / 2, L.cy + L.boardH * 0.46, 260, '255,206,120', 520, 1.6); ribbonV += 6; emit('impact', 'open'); }
          st.sheen = seg(tt, 280, 560);
          st.clasp = E.outCubic(seg(tt, 330, 440));
          // bìa: nhấc chậm, quay nhanh, vượt qua 180° một chút rồi lắng
          let cov;
          // khóa bật làm bìa hé ra một chút (đà), rồi bìa nặng nhấc lên, rơi phịch xuống bên trái
          if (tt < 420) cov = Math.sin(seg(tt, 330, 420) * PI * 0.5) * 0.07;
          else if (tt < 800) {
            const k = seg(tt, 420, 800);
            cov = k < 0.55 ? lerp(0.07, PI / 2, E.inOutCubic(k / 0.55)) : lerp(PI / 2, PI, E.inQuad((k - 0.55) / 0.45));
          } else {
            // nảy nhẹ sau cú rơi rồi nằm yên
            const k = seg(tt, 800, 1080);
            cov = PI - 0.1 * Math.abs(Math.sin(k * PI * 2)) * Math.pow(1 - k, 2);
          }
          st.cover = clamp(cov, 0, PI);
          for (const lf of seq.leaves) {
            const k = seg(tt, lf.start, lf.start + lf.dur);
            if (k <= 0) { st.leaves.push({ ...lf, theta: 0.001 }); continue; }
            const th = E.inOutCubic(k) * PI, curl = Math.sin(k * PI) * 0.55;
            if (k < 1) st.leaves.push({ ...lf, theta: th, curl });
          }
          const allDown = seq.leaves.every(lf => tt >= lf.start + lf.dur);
          st.leftStatic = allDown; spread.leftStatic = allDown;
          if (tt >= 800 && !f.thud) { f.thud = 1; kick(L.pageW * 0.008, 140, now); burst(10, L.cx - L.pageW, L.cy, 160, '255,226,160', 420, 1.2); ribbonV -= 3; emit('impact', 'cover'); }
          st.sweep = seg(tt, 560, 1000);
          st.inkLeft = seg(tt, 760, 1500); st.inkRight = seg(tt, 640, 1400);
          if (tt > 1500) st.settled = true;
        } else if (seq.kind === 'turn') {
          st.dim = 1; st.alpha = 1; st.cover = PI; st.leftStatic = true;
          const dur = reduce ? 220 : 560;
          const k = seg(t, 0, dur);
          // tờ đang lật: mặt trước = trang phải cũ, mặt sau = trang trái mới
          st.left = seq.from.left; st.right = seq.right;
          const th = k < 0.14 ? E.outQuad(k / 0.14) * 0.16 : 0.16 + E.inOutCubic((k - 0.14) / 0.86) * (PI - 0.16);
          const curl = Math.sin(k * PI) * 0.7;
          if (k < 1) st.leaves.push({ id: 't', front: seq.from.right, back: seq.left, theta: th, curl, inkBack: 1 });
          else { st.left = seq.left; spread = { left: seq.left, right: seq.right, leftStatic: true }; }
          st.inkRight = seg(t, dur * 0.4, dur + 700);
          if (k >= 1 && !f.land) { f.land = 1; ribbonV -= 2; emit('impact', 'turn'); }
          if (t > dur + 700) st.settled = true;
        } else if (seq.kind === 'stamp') {
          st.dim = 1; st.alpha = 1; st.cover = PI; st.leftStatic = true;
          const k = seg(t, 0, reduce ? 300 : 900);
          st.stamp = { t: k };
          if (k >= 0.55 && !f.hit) { f.hit = 1; kick(L.pageW * 0.03, 300, now); burst(26, L.cx + L.pageW * 0.5, L.cy + L.pageH * 0.18, 330, '255,120,80', 600, 1.8); burst(14, L.cx + L.pageW * 0.5, L.cy + L.pageH * 0.18, 220, '255,220,140', 500, 1.3); ribbonV += 5; emit('impact', 'stamp'); }
          spread.stamped = k >= 1;
          if (t > 1100) st.settled = true;
        } else if (seq.kind === 'close') {
          const dur = reduce ? 200 : 380;
          const k = seg(t, 0, dur);
          st.alpha = 1; st.dim = 1 - E.inQuad(seg(t, dur, dur + 260));
          // gập nặng, tăng tốc tới cuối (sập)
          st.cover = PI * (1 - E.inCubic(k));
          // trang trái gập theo bìa
          st.leftStatic = false;
          if (k < 1) st.leaves.push({ id: 'close', front: null, back: spread.left, theta: Math.max(0.0001, st.cover) });
          if (k >= 1 && !f.slam) { f.slam = 1; kick(L.pageW * 0.02, 200, now); puff(L.cx - L.pageW / 2, L.cy + L.boardH * 0.5, L.boardW); emit('impact', 'close'); }
          // khóa cài trượt về khớp lại khi sách sập
          st.clasp = 1 - E.outCubic(seg(t, dur, dur + 110));
          // bay về phía nút cần bấm
          const fly = E.inCubic(seg(t, dur + 40, dur + 300));
          const tgt = seq.target;
          if (tgt && fly > 0) {
            const tx = tgt.x + tgt.w / 2 - (L.cx - L.pageW / 2), ty = tgt.y + tgt.h / 2 - L.cy;
            st.x = tx * fly; st.y = ty * fly; st.scale = lerp(1, 0.12, fly); st.rot = -0.25 * fly;
          } else if (fly > 0) { st.scale = lerp(1, 0.8, fly); }
          st.alpha = 1 - E.inQuad(seg(t, dur + 160, dur + 300));
          if (t > dur + 320 && !f.end) { f.end = 1; if (tgt) burst(12, tgt.x + tgt.w / 2, tgt.y + tgt.h / 2, 180, '255,214,120', 480, 1.4); emit('closed'); }
          if (t > dur + 320) { st.alpha = 0; st.closed = true; }
          if (spread.stamped) st.stamp = { t: 1 };
        }
        if (seq.kind !== 'stamp' && spread.stamped && seq.kind !== 'close') st.stamp = { t: 1 };
      }
      // rung
      if (shake.t0 >= 0) {
        const k = (now - shake.t0) / shake.dur;
        if (k < 1) { const a = shake.amp * Math.pow(1 - k, 2); st.shakeX = Math.sin(now * 0.09) * a; st.shakeY = Math.cos(now * 0.113) * a * 0.7; }
      }
      // dải đánh dấu: con lắc tắt dần (đuổi theo chuyển động của sách)
      ribbonV += (-ribbon * 0.045 - ribbonV * 0.07) * (dt / 16); ribbon += ribbonV * 0.01 * (dt / 16);
      st.ribbon = ribbon;
      // hạt
      const s = dt / 1000;
      parts = parts.filter(p => (p.life -= dt) > 0); for (const p of parts) { p.x += p.vx * s; p.y += p.vy * s; p.vy += 520 * s; p.vx *= 0.985; }
      dust = dust.filter(d => (d.life -= dt) > 0); for (const d of dust) { d.x += d.vx * s; d.y += d.vy * s; d.vx *= 0.97; }
      if (!motes.length && W) for (let i = 0; i < 22; i++) motes.push({ x: r() * W, y: r() * H, r: 1 + r() * 2.2, vy: -6 - r() * 12, vx: (r() - 0.5) * 6, a: 0.2 + r() * 0.35, ph: r() * 6 });
      for (const m of motes) { m.y += m.vy * s; m.x += m.vx * s + Math.sin(now / 900 + m.ph) * 0.15; if (m.y < -10) { m.y = H + 10; m.x = r() * W; } }
      st.particles = parts; st.dust = dust; st.motes = reduce ? null : motes;
      return st;
    }

    return {
      resize(w, h, res) { W = w; H = h; motes = []; renderer.layout(w, h, res); },
      open: (now, l, rgt, hist) => openSeq(now, l, rgt, hist),
      turn: (now, l, rgt) => turnSeq(now, l, rgt),
      stamp: now => stampSeq(now),
      close: (now, target) => closeSeq(now, target),
      busy: () => !!seq && !seq.settledFlag,
      kind: () => (seq ? seq.kind : null),
      step,
      on(n, f) { (listeners[n] = listeners[n] || []).push(f); },
      reset() { seq = null; spread = { left: null, right: null, leftStatic: false }; parts = []; dust = []; }
    };
  }

  g.HonVietBookRenderer = Object.freeze({ create, createDirector, version: 1 });
})(typeof globalThis !== 'undefined' ? globalThis : window);
