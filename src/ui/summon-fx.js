/* Owner 2026-12-21: "phan trieu hoi vfx chua dep can lam lai". VFX cua man Trieu hoi, ve tren canvas 2D.
   Moi hinh lay tu atlas ve san (scripts/ui/build-summon-fx.py): tran phap, vong ngoc, cot sang, song xung kich,
   manh ngoc, khoi, set, an Thien Menh. Luc chay chi doi, xoay, co gian, nhuom mau va lam mo dan; khong ve hinh hoc
   tran, khong ctx.filter, khong shadowBlur, khong chop trang (docs/VFX-HUONG-DAN-CHI-TIET.md muc 0.4 va 1).
   Bon nhip khi goi: gong (tran phap bung sang, hon ngoc xoay vao tam, mau nang bac giua chung), phong (cot sang
   phut len, song xung kich, manh ngoc vang ra roi lai co trong luong), cao trao rieng theo bac (S: hon ngoc xoan
   oc quanh cot; SR: ba tia set tim giang xuong; SSR: an Thien Menh no sau cot, tia sang, la vang roi), du am
   (cot tan dan, than hong bay len, khoi lan). Logic goi tuong, ti le, gia va bao hiem khong doi. */
(() => {
  if (typeof document === 'undefined') return;
  const ATLAS = {"src":"assets/ui/summon/summon-fx-2dafb92d.webp","cells":{"bolt0":[1288,0,160,512],"bolt1":[774,514,160,512],"ember":[954,1286,48,48],"orbB":[1322,514,192,192],"orbC":[1322,708,192,192],"petal0":[1004,1286,40,40],"petal1":[1046,1286,40,40],"pillarB":[0,0,128,768],"pillarC":[130,0,128,768],"rays":[386,1028,384,384],"ringB":[936,514,384,384],"ringC":[936,900,384,384],"runeA":[260,0,512,512],"runeB":[774,0,512,512],"seal":[260,514,512,512],"shard0":[838,1158,56,56],"shard1":[838,1216,56,56],"shard2":[838,1274,56,56],"shard3":[896,1286,56,56],"shock":[0,1028,384,384],"smoke0":[1322,902,192,192],"smoke1":[1322,1096,192,192],"streak":[1088,1286,128,24],"wisp0":[772,1028,64,128],"wisp1":[838,1028,64,128],"wisp2":[772,1158,64,128]}};
  // Bang mau theo bac. Mau loi (l) chan tran 0,9 de chong cong khong thanh trang.
  const PAL = {
    w: { b: [64, 232, 196], l: [176, 230, 212] },   // ngoc (S, manh)
    p: { b: [172, 104, 255], l: [206, 182, 230] },  // tim (SR)
    g: { b: [255, 176, 56], l: [230, 210, 150], a: [255, 92, 44] } // vang kim + do (SSR)
  };
  // Mau the tren dai bia (giu dung mau vien the dang co: S tim, SR vang, SSR do cam).
  const CARD = { w: [196, 136, 255], p: [255, 204, 92], g: [255, 112, 56] };
  // Toa do theo khung anh altar-panel.webp (768x1376).
  const PW = 768, ALT = { x: 385, y: 612 }, RING_RX = 146, SQ = 0.425;
  const WIN = [60, 238, 652, 797];
  const HOLES = [[158, 334, 126, 146], [322, 334, 126, 146], [486, 334, 126, 146], [225, 951, 322, 73], [578, 961, 122, 60]];

  let img = null, loading = null;
  const tints = new Map();
  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const easeOut = p => 1 - Math.pow(1 - clamp01(p), 3);
  const easeIn = p => Math.pow(clamp01(p), 2.2);
  const expoOut = p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(p));
  const backOut = p => { p = clamp01(p); const s = 1.9; return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); };
  const win = (t, a, b) => clamp01((t - a) / (b - a));

  function load() {
    if (img) return Promise.resolve(true);
    if (loading) return loading;
    loading = new Promise(res => {
      const i = new Image();
      i.decoding = 'async';
      i.onload = () => { img = i; res(true); };
      i.onerror = () => { loading = null; res(false); };
      i.src = ATLAS.src;
    });
    return loading;
  }
  // Nhuom mot o atlas mot lan (khong phai moi khung): mask trang -> mau.
  function tint(cell, rgb) {
    const key = cell + ':' + rgb.join(',');
    let c = tints.get(key);
    if (c) return c;
    const [x, y, w, h] = ATLAS.cells[cell];
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, x, y, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    g.fillRect(0, 0, w, h);
    tints.set(key, c);
    return c;
  }
  function release(keepJade) {
    const jade = PAL.w.b.join(',') + '|' + PAL.w.l.join(',');
    for (const k of [...tints.keys()]) {
      const rgb = k.split(':')[1];
      if (!keepJade || !jade.split('|').includes(rgb)) tints.delete(k);
    }
  }

  // Ve mot o: tam (x,y), rong w cao h, xoay rot, ep dep sy (phoi canh mat dai), alpha a, che do tron comp.
  function put(S, src, x, y, w, h, o) {
    if (!src) return;
    const a = o && o.a != null ? o.a : 1;
    if (a <= 0.003 || w <= 0.5 || h <= 0.5) return;
    const g = S.g, k = S.k, rot = (o && o.rot) || 0, sy = (o && o.sy) || 1;
    const c = Math.cos(rot), s = Math.sin(rot);
    g.globalAlpha = a > 1 ? 1 : a;
    g.globalCompositeOperation = (o && o.comp) || 'lighter';
    g.setTransform(k * c, k * sy * s, -k * s, k * sy * c, k * (x + S.dx), k * (y + S.dy));
    const ox = o && o.ox != null ? o.ox : 0.5, oy = o && o.oy != null ? o.oy : 0.5;
    if (src.cell) {
      const [sx, sy0, sw, sh] = ATLAS.cells[src.cell];
      g.drawImage(img, sx, sy0, sw, sh, -w * ox, -h * oy, w, h);
    } else g.drawImage(src, -w * ox, -h * oy, w, h);
  }
  const raw = cell => ({ cell });

  function surface(cv, units) {
    const pxr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(cv.clientWidth * pxr)), H = Math.max(1, Math.round(cv.clientHeight * pxr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    return { cv, g, k: W / units, W, H, dx: 0, dy: 0 };
  }
  function clear(S) {
    S.g.setTransform(1, 0, 0, 1, 0, 0);
    S.g.globalAlpha = 1;
    S.g.globalCompositeOperation = 'source-over';
    S.g.clearRect(0, 0, S.W, S.H);
  }
  // Cua so toi cua te dan; cac o vat pham va nut goi duoc khoet ra nen hieu ung nam sau chung.
  function clipPanel(S, holes) {
    const g = S.g;
    g.save();
    g.setTransform(S.k, 0, 0, S.k, 0, 0);
    g.beginPath();
    g.rect(WIN[0], WIN[1], WIN[2], WIN[3]);
    if (holes) for (const [x, y, w, h] of HOLES) g.rect(x, y, w, h);
    g.clip('evenodd');
  }

  // ---------------- luc cho: tran phap tho, vong ngoc song, hon ngoc bay len ----------------
  const idle = { raf: 0, last: 0, t0: 0, motes: [], mist: [], busy: false };
  function idleCanvas() {
    const root = document.getElementById('hvSummonRoot');
    if (!root || root.hidden || !root.classList.contains('is-open')) return null;
    if (document.getElementById('hvSumReveal') || document.hidden) return null;
    return root.querySelector('.hva-panel .hva-fx');
  }
  function newMote(T, born) {
    const a = rnd(0, Math.PI * 2), back = Math.sin(a) < 0;
    return {
      a, back, t0: born ? T - rnd(0, 3) : T, life: rnd(2.6, 4.2),
      x: ALT.x + Math.cos(a) * RING_RX * rnd(0.85, 1.05), y: ALT.y + Math.sin(a) * RING_RX * SQ,
      rise: rnd(90, 210), sway: rnd(6, 18), ph: rnd(0, 6.28), size: (back ? 0.7 : 1) * rnd(16, 30),
      wisp: Math.random() < 0.4 ? 'wisp' + ((Math.random() * 3) | 0) : null
    };
  }
  function idleFrame(S, T) {
    const J = PAL.w;
    clear(S);
    clipPanel(S, true);
    const breathe = 0.5 + 0.5 * Math.sin(T * 1.6);
    // vet sang troi xuong mat dai
    put(S, tint('pillarB', J.b), 330, 610, 56, 320, { a: 0.1 + 0.08 * Math.sin(T * 0.9), oy: 1 });
    put(S, tint('pillarB', J.b), 452, 610, 44, 270, { a: 0.09 + 0.08 * Math.sin(T * 1.2 + 2), oy: 1 });
    // tran phap tren mat dai va tren vanh da
    put(S, tint('runeB', J.b), ALT.x, ALT.y + 6, 470, 470, { rot: -T * 0.05, sy: SQ, a: 0.16 + 0.08 * breathe });
    put(S, tint('runeA', J.b), ALT.x, ALT.y, 262, 262, { rot: T * 0.09, sy: SQ, a: 0.34 + 0.14 * breathe });
    // vong ngoc dang co tren anh: cho no song (tho va chay sang quanh vong)
    put(S, tint('ringB', J.b), ALT.x, ALT.y, 372, 372, { rot: T * 0.3, sy: SQ, a: 0.38 + 0.24 * breathe });
    put(S, tint('ringC', J.l), ALT.x, ALT.y, 372, 372, { rot: -T * 0.45, sy: SQ, a: 0.22 + 0.2 * breathe });
    // suong mong quanh chan dai
    for (const m of idle.mist) {
      const x = ((m.x + T * m.v) % 760 + 760) % 760 + 4;
      put(S, raw(m.cell), x, m.y, m.w, m.w * 0.5, { comp: 'screen', a: m.a * (0.75 + 0.25 * Math.sin(T * 0.7 + m.ph)) });
    }
    // hon ngoc bay len tu vong
    for (let i = 0; i < idle.motes.length; i++) {
      let m = idle.motes[i];
      let p = (T - m.t0) / m.life;
      if (p >= 1) { m = idle.motes[i] = newMote(T, false); p = 0; }
      const fade = Math.min(1, p * 5) * (1 - easeIn(p));
      const x = m.x + Math.sin(T * 1.4 + m.ph) * m.sway * p;
      const y = m.y - m.rise * easeOut(p) - 4;
      const a = (m.back ? 0.6 : 1) * fade;
      if (m.wisp) put(S, tint(m.wisp, J.b), x, y, m.size * 0.9, m.size * 1.8, { rot: Math.PI, a: a * 0.8 });
      put(S, tint('ember', J.b), x, y, m.size, m.size, { a });
      put(S, tint('ember', J.l), x, y, m.size * 0.45, m.size * 0.45, { a: a * 0.8 });
    }
    S.g.restore();
  }
  function idleTick(now) {
    idle.raf = 0;
    if (idle.busy) return;
    const cv = idleCanvas();
    if (!cv || !img) return;
    idle.raf = requestAnimationFrame(idleTick);
    if (now - idle.last < 31) return; // 30 hinh/giay la du cho canh cho, do pin tren dien thoai
    idle.last = now;
    if (!idle.t0) idle.t0 = now;
    const S = surface(cv, PW);
    idleFrame(S, (now - idle.t0) / 1000);
  }
  function idleStart() {
    if (idle.busy || idle.raf) return;
    if (!idleCanvas()) return;
    load().then(ok => {
      if (!ok || idle.busy || idle.raf) return;
      release(true);
      // moi lan mo lai man: dat lai dong ho va hat, de hat khong sinh dong loat
      idle.t0 = 0;
      idle.motes = Array.from({ length: 22 }, () => newMote(0, true));
      if (!idle.mist.length) idle.mist = Array.from({ length: 4 }, (_, i) => ({ cell: 'smoke' + (i % 2), x: i * 190 + rnd(0, 60), y: rnd(890, 925), w: rnd(220, 300), v: rnd(6, 12) * (i % 2 ? 1 : -1), a: rnd(0.16, 0.24), ph: rnd(0, 6) }));
      if (reduce()) { const cv = idleCanvas(); if (cv) idleFrame(surface(cv, PW), 1.2); return; }
      idle.raf = requestAnimationFrame(idleTick);
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) idleStart(); });

  // ---------------- luc goi: bon nhip theo bac ----------------
  function charge(best, panel) {
    best = best === 'g' || best === 'p' ? best : 'w';
    return new Promise(done => {
      const cv = panel && panel.querySelector('.hva-fx');
      if (!cv) { done(); return; }
      let settled = false;
      const finish = () => { if (settled) return; settled = true; idle.busy = false; done(); };
      idle.busy = true;
      if (idle.raf) { cancelAnimationFrame(idle.raf); idle.raf = 0; }
      // atlas chua tai kip thi bo qua hieu ung, khong de nguoi choi cho
      const guard = setTimeout(finish, 1500);
      load().then(ok => {
        if (settled) return;
        clearTimeout(guard);
        if (!ok) { finish(); return; }
        run(best, panel, cv, finish);
      });
    });
  }

  function run(best, panel, cv, finish) {
    const short = reduce();
    const TOTAL = short ? 0.7 : { w: 2.35, p: 2.7, g: 3.1 }[best];
    const tR = short ? 0.25 : 1.1;            // luc phong
    const tC = tR + 0.32;                       // cao trao
    const flares = short ? [] : [best !== 'w' && { t: 0.55, pal: 'p' }, best === 'g' && { t: 0.86, pal: 'g' }].filter(Boolean);
    const palAt = t => { let k = 'w'; for (const f of flares) if (t >= f.t) k = f.pal; return k; };
    const FIN = PAL[best];
    // hat
    const gather = short ? [] : Array.from({ length: 26 }, () => ({
      a0: rnd(0, 6.283), r0: rnd(230, 360), d: rnd(0, 0.42), dur: rnd(0.48, 0.62), turn: rnd(1.2, 2.2) * (Math.random() < 0.5 ? 1 : -1), len: rnd(34, 58)
    }));
    const shards = short ? [] : Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 6.283 + rnd(-0.2, 0.2);
      return {
        a, cell: 'shard' + (i % 4), x: ALT.x + Math.cos(a) * RING_RX * rnd(0.9, 1.15), y: ALT.y + Math.sin(a) * RING_RX * SQ,
        vx: Math.cos(a) * rnd(110, 360), vy: -rnd(520, 920), spin: rnd(-12, 12), size: rnd(16, 32),
        floor: ALT.y + Math.sin(a) * RING_RX * SQ + 40 + 110 * Math.max(0, Math.sin(a))
      };
    });
    const puffs = short ? [] : Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * 6.283 + rnd(-0.3, 0.3);
      return { cell: 'smoke' + (i % 2), a, v: rnd(70, 150), w0: rnd(110, 150), rot: rnd(0, 6.28) };
    });
    const sparks = [];
    const burst = (t0, n, x, y, pal, sp, up) => {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 6.283);
        sparks.push({ t0, x, y, vx: Math.cos(a) * rnd(sp * 0.5, sp), vy: Math.sin(a) * rnd(sp * 0.5, sp) * 0.5 - rnd(0, up), life: rnd(0.4, 0.75), size: rnd(8, 16), pal });
      }
    };
    flares.forEach(f => burst(f.t, f.pal === 'g' ? 22 : 14, ALT.x, ALT.y, f.pal, 420, 260));
    if (!short) burst(tR, 18, ALT.x, ALT.y - 10, best, 520, 420);
    const bolts = best === 'p' && !short ? [-2.35, -0.6, 1.95].map((a, i) => ({
      t0: tC + i * 0.14, cell: 'bolt' + (i % 2), tx: ALT.x + Math.cos(a) * RING_RX * 1.05, ty: ALT.y + Math.sin(a) * RING_RX * SQ,
      sx: ALT.x + Math.cos(a) * 120 + rnd(-40, 40), sy: WIN[1] - 10
    })) : [];
    bolts.forEach(b => burst(b.t0, 10, b.tx, b.ty, 'p', 360, 300));
    const helix = best === 'w' && !short ? Array.from({ length: 16 }, (_, i) => ({ t0: tC - 0.1 + i * 0.05, ph: i * 2.1, cell: 'wisp' + (i % 3) })) : [];
    const petals = best === 'g' && !short ? Array.from({ length: 30 }, () => ({
      t0: tC + rnd(0, 0.6), x: rnd(90, 680), y: rnd(220, 300), vy: rnd(150, 260), sway: rnd(18, 42), ph: rnd(0, 6.28), spin: rnd(-4, 4), size: rnd(14, 24), cell: 'petal' + ((Math.random() * 2) | 0)
    })) : [];
    const motes = short ? [] : Array.from({ length: 24 }, () => ({ t0: tC + rnd(0, 0.9), x: ALT.x + rnd(-45, 45), y: rnd(330, 600), vy: rnd(40, 95), sway: rnd(6, 18), ph: rnd(0, 6), size: rnd(9, 17) }));

    let theta = 0, last = performance.now(), shook = false, washed = false;
    const t0 = performance.now();
    function frame(now) {
      if (!cv.isConnected) { finish(); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000;
      const S = surface(cv, PW);
      const CUR = PAL[palAt(t)];
      // quan tinh: tran phap quay nhanh dan khi gong, cham dan sau khi phong
      const w = t < tR ? 0.5 + 5.2 * easeIn(t / tR) : 5.7 * Math.exp(-(t - tR) * 1.7);
      theta += w * dt;
      // rung nho moi lan nang bac
      S.dx = S.dy = 0;
      for (const f of flares) { const q = t - f.t; if (q > 0 && q < 0.16) { const m = (1 - q / 0.16) * (f.pal === 'g' ? 4 : 3); S.dx = rnd(-m, m); S.dy = rnd(-m, m); } }
      clear(S);
      const endFade = 1 - win(t, TOTAL - 0.45, TOTAL);
      // canh: toi ca khung, chi con te dan
      clipPanel(S, false);
      S.g.setTransform(1, 0, 0, 1, 0, 0);
      S.g.globalCompositeOperation = 'source-over';
      S.g.globalAlpha = 0.5 * easeOut(t / 0.4);
      S.g.fillStyle = '#050403';
      S.g.fillRect(0, 0, S.W, S.H);
      S.g.restore();

      clipPanel(S, true);
      // cao trao SSR: tia sang va an Thien Menh sau cot
      if (best === 'g' && t > tC - 0.05) {
        const q = t - tC;
        put(S, tint('rays', PAL.g.b), ALT.x, 440, 1050, 1050, { rot: q * 0.16, a: 0.5 * easeOut(q / 0.35) * endFade });
        put(S, tint('rays', PAL.g.a), ALT.x, 440, 760, 760, { rot: -q * 0.22, a: 0.3 * easeOut(q / 0.35) * endFade });
        const ss = 110 + 470 * backOut(q / 0.55);
        put(S, tint('seal', PAL.g.b), ALT.x, 440, ss, ss, { rot: -q * 0.25, a: 0.75 * easeOut(q / 0.25) * endFade });
        put(S, tint('seal', PAL.g.l), ALT.x, 440, ss, ss, { rot: -q * 0.25, a: 0.35 * Math.exp(-q * 3) });
      }
      // tran phap vanh ngoai va mat dai
      const grow = t < tR ? 0.82 + 0.18 * easeOut(t / 0.6) - 0.08 * win(t, tR - 0.18, tR) : 1 + 0.16 * Math.exp(-(t - tR) * 6) * Math.cos((t - tR) * 17);
      let flareA = 0;
      for (const f of flares) { const q = t - f.t; if (q > 0) flareA += 0.6 * Math.exp(-q * 9); }
      const runeA = (0.25 + 0.7 * easeOut(t / tR)) * (1 - win(t, tC + 0.25, TOTAL)) + flareA;
      put(S, tint('runeB', CUR.b), ALT.x, ALT.y + 6, 470 * grow, 470 * grow, { rot: -theta * 0.6, sy: SQ, a: runeA * 0.75 });
      put(S, tint('runeA', CUR.b), ALT.x, ALT.y, 270 * grow, 270 * grow, { rot: theta, sy: SQ, a: runeA });
      put(S, tint('runeA', CUR.l), ALT.x, ALT.y, 270 * grow, 270 * grow, { rot: theta, sy: SQ, a: runeA * 0.35 });
      const ringA = (0.35 + 0.6 * easeOut(t / tR)) * (1 - win(t, tC, TOTAL)) + flareA;
      put(S, tint('ringB', CUR.b), ALT.x, ALT.y, 372 * grow, 372 * grow, { rot: theta * 0.4, sy: SQ, a: ringA });
      put(S, tint('ringC', CUR.l), ALT.x, ALT.y, 372 * grow, 372 * grow, { rot: -theta * 0.5, sy: SQ, a: ringA * 0.7 });
      // khoi lan ra sau cu phong
      for (const p of puffs) {
        const q = t - tR; if (q < 0) continue;
        const life = win(q, 0, 1.6);
        const d = RING_RX * 0.9 + p.v * easeOut(q / 1.6) * 1.6;
        const s = p.w0 * (0.7 + 1.1 * life);
        put(S, raw(p.cell), ALT.x + Math.cos(p.a) * d, ALT.y + Math.sin(p.a) * d * SQ - 10 - 25 * life, s, s * 0.6, { rot: p.rot + q * 0.3, comp: 'screen', a: 0.42 * Math.min(1, q * 8) * (1 - life) });
      }
      // cot sang
      if (t >= tR) {
        const q = t - tR;
        const h = 760 * expoOut(q / 0.14);
        const fade = (1 - win(t, tC + 0.35, TOTAL - 0.1));
        const wob = 1 + 0.05 * Math.sin(t * 47) + 0.035 * Math.sin(t * 29);
        const wd = (150 + 130 * Math.exp(-q * 8)) * (1 - 0.6 * win(t, tC + 0.2, TOTAL)) * wob;
        put(S, tint('pillarB', FIN.b), ALT.x, ALT.y + 22, wd * 1.9, h, { oy: 1, a: 0.45 * fade });
        put(S, tint('pillarB', FIN.b), ALT.x, ALT.y + 22, wd, h, { oy: 1, a: 0.9 * fade });
        put(S, tint('pillarC', FIN.l), ALT.x, ALT.y + 22, wd * 0.9, h, { oy: 1, a: 0.85 * fade });
      }
      // hon ngoc xoay vao tam (gong)
      for (const s of gather) {
        const p = (t - s.d) / s.dur; if (p <= 0 || p >= 1) continue;
        const pos = q => { const e = easeIn(q); const r = s.r0 * (1 - e); const a = s.a0 + s.turn * e; return [ALT.x + Math.cos(a) * r, ALT.y - 70 * (1 - e) + Math.sin(a) * r * 0.62]; };
        const [x, y] = pos(p), [x2, y2] = pos(Math.min(1, p + 0.04));
        const rot = Math.atan2(y2 - y, x2 - x);
        const a = Math.min(1, p * 4) * 0.95;
        const pp = PAL[palAt(t)];
        put(S, tint('streak', pp.b), x, y, s.len * (0.6 + p), 11, { rot, ox: 0.92, a });
        put(S, tint('ember', pp.l), x, y, 11, 11, { a });
      }
      // loi nang luong o tam dai
      {
        let os = 0, oa = 0;
        if (t < tR) { os = 28 + 110 * easeIn(t / tR); oa = 0.35 + 0.65 * easeIn(t / tR); os *= 1 + 0.08 * Math.sin(t * 30); }
        else { const q = t - tR; os = 150 + 170 * Math.exp(-q * 7); oa = (1 - win(t, tC + 0.3, TOTAL)) ; if (q > tC - tR) os += 70 * Math.exp(-(q - (tC - tR)) * 8); }
        put(S, tint('orbB', CUR.b), ALT.x, ALT.y - 4, os * 1.6, os * 1.1, { a: oa * 0.9 });
        put(S, tint('orbC', CUR.l), ALT.x, ALT.y - 4, os * 0.8, os * 0.55, { a: oa * 0.8 });
      }
      // song xung kich tren mat dai
      const ring = (ts, from, to, dur, rgb, a0) => {
        const q = (t - ts) / dur; if (q <= 0 || q >= 1) return;
        const s = from + (to - from) * easeOut(q);
        put(S, tint('shock', rgb), ALT.x, ALT.y + 4, s, s, { sy: SQ, a: a0 * Math.pow(1 - q, 1.4) });
      };
      flares.forEach(f => ring(f.t, 180, 520, 0.35, PAL[f.pal].b, 0.8));
      ring(tR, 140, 1150, 0.6, FIN.b, 1);
      ring(tR + 0.1, 90, 760, 0.5, FIN.l, 0.7);
      if (best === 'g') ring(tC, 220, 1500, 0.75, PAL.g.a, 0.9);
      if (best === 'w') ring(tC, 160, 900, 0.6, PAL.w.l, 0.6);
      // SR: ba tia set tim giang xuong vanh dai
      for (const b of bolts) {
        const q = t - b.t0; if (q < 0 || q > 0.2) continue;
        const flick = [1, 0.35, 1, 0.55, 0.9, 0.2][Math.min(5, (q / 0.034) | 0)];
        const dx = b.tx - b.sx, dy = b.ty - b.sy, L = Math.hypot(dx, dy);
        const rot = Math.atan2(dy, dx) - Math.PI / 2;
        put(S, tint(b.cell, PAL.p.b), b.sx, b.sy, 300, L, { rot, oy: 0, a: flick });
        put(S, tint(b.cell, PAL.p.b), b.sx, b.sy, 220, L, { rot, oy: 0, a: flick });
        put(S, tint(b.cell, PAL.p.l), b.sx, b.sy, 150, L, { rot, oy: 0, a: flick * 0.8 });
        put(S, tint('orbB', PAL.p.b), b.tx, b.ty, 150, 100, { a: flick });
        put(S, tint('orbC', PAL.p.l), b.tx, b.ty, 70, 45, { a: flick });
        put(S, tint('shock', PAL.p.b), b.tx, b.ty, 60 + 600 * q, 60 + 600 * q, { sy: SQ, a: 1 - q / 0.2 });
      }
      // S: hon ngoc xoan oc quanh cot
      for (const hx of helix) {
        const q = (t - hx.t0) / 0.95; if (q <= 0 || q >= 1) continue;
        const ang = hx.ph + q * 7.5, back = Math.sin(ang) < 0;
        const x = ALT.x + Math.cos(ang) * 105 * (1 - 0.4 * q), y = ALT.y - 10 - 340 * easeOut(q);
        const a = Math.min(1, q * 6) * (1 - q * q) * (back ? 0.55 : 1);
        put(S, tint(hx.cell, PAL.w.b), x, y, back ? 30 : 42, back ? 60 : 84, { rot: Math.PI + Math.cos(ang) * 0.5, a });
        put(S, tint(hx.cell, PAL.w.l), x, y, back ? 16 : 22, back ? 34 : 46, { rot: Math.PI + Math.cos(ang) * 0.5, a: a * 0.7 });
        put(S, tint('ember', PAL.w.l), x, y + 18, 18, 18, { a });
      }
      // SSR: la vang roi
      for (const p of petals) {
        const q = t - p.t0; if (q < 0) continue;
        const y = p.y + p.vy * q, x = p.x + Math.sin(q * 2.2 + p.ph) * p.sway;
        const a = Math.min(1, q * 4) * endFade;
        put(S, tint(p.cell, PAL.g.b), x, y, p.size, p.size * 1.3, { rot: p.ph + q * p.spin, a: a * 0.9 });
        put(S, tint(p.cell, PAL.g.l), x, y, p.size * 0.6, p.size * 0.8, { rot: p.ph + q * p.spin, a: a * 0.5 });
      }
      // tia lua bung ra
      for (const s of sparks) {
        const q = t - s.t0; if (q < 0 || q > s.life) continue;
        const k = q / s.life, x = s.x + s.vx * q, y = s.y + s.vy * q + 380 * q * q;
        const pp = PAL[s.pal];
        put(S, tint('ember', pp.b), x, y, s.size, s.size, { a: 1 - k });
        put(S, tint('ember', pp.l), x, y, s.size * 0.45, s.size * 0.45, { a: 1 - k });
      }
      // du am: than hong bay len theo cot
      for (const m of motes) {
        const q = t - m.t0; if (q < 0) continue;
        const k = win(t, m.t0, TOTAL);
        const x = m.x + Math.sin(q * 2 + m.ph) * m.sway, y = m.y - m.vy * q;
        put(S, tint('ember', FIN.b), x, y, m.size, m.size, { a: Math.min(1, q * 5) * (1 - k) });
      }
      // manh ngoc vang ra, roi lai co trong luong
      for (const s of shards) {
        const q = t - tR; if (q < 0) continue;
        let x = s.x + s.vx * q, y = s.y + s.vy * q + 1300 * q * q, a = 1, rot = s.spin * q;
        if (y > s.floor && s.vy + 2600 * q > 0) {
          // da cham dat: nam yen roi mo dan
          const tl = (s.vy * -1 + Math.sqrt(s.vy * s.vy + 4 * 1300 * (s.floor - s.y))) / 2600;
          x = s.x + s.vx * tl; y = s.floor; rot = s.spin * tl; a = 1 - win(q, tl, tl + 0.35);
        }
        put(S, raw(s.cell), x, y, s.size, s.size, { rot, comp: 'source-over', a: a * Math.min(1, q * 12) });
      }
      S.g.restore();

      if (!shook && t >= tR) {
        shook = true;
        panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
        if (navigator.vibrate) navigator.vibrate(best === 'g' ? [30, 20, 70] : best === 'p' ? [24, 16, 30] : 20);
      }
      if (!washed && t >= TOTAL - 0.32) { washed = true; wash(best, short); }
      if (t < TOTAL) { requestAnimationFrame(frame); return; }
      clear(S);
      finish();
    }
    requestAnimationFrame(frame);
  }

  // Chuyen sang man lo tuong bang mot man mau cua bac (khong trang), roi tan dan tren man lo tuong.
  function wash(best, short) {
    const c = PAL[best].b;
    const el = document.createElement('div');
    el.className = 'hva-wash';
    el.style.background = `radial-gradient(circle at 50% 44%,rgba(${c[0]},${c[1]},${c[2]},.62),rgba(${c[0] >> 2},${c[1] >> 2},${c[2] >> 2},.86) 46%,rgba(6,4,3,.96) 82%)`;
    document.body.append(el);
    const a = el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.36 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: short ? 450 : 980, easing: 'ease-in-out' });
    a.onfinish = () => el.remove();
    setTimeout(() => el.remove(), 1600);
  }

  // ---------------- man lo tuong: cot sang don the SSR, bui va vong sang khi the cham dai ----------------
  function stageFx(stage) {
    const cv = document.createElement('canvas');
    cv.className = 'hsv-fx';
    stage.append(cv);
    const items = [];
    let raf = 0;
    load();
    const box = el => {
      const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { x: r.left - s.left + r.width / 2, y: r.bottom - s.top, w: r.width, h: r.height, top: r.top - s.top };
    };
    function tick(now) {
      raf = 0;
      if (!cv.isConnected || !img) return;
      const S = surface(cv, Math.max(1, cv.clientWidth));
      clear(S);
      const t = now / 1000;
      for (let i = items.length - 1; i >= 0; i--) if (t - items[i].t0 > items[i].life) items.splice(i, 1);
      for (const it of items) it.draw(S, t - it.t0);
      if (items.length) raf = requestAnimationFrame(tick);
    }
    const add = (life, draw) => { items.push({ t0: performance.now() / 1000, life, draw }); if (!raf && img) raf = requestAnimationFrame(tick); };
    return {
      // cot sang tu tren troi xuong o the SSR truoc khi the roi vao (nhip gong)
      beam(el, k) {
        if (!img || reduce()) return;
        const b = box(el), rgb = CARD[k] || CARD.g;
        add(1.7, (S, q) => {
          const a = Math.min(1, q / 0.3) * (1 - win(q, 1.2, 1.7));
          const wd = b.w * (1.25 + 0.06 * Math.sin(q * 40));
          put(S, tint('pillarB', rgb), b.x, b.y + b.w * 0.1, wd * 1.4, b.y + 20, { oy: 1, a: 0.55 * a });
          put(S, tint('pillarC', PAL.g.l), b.x, b.y + b.w * 0.1, wd * 0.8, b.y + 20, { oy: 1, a: 0.7 * a });
          put(S, tint('runeA', rgb), b.x, b.y, b.w * 2.1, b.w * 2.1, { rot: q * 1.6, sy: 0.32, a: 0.8 * a });
        });
      },
      // the cham dai: bui da bay ngang, vong sang nep mat dai, tia lua theo bac
      land(el, k) {
        if (!img || reduce()) return;
        const b = box(el), rgb = CARD[k] || CARD.w, big = k === 'g' ? 1.5 : k === 'p' ? 1.2 : 1;
        const sp = Array.from({ length: k === 'w' ? 6 : k === 'p' ? 12 : 18 }, () => ({ a: rnd(-2.9, -0.25), v: rnd(0.8, 1.8) * b.w, s: rnd(0.07, 0.13) * b.w }));
        add(0.9, (S, q) => {
          const p = q / 0.9;
          for (const side of [-1, 1]) {
            put(S, raw(side < 0 ? 'smoke0' : 'smoke1'), b.x + side * b.w * (0.2 + 0.9 * easeOut(p)), b.y - b.w * 0.05 - b.w * 0.1 * p,
              b.w * (0.7 + 0.8 * p) * big, b.w * (0.35 + 0.4 * p) * big, { comp: 'screen', a: 0.85 * (1 - p) });
          }
          const s = b.w * (0.6 + 2.2 * easeOut(p)) * big;
          put(S, tint('shock', rgb), b.x, b.y - b.w * 0.04, s, s, { sy: 0.28, a: Math.pow(1 - p, 1.2) });
          put(S, tint('shock', rgb), b.x, b.y - b.w * 0.04, s * 0.7, s * 0.7, { sy: 0.28, a: Math.pow(1 - p, 1.6) });
          put(S, tint('orbB', rgb), b.x, b.y - b.w * 0.05, b.w * 1.6 * big, b.w * 0.5 * big, { a: 0.9 * Math.pow(1 - p, 2) });
          for (const e of sp) {
            const x = b.x + Math.cos(e.a) * e.v * q, y = b.y + Math.sin(e.a) * e.v * q + 2.2 * b.w * q * q;
            put(S, tint('ember', rgb), x, y, e.s, e.s, { a: 1 - p });
          }
        });
        if (k === 'g') add(0.9, (S, q) => {
          const p = q / 0.9;
          put(S, tint('rays', rgb), b.x, b.y - b.h * 0.5, b.w * 3.4, b.w * 3.4, { rot: q * 0.6, a: 0.65 * Math.min(1, q * 8) * (1 - p) });
        });
      },
      // lat the SR/SSR: tia sang bung sau the
      flip(el, k) {
        if (!img || reduce() || k === 'w') return;
        const b = box(el), rgb = CARD[k];
        add(0.7, (S, q) => {
          const p = q / 0.7;
          put(S, tint('rays', rgb), b.x, b.y - b.h * 0.5, b.w * (2 + 1.2 * p), b.w * (2 + 1.2 * p), { rot: -q, a: 0.6 * (1 - p) });
        });
      }
    };
  }

  // ---------------- man trinh dien tuong SSR: tia sang xoay va than vang bay sau tuong ----------------
  function showcase(pf) {
    if (!pf || reduce()) return;
    const cv = document.createElement('canvas');
    cv.className = 'hsv-sfx';
    const glow = pf.querySelector('.hsv-glow');
    if (glow) glow.after(cv); else pf.prepend(cv);
    const motes = Array.from({ length: 22 }, () => ({ x: rnd(0.18, 0.82), y: rnd(0.25, 0.75), v: rnd(0.03, 0.07), sway: rnd(0.01, 0.025), ph: rnd(0, 6), s: rnd(0.012, 0.024), t0: rnd(0, 6) }));
    let raf = 0, lastF = 0;
    const t0 = performance.now();
    load().then(ok => {
      if (!ok) return;
      const tick = now => {
        if (!cv.isConnected) return;
        raf = requestAnimationFrame(tick);
        if (now - lastF < 31) return;
        lastF = now;
        const S = surface(cv, 1000);
        const H = 1000 * cv.clientHeight / Math.max(1, cv.clientWidth);
        const t = (now - t0) / 1000;
        clear(S);
        const a = Math.min(1, t / 0.6);
        put(S, tint('seal', PAL.g.b), 500, H * 0.42, 980, 980, { rot: -t * 0.06, a: 0.28 * a });
        put(S, tint('rays', PAL.g.b), 500, H * 0.44, 1400, 1400, { rot: t * 0.12, a: (0.8 + 0.15 * Math.sin(t * 1.5)) * a });
        put(S, tint('rays', PAL.g.l), 500, H * 0.44, 1400, 1400, { rot: t * 0.12, a: 0.35 * a });
        put(S, tint('rays', PAL.g.a), 500, H * 0.44, 1050, 1050, { rot: -t * 0.17, a: 0.45 * a });
        for (const m of motes) {
          const q = ((t + m.t0) * m.v) % 0.6;
          const x = (m.x + Math.sin(t * 1.3 + m.ph) * m.sway) * 1000, y = (m.y + 0.3 - q) * H;
          put(S, tint('ember', PAL.g.b), x, y, m.s * 1000, m.s * 1000, { a: a * Math.min(1, q * 8) * (1 - q / 0.6) });
        }
      };
      raf = requestAnimationFrame(tick);
    });
    return () => { if (raf) cancelAnimationFrame(raf); cv.remove(); };
  }

  window.HV_SUMMON_FX = { load, charge, idle: idleStart, stageFx, showcase, release, ATLAS };
})();
