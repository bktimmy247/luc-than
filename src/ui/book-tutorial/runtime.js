// Thiên Thư — hướng dẫn đầu game bằng sách mở (bản thử, owner 17/12/2026: "Làm bản thử").
// Người chơi mới: sách rơi xuống, bật khóa, lật bìa; mỗi trang dạy một việc. Bấm nút dưới sách
// thì sách gập lại bay về đúng nút cần chạm, một vòng bút vàng chỉ chỗ. Làm xong việc thì sách
// mở lại đúng trang kế. Hết 5 trang, ấn son đóng xuống, sách khép hẳn.
// - Người chơi cũ (đã qua ải) không thấy. "Bỏ qua hướng dẫn" tắt hẳn.
// - Tiến độ lưu vào P.uiSeen.bookTutorial (đồng bộ cùng save) và localStorage dự phòng.
// - Trình duyệt tự động (QA headless) không bật, trừ khi có ?tutorial=1, để không chặn các bước QA khác.
// - Mở lại để xem: ?tutorial=1 hoặc HonVietBookTutorial.replay().
(function () {
  'use strict';
  if (window.HonVietBookTutorial) return;
  const RB = window.HonVietBookRenderer, BS = window.HonVietBookSteps;
  if (!RB || !BS) return;
  const { STEPS, IMAGES } = BS;
  const LS_KEY = 'hv_book_tutorial_v1';
  const q = new URLSearchParams(location.search);
  const FORCE = q.get('tutorial') === '1';
  const automated = (() => { try { return navigator.webdriver === true || /HeadlessChrome/.test(navigator.userAgent); } catch (_) { return false; } })();
  const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  // ---------- lưu tiến độ ----------
  function lsGet() { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (_) { return null; } }
  function lsSet(v) { try { localStorage.setItem(LS_KEY, JSON.stringify(v)); } catch (_) {} }
  function saveObj() { try { return (typeof P === 'object' && P) ? P : null; } catch (_) { return null; } }
  // Tiến độ lưu theo key của trang. Bản cũ chỉ lưu số thứ tự theo 5 trang city, map, challenge, speed, final;
  // hai trang Lời Tựa thêm vào đầu (18/12/2026) làm lệch số, nên số cũ được đổi qua key trước khi dùng.
  const LEGACY_KEYS = ['city', 'map', 'challenge', 'speed', 'final'];
  function stepOf(o) {
    if (!o) return 0;
    const byKey = o.key ? STEPS.findIndex(s => s.key === o.key) : -1;
    if (byKey >= 0) return byKey;
    const k = LEGACY_KEYS[o.step | 0];
    const i = k ? STEPS.findIndex(s => s.key === k) : -1;
    return i >= 0 ? i : 0;
  }
  function readProgress() {
    const p = saveObj(), a = (p && p.uiSeen && p.uiSeen.bookTutorial) || null, b = lsGet();
    const done = !!((a && a.done) || (b && b.done));
    const step = Math.max(stepOf(a), stepOf(b));
    return { step: Math.min(step, STEPS.length - 1), done };
  }
  function writeProgress(v) {
    lsSet({ step: v.step, key: STEPS[v.step] && STEPS[v.step].key, done: !!v.done });
    const p = saveObj();
    if (p) { try { p.uiSeen = p.uiSeen || {}; p.uiSeen.bookTutorial = { step: v.step, key: STEPS[v.step] && STEPS[v.step].key, done: !!v.done }; if (typeof persist === 'function') persist(); } catch (_) {} }
  }
  function isVeteran() {
    const p = saveObj(); if (!p) return false;
    try {
      if (Array.isArray(p.clearedChapters) && p.clearedChapters.length) return true;
      if (p.campaignStages && typeof p.campaignStages === 'object' && Object.keys(p.campaignStages).length) return true;
    } catch (_) {}
    return false;
  }

  // ---------- đọc trạng thái màn chơi ----------
  const $ = id => document.getElementById(id);
  function shown(el) {
    if (!el || el.hidden || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  }
  function bootReady() {
    if (shown($('hvLoginRoot')) || shown($('hvLoginContinue'))) return false;
    const b = $('hvBoot'); if (b && !b.classList.contains('is-done')) return false;
    if (typeof window.HV_BOOT !== 'undefined' && window.HV_BOOT_DONE !== true) return false;
    return !!saveObj();
  }
  function battleFrame() { const f = $('hvBattleFrame'), o = $('hvBattleOverlay'); return f && o && shown(o) ? f : null; }
  function battleState() { try { const f = battleFrame(); return f && f.contentWindow.__HON_VIET__ ? f.contentWindow.__HON_VIET__.getState() : null; } catch (_) { return null; } }
  function onHub() { return shown($('hubScreen')) && !shown($('hvCampMap')) && !shown($('hvCampaignScene')) && !battleFrame(); }
  function mapOpen() { return shown($('hvCampMap')); }
  function summonOpen() { return shown($('hvSummonRoot')); }
  // Hai trang Chiêu Mộ chỉ dành cho tài khoản còn quà ×10 tân thủ (khởi đầu kiểu gacha, owner 18/12/2026).
  function hasStarterPull() { const p = saveObj(); try { return !!p && !!p.flags && p.flags.starterTenPull === 'ready'; } catch (_) { return false; } }
  function stepApplies(i) { const s = STEPS[i]; return !!s && (!s.starterPull || hasStarterPull()); }
  function skipToApplicable() {
    let i = prog.step;
    while (i < STEPS.length - 1 && !stepApplies(i)) i++;
    if (i !== prog.step) { prog = { step: i, done: prog.done }; writeProgress(prog); }
  }
  function sceneOpen() { return shown($('hvCampaignScene')) && !mapOpen(); }

  // Phần tử mục tiêu (kể cả nút trong khung trận) + toạ độ trên màn hình.
  function locate(sel, inBattle) {
    try {
      if (inBattle) {
        const f = battleFrame(); if (!f) return null;
        const d = f.contentDocument; const el = d && d.querySelector(sel); if (!el) return null;
        const fr = f.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (!r.width || !r.height) return null;
        const sx = fr.width / (f.contentWindow.innerWidth || fr.width), sy = fr.height / (f.contentWindow.innerHeight || fr.height);
        return { el, x: fr.left + r.left * sx, y: fr.top + r.top * sy, w: r.width * sx, h: r.height * sy };
      }
      const el = document.querySelector(sel); if (!el || !shown(el)) return null;
      const r = el.getBoundingClientRect();
      // chỉ chỉ vào khi nút thật sự nằm trên cùng (không bị màn khác che)
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top && top !== el && !el.contains(top) && !(root && root.contains(top))) return null;
      return { el, x: r.left, y: r.top, w: r.width, h: r.height };
    } catch (_) { return null; }
  }

  // ---------- âm thanh (tự tổng hợp: tiếng sách rơi, khóa bật, giấy lật, ấn đóng) ----------
  function audioCtx() { const c = window.__HV_EARLY_CTX; return c && c.state === 'running' ? c : null; }
  function noiseBuf(c, dur) {
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function sfxLevel() {
    try { const v = P && P.profile && P.profile.vol, x = Number(v && v.sfx != null ? v.sfx : 1); return Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 1; } catch (_) { return 1; }
  }
  function sfx(kind) {
    const c = audioCtx(); if (!c) return;
    const lv = sfxLevel(); if (lv <= 0) return;
    try {
      const t = c.currentTime, out = c.createGain(); out.gain.value = 0.5 * lv; out.connect(c.destination);
      const thump = (f0, f1, dur, vol) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
      };
      const hiss = (dur, freq, q, vol, attack, delay = 0) => {
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = noiseBuf(c, dur); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t + delay); f.Q.value = q;
        f.frequency.exponentialRampToValueAtTime(freq * 1.8, t + delay + dur);
        g.gain.setValueAtTime(0.0001, t + delay); g.gain.exponentialRampToValueAtTime(vol, t + delay + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
        s.connect(f); f.connect(g); g.connect(out); s.start(t + delay); s.stop(t + delay + dur + 0.02);
      };
      if (kind === 'drop') { thump(120, 42, 0.42, 0.9); hiss(0.25, 420, 0.8, 0.35, 0.005); }
      else if (kind === 'clasp') { thump(1800, 900, 0.06, 0.25); hiss(0.05, 4200, 3, 0.25, 0.002); }
      else if (kind === 'cover') { thump(90, 50, 0.3, 0.6); hiss(0.2, 600, 0.7, 0.22, 0.004); }
      else if (kind === 'flip') { hiss(0.32, 1400, 0.9, 0.22, 0.08); hiss(0.12, 3800, 1.2, 0.1, 0.01, 0.22); }
      else if (kind === 'stamp') { thump(160, 38, 0.5, 1); hiss(0.18, 900, 0.6, 0.4, 0.003); hiss(0.4, 2600, 1, 0.08, 0.05, 0.05); }
      else if (kind === 'close') { thump(110, 40, 0.38, 0.85); hiss(0.22, 500, 0.8, 0.3, 0.005); }
    } catch (_) {}
  }

  // ---------- giọng đọc (ElevenLabs) ----------
  // Mỗi trang đọc một câu khi sách mở xong (sau tiếng khóa bật). Lật trang, bấm nút, bỏ qua hay
  // sách gập thì giọng tắt dần ~0,2 giây. Âm lượng theo "Hiệu ứng âm thanh" trong Cài đặt; để 0 thì
  // không đọc. Lỗi tải hay trình duyệt chưa cho phát tiếng thì sách vẫn chạy bình thường.
  const VOICES = BS.VOICES || {};
  const voiceSet = BS.VOICE_DEFAULT && VOICES[BS.VOICE_DEFAULT] ? BS.VOICE_DEFAULT : Object.keys(VOICES)[0];
  // Người chơi có lượt gọi miễn phí (còn 'ready' hay đã 'used') đã nghe lời chào ở trang đầu, nên trang
  // Thành Chính đọc câu không có lời chào. Save cũ không có lượt này thì vẫn nghe lời chào ở Thành Chính.
  function starterPullDone() { if (afterPull) return true; const p = saveObj(); try { return !!p && !!p.flags && p.flags.starterTenPull === 'used'; } catch (_) { return false; } }
  function voiceUrl(i) {
    const s = STEPS[i], set = VOICES[voiceSet]; if (!s || !set) return null;
    if (s.key === 'city' && set.cityAfterPull && (hasStarterPull() || starterPullDone())) return set.cityAfterPull;
    return set[s.key] || null;
  }
  function voiceLevel() {
    const p = saveObj(), v = p && p.profile && p.profile.vol;
    const n = v && v.voice != null ? v.voice : v && v.sfx != null ? v.sfx : 1;
    const x = Number(n); return Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 1;
  }
  function voiceCtx() {
    try { const A = window.HonVietAudio, c = (A && A.context && A.context()) || window.__HV_EARLY_CTX; return c || null; } catch (_) { return null; }
  }
  const voiceBufs = new Map();
  function loadVoice(url) {
    if (!url) return Promise.resolve(null);
    if (voiceBufs.has(url)) return voiceBufs.get(url);
    const p = (async () => {
      const A = window.HonVietAudio;
      if (A && A.preload) { try { const b = await A.preload(url); if (b && b.duration) return b; } catch (_) {} }
      const c = voiceCtx(); if (!c) return null;
      const r = await fetch(url, { cache: 'force-cache' }); if (!r.ok) throw new Error('voice ' + r.status);
      return await c.decodeAudioData(await r.arrayBuffer());
    })().catch(() => { voiceBufs.delete(url); return null; });
    voiceBufs.set(url, p); return p;
  }
  let voiceNow = null, voiceToken = 0, voiceGesture = null;
  function stopVoice(fadeMs) {
    voiceToken++;
    if (voiceGesture) { voiceGesture(); voiceGesture = null; }
    const v = voiceNow; voiceNow = null; if (!v) return;
    try {
      const t = v.c.currentTime, f = Math.max(0.02, (fadeMs == null ? 200 : fadeMs) / 1000);
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t);
      v.g.gain.linearRampToValueAtTime(0.0001, t + f); v.s.stop(t + f + 0.02);
    } catch (_) { try { v.s.stop(); } catch (_e) {} }
  }
  function playVoice(i, delayMs) {
    stopVoice(120);
    const url = voiceUrl(i), level = voiceLevel();
    if (!url || level <= 0) return;
    const token = voiceToken, at = performance.now() + (delayMs || 0);
    loadVoice(url).then(buf => {
      if (!buf || token !== voiceToken) return;
      const go = () => {
        if (token !== voiceToken || phase !== 'book' || prog.step !== i) return;
        const c = voiceCtx(); if (!c || c.state !== 'running') return false;
        try {
          const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
          s.buffer = buf; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.06);
          s.connect(g); g.connect(c.destination); s.start(t);
          s.onended = () => { if (voiceNow && voiceNow.s === s) voiceNow = null; };
          voiceNow = { c, s, g }; return true;
        } catch (_) { return false; }
      };
      const wait = Math.max(0, at - performance.now());
      setTimeout(() => {
        if (go() !== false) return;
        // iOS: tiếng chỉ mở sau một lần chạm. Chạm đầu tiên vào sách sẽ bắt đầu đọc trang đang mở.
        const once = e => {
          // chạm vào nút dưới sách thì trang sắp đóng, không bắt đầu đọc nữa
          if (e && e.target && bar && bar.contains(e.target)) return;
          off(); try { const c = voiceCtx(); if (c && c.state !== 'running' && c.resume) c.resume().then(go, () => {}); else go(); } catch (_) {} };
        const evs = ['pointerdown', 'touchend', 'keydown'];
        const off = () => { evs.forEach(e => removeEventListener(e, once, true)); if (voiceGesture === off) voiceGesture = null; };
        evs.forEach(e => addEventListener(e, once, true));
        voiceGesture = off;
      }, wait);
    });
    const next = voiceUrl(Math.min(i + 1, STEPS.length - 1)); if (next) setTimeout(() => loadVoice(next), 2500);
  }

  // ---------- DOM ----------
  let root = null, canvas = null, ctx = null, bar = null, cta = null, skip = null, live = null;
  let W = 0, H = 0, dpr = 1;
  const images = {};
  let renderer = null, director = null;

  function loadImages() {
    return Promise.all(Object.entries(IMAGES).map(([k, src]) => new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { images[k] = im; res(); }; im.onerror = () => res(); im.src = src;
    })));
  }
  function loadFonts() {
    try {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      const sample = 'Thiên Thư Ấn Đã Nứt Giang Hồ Đồ Rút Kiếm Nhịp Trận Khắc Phố';
      return Promise.race([
        Promise.all([document.fonts.load("700 32px 'HV Brush'", sample), document.fonts.load("700 16px 'HV UI'", sample), document.fonts.load("600 16px 'HV UI'", sample)]),
        new Promise(r => setTimeout(r, 2500))
      ]).catch(() => {});
    } catch (_) { return Promise.resolve(); }
  }

  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'hvBookTut'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<canvas class="hbt-canvas"></canvas>' +
      '<div class="hbt-bar"><button type="button" class="hbt-cta"></button><button type="button" class="hbt-skip">Bỏ qua hướng dẫn</button></div>' +
      '<div class="hbt-live" aria-live="polite"></div>';
    document.body.appendChild(root);
    canvas = root.querySelector('canvas'); ctx = canvas.getContext('2d');
    bar = root.querySelector('.hbt-bar'); cta = root.querySelector('.hbt-cta'); skip = root.querySelector('.hbt-skip'); live = root.querySelector('.hbt-live');
    cta.addEventListener('click', onCta); skip.addEventListener('click', onSkip);
    renderer = RB.create({ images });
    director = RB.createDirector(renderer, { reducedMotion: reduced });
    director.on('impact', k => sfx(k === 'open' ? 'drop' : k === 'cover' ? 'cover' : k === 'turn' ? 'flip' : k === 'stamp' ? 'stamp' : 'close'));
    director.on('closed', () => { if (phase === 'closing') onClosed(); });
    resize(); addEventListener('resize', resize);
  }
  function resize() {
    if (!canvas) return;
    // Vẽ đúng mật độ điểm ảnh của màn hình (iPhone = 3), không chặn ở 2, để chữ và tranh trong sách nét.
    dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1)); W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    director.resize(W, H, dpr);
  }

  // ---------- máy trạng thái ----------
  // phase: idle | book (sách mở, chặn chạm) | closing | hint (sách gập, chỉ nút) | wait (chờ trận xong)
  let prog = { step: 0, done: false }, phase = 'idle', raf = 0, hintRect = null, hintLabel = '', hintAlpha = 0, lastPoll = 0, battleDoneAt = 0;
  let speedAtHint = null, resultSeen = false, afterPull = false;

  // Sách mở thì trận trong khung giữ lượt kế tiếp, để người chơi đọc xong mới đánh tiếp.
  let holdOn = false;
  function syncHold() {
    const want = !prog.done && (phase === 'book' || phase === 'closing');
    try { const f = $('hvBattleFrame'); if (f && f.contentWindow) f.contentWindow.__HV_TURN_HOLD = want; } catch (_) {}
    holdOn = want;
  }
  function setPhase(p) {
    phase = p;
    syncHold();
    if (!root) return;
    root.dataset.phase = p;
    root.classList.toggle('is-blocking', p === 'book');
    root.setAttribute('aria-hidden', p === 'book' ? 'false' : 'true');
  }
  function showBar(on) { if (bar) bar.classList.toggle('is-on', !!on); }

  function stepDoneNow(i) {
    switch (STEPS[i] && STEPS[i].key) {
      case 'city': return mapOpen() || sceneOpen() || !!battleFrame();
      case 'map': return sceneOpen() || !!battleFrame();
      case 'challenge': { const s = battleState(); return !!s && (s.mode === 'battle' || s.mode === 'result'); }
      case 'speed': { const s = battleState(); if (!s) return !battleFrame() && resultSeen; if (s.mode === 'result') { resultSeen = true; return true; } return speedAtHint != null && s.speed !== speedAtHint; }
      case 'summon': return summonOpen();
      case 'pull': return !hasStarterPull();
      default: return false;
    }
  }
  // Có thể mở sách cho bước i ở màn hiện tại không?
  function canOpen(i) {
    const k = STEPS[i].key;
    if (k === 'city') return onHub() && !summonOpen();
    if (k === 'map') return mapOpen();
    if (k === 'challenge') return sceneOpen();
    if (k === 'speed') { const s = battleState(); return !!s && s.mode === 'battle'; }
    if (k === 'summon') return !battleFrame() && (onHub() || mapOpen() || sceneOpen() || summonOpen());
    if (k === 'pull') return summonOpen() && !!locate(STEPS[i].target);
    if (k === 'final') return true;
    return false;
  }

  function openStep(i, first) {
    const s = STEPS[i];
    build(); setPhase('book');
    const hist = first ? [] : STEPS.slice(Math.max(0, i - 2), i).map(x => ({ left: x.left, right: x.right }));
    director.open(performance.now(), s.left, s.right, hist);
    cta.textContent = s.cta; showBar(false);
    live.textContent = s.left.title + '. ' + (s.right.lines || []).join(' ') + (s.right.task ? ' ' + s.right.task : '');
    if (!first) sfx('flip');
    setTimeout(() => sfx('clasp'), reduced ? 0 : 330);
    playVoice(i, reduced ? 250 : 650);
    // nút hiện khi chữ đã thấm xong
    setTimeout(() => { if (phase === 'book') showBar(true); }, reduced ? 350 : 1350);
    if (s.stamp) setTimeout(() => { if (phase === 'book') director.stamp(performance.now()); }, reduced ? 300 : 1250);
    loop();
  }

  // Gập sách: hoạt cảnh ~0,7 giây; nếu máy chậm làm khung hình rơi thì vẫn xong trong 1 giây.
  let closeTok = 0;
  function closeBook(target) {
    const tok = ++closeTok;
    setPhase('closing');
    director.close(performance.now(), target);
    setTimeout(() => { if (tok === closeTok && phase === 'closing') onClosed(); }, reduced ? 500 : 1000);
  }
  function onCta() {
    if (phase !== 'book') return;
    const s = STEPS[prog.step];
    showBar(false); stopVoice(220);
    if (s.final) { finish(); return; }
    if (s.go) {
      // Trang dẫn đường: gập sách rồi tự mở màn cần tới (Chiêu Mộ), không bắt người chơi tự tìm nút.
      closeBook(null);
      setTimeout(() => { try { if (typeof navTo === 'function') navTo(s.go); } catch (_) {} }, reduced ? 200 : 650);
      return;
    }
    const t = s.target ? locate(s.target, s.inBattle) : null;
    closeBook(t ? { x: t.x, y: t.y, w: t.w, h: t.h } : null);
  }
  function onSkip() {
    prog = { step: prog.step, done: true }; writeProgress(prog);
    showBar(false); stopVoice(180); closeBook(null);
  }
  function finish() {
    prog = { step: STEPS.length - 1, done: true }; writeProgress(prog);
    stopVoice(600); closeBook(null);
  }
  function onClosed() {
    stopVoice(150);
    if (prog.done) { setPhase('idle'); stopSoon(); return; }
    const s = STEPS[prog.step];
    if (s.key === 'speed') { const st = battleState(); speedAtHint = st ? st.speed : 1; }
    hintAlpha = 0; setPhase('hint');
  }

  function advance() {
    resultSeenCheck();
    if (STEPS[prog.step] && STEPS[prog.step].key === 'pull') afterPull = true;
    let next = Math.min(prog.step + 1, STEPS.length - 1);
    while (next < STEPS.length - 1 && !stepApplies(next)) next++;
    prog = { step: next, done: false };
    writeProgress(prog);
    hintRect = null; setPhase('idle');
  }
  function resultSeenCheck() { const s = battleState(); if (s && s.mode === 'result') resultSeen = true; }

  // Gợi ý đường quay lại: nếu nút của bước hiện tại không có trên màn, chỉ nút của bước trước.
  function hintTarget() {
    for (let i = prog.step; i >= 0; i--) {
      const s = STEPS[i];
      // không lùi qua hai trang Lời Tựa: đã gọi xong thì đừng chỉ ngược về Chiêu Mộ
      if (i < prog.step && s.starterPull && !STEPS[prog.step].starterPull) break;
      if (!s.target) continue;
      const t = locate(s.target, s.inBattle);
      if (t) return { rect: t, label: i === prog.step ? s.hint : 'Quay lại: ' + s.hint };
    }
    return null;
  }

  let shownStep = -1;
  function poll(now) {
    if (now - lastPoll < 200) return; lastPoll = now;
    syncHold();
    if (prog.done || phase === 'book' || phase === 'closing') return;
    skipToApplicable();
    resultSeenCheck();
    if (stepDoneNow(prog.step)) { advance(); battleDoneAt = 0; }
    const cur = STEPS[prog.step];
    if (shownStep !== prog.step) {
      if (afterPull && cur.key === 'city') {
        // vừa gọi ×10: để người chơi xem hết màn lật thẻ, về Thành Chính rồi mới mở Trang Một
        if (onHub() && !summonOpen()) {
          if (!battleDoneAt) battleDoneAt = now;
          if (now - battleDoneAt > 600) { shownStep = prog.step; openStep(prog.step, false); return; }
        } else battleDoneAt = 0;
      } else if (cur.final) {
        // chờ trận đầu xong (màn kết quả, hoặc đã rời trận) rồi mới đóng ấn
        if (resultSeen || !battleFrame()) {
          if (!battleDoneAt) battleDoneAt = now;
          if (now - battleDoneAt > 1200) { shownStep = prog.step; openStep(prog.step, false); return; }
        }
      } else if (canOpen(prog.step)) { shownStep = prog.step; openStep(prog.step, !opened); return; }
    }
    if (phase === 'idle') setPhase('hint');
    let h = cur.final ? null : hintTarget();
    if (afterPull && cur.key === 'city' && summonOpen()) { const b = locate('#hvSummonRoot .hva-close'); if (b) h = { rect: b, label: 'Về Thành Chính' }; }
    hintRect = h ? h.rect : null; hintLabel = h ? h.label : '';
  }

  let opened = false, stopTimer = 0;
  function loop() {
    if (raf) return;
    const tick = now => {
      raf = 0;
      poll(now);
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (phase === 'book' || phase === 'closing') {
        opened = true;
        const st = director.step(now); renderer.draw(ctx, W, H, st);
      } else if (phase === 'hint') {
        hintAlpha = Math.min(1, hintAlpha + 0.06);
        const st = director.step(now); if (st.particles && st.particles.length) renderer.draw(ctx, W, H, { particles: st.particles, alpha: 0 });
        if (hintRect) renderer.drawHint(ctx, W, H, { rect: hintRect, label: hintLabel, alpha: hintAlpha }, now);
      }
      if (prog.done && phase === 'idle') return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function stopSoon() {
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => { if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } if (root) root.classList.add('is-gone'); }, 400);
  }

  // ---------- khởi động ----------
  let started = false;
  function start(force) {
    if (started && !force) return;
    started = true;
    loadVoice(voiceUrl(prog.step));
    Promise.all([loadImages(), loadFonts()]).then(() => {
      build(); if (renderer) renderer.invalidate();
      if (root) root.classList.remove('is-gone');
      setPhase('idle'); loop();
    });
  }
  function boot() {
    let tries = 0;
    const tick = () => {
      tries++;
      if (!bootReady()) { if (tries < 1200) setTimeout(tick, 400); return; }
      // chờ save tải xong (save mây có thể thay P ngay sau đăng nhập)
      setTimeout(() => {
        prog = readProgress();
        if (FORCE) { prog = { step: 0, done: false }; writeProgress(prog); }
        else if (automated) return;
        else if (prog.done) return;
        else if (prog.step === 0 && isVeteran()) { prog = { step: 0, done: true }; writeProgress(prog); return; }
        start();
      }, 900);
    };
    tick();
  }

  window.HonVietBookTutorial = Object.freeze({
    replay() { stopVoice(100); prog = { step: 0, done: false }; writeProgress(prog); opened = false; shownStep = -1; resultSeen = false; if (director) director.reset(); start(true); setPhase('idle'); loop(); },
    state() { return { phase, step: prog.step, done: prog.done, key: STEPS[prog.step] && STEPS[prog.step].key, hint: !!hintRect, voice: voiceSet, speaking: !!voiceNow, holding: holdOn }; },
    // Đang dẫn người chơi mới (để các mẹo 💡 khác chờ, khỏi chồng lên sách).
    active() { return started && !prog.done; },
    skip() { onSkip(); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
})();
