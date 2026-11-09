(() => {
  const HUNT_ART = Object.freeze({
    ca_voi_nuot_trang: "assets/hunt/ca-voi-nuot-trang.png?v=hv2",
    nhen_det_ac_mong: "assets/hunt/nhen-det-ac-mong.png?v=hv2",
    dong_ho_cat_vo: "assets/hunt/dong-ho-cat-vo.png?v=hv2",
    crystal: "assets/hunt/mong-tinh.png?v=hv2"
  });
  const HUNT_DRAW_H = Object.freeze({
    ca_voi_nuot_trang: [168, 230],
    nhen_det_ac_mong: [210, 280],
    dong_ho_cat_vo: [280, 360],
    crystal: [78, 96]
  });
  const huntImages = {};
  Object.keys(HUNT_ART).forEach((form) => {
    const img = new Image();
    img.decoding = "async";
    img.src = HUNT_ART[form];
    huntImages[form] = img;
  });

  function inferHuntForm(unit) {
    if (!unit) return null;
    if (unit.huntForm) return String(unit.huntForm);
    const sid = String(unit.sourceId || unit.id || "");
    if (sid === "add1" || sid === "add2" || /(?:^|-)add[12]$/.test(sid)) return "crystal";
    if (sid === "huntboss" || sid.indexOf("huntboss") >= 0) {
      const name = String(unit.name || "");
      if (name.indexOf("Nhện") >= 0) return "nhen_det_ac_mong";
      if (name.indexOf("Đồng Hồ") >= 0 || name.indexOf("Cát") >= 0) return "dong_ho_cat_vo";
      return "ca_voi_nuot_trang";
    }
    return null;
  }

  function huntScaleFor(unit, form) {
    const given = Number(unit && unit.huntScale);
    if (Number.isFinite(given) && given > 0.05) return given;
    return form === "crystal" ? 0.38 : 2.45;
  }

  function artReady(form) {
    const img = huntImages[form];
    return img && img.complete && img.naturalWidth > 1 && img.naturalHeight > 1;
  }

  function drawCrystal(ctx, unit, t) {
    const pulse = 1 + Math.sin(t * 0.004 + (unit.phase || 0)) * 0.07;
    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(155, 207, 214, .28)";
    ctx.beginPath();
    ctx.ellipse(0, 10, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -42);
    const col = unit.color || "#9bcfd6";
    ctx.fillStyle = col;
    ctx.strokeStyle = "rgba(246, 230, 192, .9)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(24, -10);
    ctx.lineTo(8, 32);
    ctx.lineTo(-8, 32);
    ctx.lineTo(-24, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, .42)";
    ctx.beginPath();
    ctx.moveTo(-8, -32);
    ctx.lineTo(6, -20);
    ctx.lineTo(-2, 8);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWhale(ctx, unit, t) {
    const sway = Math.sin(t * 0.0022) * 5;
    ctx.save();
    ctx.translate(sway, -88);
    ctx.fillStyle = unit.color || "#5a7fd6";
    ctx.strokeStyle = "rgba(12, 18, 36, .6)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 118, 58, -0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(96, -6);
    ctx.quadraticCurveTo(148, -38, 138, 18);
    ctx.quadraticCurveTo(112, 28, 90, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f6e6c0";
    ctx.beginPath();
    ctx.arc(-48, -52, 22, 0.15, Math.PI * 1.75);
    ctx.lineTo(-48, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1b2438";
    ctx.beginPath();
    ctx.arc(-58, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpider(ctx, unit, t) {
    const twitch = Math.sin(t * 0.008) * 4;
    ctx.save();
    ctx.translate(0, -78);
    ctx.strokeStyle = unit.color || "#8a5fae";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const y = -22 + i * 18;
        ctx.beginPath();
        ctx.moveTo(side * 22, 0);
        ctx.quadraticCurveTo(side * (68 + twitch), y - 28, side * (88 + (i % 2) * 8), y + 26);
        ctx.stroke();
      }
    }
    ctx.fillStyle = unit.color || "#8a5fae";
    ctx.beginPath();
    ctx.ellipse(0, 14, 42, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f2d27a";
    ctx.beginPath();
    ctx.arc(-10, -32, 5, 0, Math.PI * 2);
    ctx.arc(10, -32, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHourglass(ctx, unit, t) {
    const drip = (Math.sin(t * 0.003) + 1) * 8;
    ctx.save();
    ctx.translate(0, -96);
    ctx.fillStyle = unit.color || "#d6b45a";
    ctx.strokeStyle = "rgba(42, 24, 8, .75)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-48, -64);
    ctx.lineTo(48, -64);
    ctx.lineTo(14, 0);
    ctx.lineTo(46, 64);
    ctx.lineTo(-46, 64);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(90, 48, 12, .58)";
    ctx.beginPath();
    ctx.moveTo(-26, -54);
    ctx.lineTo(26, -54);
    ctx.lineTo(6, -10);
    ctx.lineTo(-6, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(90, 48, 12, .48)";
    ctx.beginPath();
    ctx.moveTo(-24, 54);
    ctx.lineTo(24, 54);
    ctx.lineTo(8, 16 + drip);
    ctx.lineTo(-8, 16 + drip);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHuntFallback(ctx, unit, time, form) {
    if (form === "crystal") return drawCrystal(ctx, unit, time);
    if (form === "nhen_det_ac_mong") return drawSpider(ctx, unit, time);
    if (form === "dong_ho_cat_vo") return drawHourglass(ctx, unit, time);
    return drawWhale(ctx, unit, time);
  }

  function drawHuntArt(ctx, unit, time, form) {
    const img = huntImages[form];
    if (!artReady(form)) return false;
    const mobile = typeof innerWidth === "number" && innerWidth < 600;
    const pair = HUNT_DRAW_H[form] || [220, 300];
    const h = pair[mobile ? 0 : 1];
    const w = h * (img.naturalWidth / img.naturalHeight);
    const bob = Math.sin(time * 0.0032 + (unit.phase || 0)) * (form === "crystal" ? 4 : 3);
    ctx.save();
    ctx.translate(0, bob);
    ctx.drawImage(img, -w / 2, -h + 6, w, h);
    ctx.restore();
    return true;
  }

  // Boss có animation thật (owner 09/11): idle / atk / ultimate / hit / fall-die từ Google Flow,
  // tách nền + cắt frame bằng kiemthe-animation-packager. Khung chọn theo unit.state của trận.
  const HUNT_ANIM = Object.freeze({ 'bach-ho': {"schema": "hunt-boss-anim/v1", "source": "Google Flow Omni 1.2 Flash + kiemthe-animation-packager uniform", "clips": {"idle": {"src": "assets/hunt/bach-ho/idle.webp", "frames": 30, "cols": 6, "cellW": 456, "cellH": 220, "pivot": 228, "foot": 217, "durationMs": 3042, "loop": true}, "atk": {"src": "assets/hunt/bach-ho/atk.webp", "frames": 18, "cols": 6, "cellW": 592, "cellH": 220, "pivot": 296, "foot": 217, "durationMs": 1500, "loop": false}, "ultimate": {"src": "assets/hunt/bach-ho/ultimate.webp", "frames": 18, "cols": 6, "cellW": 504, "cellH": 220, "pivot": 252, "foot": 217, "durationMs": 2600, "loop": false}, "hit": {"src": "assets/hunt/bach-ho/hit.webp", "frames": 18, "cols": 6, "cellW": 424, "cellH": 220, "pivot": 212, "foot": 217, "durationMs": 700, "loop": false}, "fall-die": {"src": "assets/hunt/bach-ho/fall-die.webp", "frames": 18, "cols": 6, "cellW": 464, "cellH": 220, "pivot": 232, "foot": 217, "durationMs": 1600, "loop": false}}} });
  // Mỗi boss Săn Boss có bộ animation riêng. Boss nhận theo tên hiển thị
  // (tên do lớp lore đặt); boss chưa có atlas thì rơi về ảnh tĩnh.
  const BOSS_SLUGS = [
    [/Bạch Hổ/i, 'bach-ho'],
    [/Hắc Xà/i, 'hac-xa'],
    [/Thiết Giáp/i, 'thiet-giap-nguu']
  ];
  function bossSlug(unit) {
    const name = String((unit && unit.name) || '');
    for (const pair of BOSS_SLUGS) if (pair[0].test(name)) return pair[1];
    const keys = Object.keys(HUNT_ANIM);
    return keys.length ? keys[0] : null;
  }

  const huntAnimImages = {};
  Object.keys(HUNT_ANIM).forEach((slugKey) => {
    huntAnimImages[slugKey] = {};
    Object.keys(HUNT_ANIM[slugKey].clips).forEach((key) => {
      const img = new Image();
      img.decoding = "async";
      img.src = HUNT_ANIM[slugKey].clips[key].src;
      huntAnimImages[slugKey][key] = img;
    });
  });
  function huntAnimClip(unit, now) {
    if ((unit.hp || 0) <= 0) {
      if (!unit._huntFallAt) unit._huntFallAt = now;
      return { key: "fall-die", t: now - unit._huntFallAt, hold: true };
    }
    unit._huntFallAt = 0;
    const st = String(unit.state || "idle");
    const key = st === "ultimate" ? "ultimate" : (st === "attack" || st === "skill1") ? "atk" : st === "hurt" ? "hit" : "idle";
    if (key === "idle") return { key, t: now, loop: true };
    const started = Number(unit.stateStarted) || now;
    // Tiếng đòn của boss (owner 09/11): mỗi lần vào state atk/ultimate chỉ phát 1 lần.
    if ((key === "atk" || key === "ultimate") && unit._huntSfxAt !== started) {
      unit._huntSfxAt = started;
      const sfxForm = inferHuntForm(unit);
      const cue = sfxForm === "ca_voi_nuot_trang" ? "bach-ho-" + key : "";
      if (cue && window.HonVietSfx) {
        try { void window.HonVietSfx.play(cue, { group: "combat" }); } catch (e) {}
      }
    }
    const span = Math.max(120, Number(unit.stateDuration) || 800);
    return { key, p: Math.min(0.999, Math.max(0, (now - started) / span)) };
  }
  function huntAnimDebug() {
    const out = { draws: 0, fails: 0, lastForm: null, lastKey: null, lastState: null, lastErr: null, imgs: {} };
    Object.keys(huntAnimImages).forEach((f) => {
      out.imgs[f] = {};
      Object.keys(huntAnimImages[f]).forEach((k) => {
        const i = huntAnimImages[f][k];
        out.imgs[f][k] = { ok: !!(i.complete && i.naturalWidth), w: i.naturalWidth || 0 };
      });
    });
    return Object.assign(out, window.__HVBossStats || {});
  }
  window.huntAnimDebug = huntAnimDebug;
  window.__HVBossStats = { draws: 0, fails: 0 };


  // ---- VFX nọc độc (owner 10/11: đòn thường và tuyệt kỹ phải có hiệu ứng) ----
  // Vẽ bằng canvas, không cần clip VFX riêng. Toạ độ tính theo ô atlas (px ảnh).
  function venomSeed(n) {
    return Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  }

  function drawVenomVfx(ctx, slug, key, p, c) {
    if (slug !== 'hac-xa') return;
    if (key !== 'atk' && key !== 'ultimate') return;
    const cx = -c.pivot + c.cellW * 0.34;   // miệng rắn (spine quay trái)
    const cy = -c.foot + c.cellH * 0.30;
    const ulti = key === 'ultimate';
    const t = Math.max(0, Math.min(1, p));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (ulti) {
      // quầng sáng xanh bùng lên quanh đầu khi dựng thân
      const glow = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.5);
      if (glow > 0.02) {
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, c.cellW * 0.42);
        g.addColorStop(0, `rgba(150,255,120,${0.5 * glow})`);
        g.addColorStop(0.55, `rgba(60,200,90,${0.22 * glow})`);
        g.addColorStop(1, 'rgba(20,90,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, c.cellW * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      // vũng độc loang dưới đất
      if (t > 0.55) {
        const k = (t - 0.55) / 0.45;
        ctx.fillStyle = `rgba(120,230,110,${0.28 * (1 - k)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, c.cellW * (0.30 + 0.22 * k), c.cellH * (0.05 + 0.04 * k), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // luồng nọc bắn sang trái
    const from = ulti ? 0.30 : 0.34, to = ulti ? 0.95 : 0.85;
    if (t >= from && t <= to) {
      const k = (t - from) / (to - from);
      const reach = c.cellW * (ulti ? 0.95 : 0.7) * Math.min(1, k * 1.6);
      const drops = ulti ? 26 : 14;
      for (let i = 0; i < drops; i++) {
        const r1 = venomSeed(i + drops);
        const r2 = venomSeed(i * 3.7 + drops * 2.1);
        const d = 0.15 + 0.85 * r1;
        const x = cx - reach * d;
        const y = cy + (r2 - 0.5) * c.cellH * (0.20 + 0.22 * d) + c.cellH * 0.10 * d * d;
        const rad = (ulti ? 5.5 : 4.2) * (0.5 + r2);
        const a = (1 - k) * (0.85 - 0.4 * d);
        ctx.fillStyle = `rgba(${140 + 60 * r1 | 0},255,${90 + 40 * r2 | 0},${a})`;
        ctx.beginPath();
        ctx.arc(x, y, rad * (1 + 0.5 * k), 0, Math.PI * 2);
        ctx.fill();
      }
      // vệt sương dọc đường bắn
      const g2 = ctx.createLinearGradient(cx, cy, cx - reach, cy);
      g2.addColorStop(0, `rgba(170,255,140,${0.35 * (1 - k)})`);
      g2.addColorStop(1, 'rgba(60,180,80,0)');
      ctx.strokeStyle = g2;
      ctx.lineWidth = c.cellH * (ulti ? 0.05 : 0.035);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - reach, cy + c.cellH * 0.06);
      ctx.stroke();
    }

    // mưa giọt độc cho tuyệt kỹ
    if (ulti && t > 0.45) {
      const k = Math.min(1, (t - 0.45) / 0.4);
      for (let i = 0; i < 10; i++) {
        const r1 = venomSeed(i * 5.1 + 11), r2 = venomSeed(i * 2.3 + 7);
        const x = (r1 - 0.5) * c.cellW * 1.1;
        const y = -c.foot * 0.9 + (k * c.cellH * 0.75 * (0.4 + r2));
        ctx.fillStyle = `rgba(150,255,120,${0.55 * (1 - k)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, 3.2, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHuntAnim(ctx, unit, time, form) {
    const slug = bossSlug(unit);
    const spec = slug ? HUNT_ANIM[slug] : null;
    if (!spec) return false;
    const now = typeof performance !== "undefined" ? performance.now() : time;
    const stats = window.__HVBossStats || (window.__HVBossStats = { draws: 0, fails: 0 });
    stats.lastForm = form;
    stats.lastState = String(unit.state || "idle");
    let pick = huntAnimClip(unit, now);
    let c = spec.clips[pick.key], img = huntAnimImages[slug][pick.key];
    if (!c || !img || !img.complete || !img.naturalWidth) {
      pick = { key: "idle", t: now, loop: true };
      c = spec.clips.idle; img = huntAnimImages[slug].idle;
      if (!img || !img.complete || !img.naturalWidth) { stats.fails += 1; return false; }
    }
    let frame;
    if (pick.loop) frame = Math.floor((pick.t % c.durationMs) / c.durationMs * c.frames);
    else if (pick.hold) frame = Math.min(c.frames - 1, Math.floor(pick.t / c.durationMs * c.frames));
    else frame = Math.floor(pick.p * c.frames);
    frame = Math.max(0, Math.min(c.frames - 1, frame));
    const mobile = typeof innerWidth === "number" && innerWidth < 600;
    const targetH = mobile ? 200 : 270;
    const scale = targetH / c.cellH;
    ctx.save();
    ctx.scale(scale, scale);
    stats.draws += 1;
    stats.lastKey = pick.key;
    ctx.drawImage(img, (frame % c.cols) * c.cellW, Math.floor(frame / c.cols) * c.cellH, c.cellW, c.cellH, -c.pivot, -c.foot, c.cellW, c.cellH);
    const vfxP = pick.loop ? 0 : Math.max(0, Math.min(1, pick.hold ? pick.t / c.durationMs : pick.p));
    drawVenomVfx(ctx, slug, pick.key, vfxP, c);
    ctx.restore();
    return true;
  }

  function honVietDrawHuntUnit(context, unit, time, hooks) {
    const form = inferHuntForm(unit);
    if (!form) return false;
    if (!unit.huntForm) unit.huntForm = form;
    const alive = (unit.hp || 0) > 0;
    const depthScale = 0.83 + ((unit.y || 520) - 290) / 1500;
    const shadowW = form === "crystal" ? 22 : 62;
    context.save();
    const hasAnim = !!HUNT_ANIM[bossSlug(unit)];
    context.globalAlpha = (alive || hasAnim) ? 1 : 0.35;
    context.fillStyle = "rgba(0,0,0,.38)";
    context.beginPath();
    context.ellipse(unit.x, unit.y + 8, shadowW * depthScale, (form === "crystal" ? 9 : 18) * depthScale, 0, 0, Math.PI * 2);
    context.fill();
    context.translate(unit.x, unit.y);
    // Atlas animation của boss đã vẽ sẵn quay mặt sang trái (hướng về đội hình
    // người chơi) nên KHÔNG lật nữa; chỉ lật ảnh tĩnh legacy (owner 09/11).
    if (unit.team === "enemy" && !hasAnim) context.scale(-1, 1);
    context.scale(depthScale, depthScale);
    if (!drawHuntAnim(context, unit, time, form) && !drawHuntArt(context, unit, time, form)) {
      const scale = ((typeof innerWidth === "number" && innerWidth < 600) ? 0.64 : 0.86) * huntScaleFor(unit, form);
      context.scale(scale, scale);
      drawHuntFallback(context, unit, time, form);
    }
    context.restore();
    if (form !== "crystal") {
      context.save();
      context.globalAlpha = alive ? 0.95 : 0.4;
      context.fillStyle = "#f6e6c0";
      context.strokeStyle = "rgba(16, 10, 6, .65)";
      context.lineWidth = 3;
      context.font = "800 13px 'Be Vietnam Pro', system-ui, sans-serif";
      context.textAlign = "center";
      context.strokeText(unit.name || "Boss Mộng", unit.x, unit.y + 28);
      context.fillText(unit.name || "Boss Mộng", unit.x, unit.y + 28);
      context.restore();
    }
    if (hooks && typeof hooks.drawHud === "function") {
      hooks.drawHud(context, unit, time, alive ? 1 : 0.35);
    }
    return true;
  }

  window.honVietInferHuntForm = inferHuntForm;
  window.honVietDrawHuntUnit = honVietDrawHuntUnit;
  window.honVietHuntVisual = Object.freeze({
    version: 4,
    animated: Object.freeze(Object.keys(HUNT_ANIM)),
    forms: Object.freeze(["crystal", "ca_voi_nuot_trang", "nhen_det_ac_mong", "dong_ho_cat_vo"]),
    art: HUNT_ART
  });
})();
