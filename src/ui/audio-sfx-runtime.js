(() => {
  'use strict';
  if (window.HonVietSfx) return;
  const files = {
    'tich-dao-blink':'tich-dao/blink.wav','tich-dao-slash':'tich-dao/slash.wav','tich-dao-sword-rain':'tich-dao/sword-rain.wav','tich-dao-execute-impact':'tich-dao/execute-impact.wav',
    'hong-thuong-impact':'hong-thuong/impact.wav',
    'be-an-basic':'be-an/basic.wav',
'be-an-basic-hit':'be-an/basic-hit.wav',
    'be-an-ultimate':'be-an/ultimate.wav',
    'be-an-special':'be-an/special.wav',
    'bach-ho-atk':'bach-ho/atk.wav','bach-ho-ultimate':'bach-ho/ultimate.wav',
    'hac-xa-atk':'hac-xa/atk.wav','hac-xa-ultimate':'hac-xa/ultimate.wav',
    'thiet-giap-nguu-atk':'thiet-giap-nguu/atk.wav','thiet-giap-nguu-ultimate':'thiet-giap-nguu/ultimate.wav','huong-chu-luyen-dan-atk':'huong-chu-luyen-dan/atk.wav','huong-chu-luyen-dan-ultimate':'huong-chu-luyen-dan/ultimate.wav','khaos-atk':'khaos/basic.wav','khaos-ultimate':'khaos/ultimate.wav','son-tac-atk':'son-tac/atk.wav','thien-anh-atk':'thien-anh/atk.wav','thien-anh-ultimate':'thien-anh/ultimate.wav','thuy-trai-chua-atk':'thuy-trai-chua/atk.wav','thuy-trai-chua-ultimate':'thuy-trai-chua/ultimate.wav','son-tac-ultimate':'son-tac/ultimate.wav','ho-phap-ba-dau-atk':'ho-phap-ba-dau/atk.wav','ho-phap-ba-dau-ultimate':'ho-phap-ba-dau/ultimate.wav',
'ulti-name':'ui/ulti-name.wav',  // tên tuyệt kỹ hiện ra (owner 2026-10-24)
    'co-nuong-pierce':'co-nuong/pierce.wav',
    'dinh-loi-atk':'dinh-loi/atk.m4a',
    'dinh-loi-ultimate':'dinh-loi/ultimate.m4a',
    'thay-mo-ultimate':'thay-mo/ultimate.m4a',
    'co-nuong-atk':'co-nuong/tm_shyy_c.wav',
    'co-nuong-ultimate':'co-nuong/tm_bylh_f.wav',
'tieu-phong-basic-x1':'tieu-phong/basic-x1.m4a','tieu-phong-basic-x2':'tieu-phong/basic-x2.m4a','tieu-phong-basic-x3':'tieu-phong/basic-x3.m4a','tieu-phong-ultimate-x1':'tieu-phong/ultimate-x1.m4a','tieu-phong-ultimate-x2':'tieu-phong/ultimate-x2.m4a','tieu-phong-ultimate-x3':'tieu-phong/ultimate-x3.m4a',
    'ky-van-basic-x1':'ky-van/basic-x1.m4a','ky-van-basic-x2':'ky-van/basic-x2.m4a','ky-van-basic-x3':'ky-van/basic-x3.m4a','ky-van-ultimate-x1':'ky-van/ultimate-x1.m4a','ky-van-ultimate-x2':'ky-van/ultimate-x2.m4a','ky-van-ultimate-x3':'ky-van/ultimate-x3.m4a',
    ui: 'se_button_click.mp3', select: 'se_icon_click.wav',
    victory: 'se_battlewin.mp3', defeat: 'se_battlelose.mp3', heal: 'se_gift.mp3',
    basic: '201800_se_atk.wav', skill: '201800_se_s1.wav',
    ultimate: '201800_se_s2.wav', 'forge-reveal': '400500_se_s1_beaten.wav',
    'linh-dong-atk': 'linh-dong/atk.wav', 'linh-dong-ult': 'linh-dong/ult.wav',
    'bach-dien-atk': 'bach-dien/atk.wav', 'bach-dien-ult': 'bach-dien/ult.wav'
  };
  // Cues of heroes described by assets/characters/*/hero.json; filled by scripts/authored-hero-install.mjs.
  const authoredFiles = /*HV_AUTHORED_SFX*/{}/*HV_AUTHORED_SFX_END*/;
  Object.assign(files, authoredFiles);
  // ULT_LEVELS_V1 (owner 15/12/2026 "cải thiện tối đa vfx sfx"): gain in dB for the ultimate cues of heroes whose
  // ultimate was quieter than their own basic attack or far below the roster. The files are untouched; the values come
  // from scripts/audio/build-ult-levels.py (measured loudest 300 ms, peak-limited so a boosted cue never clips alone).
  const levels = /*HV_ULT_LEVELS*/{"can-hon-phan-quan-ultimate":9.0,"can-hon-phan-quan-ultimate-hit":9.0,"can-hon-phan-quan-ultimate-vfx":9.0,"chi-dien-hon-su-ultimate":2.9,"chi-dien-hon-su-ultimate-hit":2.9,"chi-dien-hon-su-ultimate-vfx":2.9,"chu-tuoc-hoa-than-ultimate":5.1,"chu-tuoc-hoa-than-ultimate-hit":5.1,"chu-tuoc-hoa-than-ultimate-vfx":5.1,"chuc-long-hoa-dong-ultimate":2.4,"chuc-long-hoa-dong-ultimate-hit":2.4,"chuc-long-hoa-dong-ultimate-vfx":2.4,"cot-luan-thiet-nu-ultimate":4.2,"cot-luan-thiet-nu-ultimate-hit":4.2,"cot-luan-thiet-nu-ultimate-vfx":4.2,"da-diep-ultimate":2.6,"da-diep-ultimate-hit":2.6,"da-diep-ultimate-vfx":2.6,"dang-lung-ngu-nu-ultimate":2.9,"dang-lung-ngu-nu-ultimate-hit":2.9,"dang-lung-ngu-nu-ultimate-vfx":2.9,"dao-ngau-tuong-quan-ultimate":9.0,"dao-ngau-tuong-quan-ultimate-hit":9.0,"dao-ngau-tuong-quan-ultimate-vfx":9.0,"hau-tho-dia-mau-ultimate":1.2,"hau-tho-dia-mau-ultimate-hit":1.2,"hau-tho-dia-mau-ultimate-vfx":1.2,"ho-lo-thon-thien-dong-ultimate":0.7,"ho-lo-thon-thien-dong-ultimate-hit":0.7,"ho-lo-thon-thien-dong-ultimate-vfx":0.7,"hoa-nghiet-nu-ultimate":1.3,"hoa-nghiet-nu-ultimate-hit":1.3,"hoa-nghiet-nu-ultimate-vfx":1.3,"hoa-tinh-lan-ultimate":2.9,"hoa-tinh-lan-ultimate-hit-1":2.9,"hoa-tinh-lan-ultimate-hit-2":2.9,"huong-hoa-vo-dau-tang-ultimate":5.7,"huong-hoa-vo-dau-tang-ultimate-hit":5.7,"huong-hoa-vo-dau-tang-ultimate-vfx":5.7,"khac-an-lao-tuong-ultimate":0.7,"khac-an-lao-tuong-ultimate-hit":0.7,"khac-an-lao-tuong-ultimate-vfx":0.7,"kho-lau-cham-nu-ultimate":5.4,"kho-lau-cham-nu-ultimate-hit":5.4,"kho-lau-cham-nu-ultimate-vfx":5.4,"lang-chan-ultimate":5.3,"lang-chan-ultimate-hit":5.3,"lang-chan-ultimate-vfx":5.3,"lang-tieu-ultimate":1.6,"lang-tieu-ultimate-hit":1.6,"lang-tieu-ultimate-vfx":1.6,"nghiep-hoa-tu-la-ultimate":4.5,"nghiep-hoa-tu-la-ultimate-hit":4.5,"nghiep-hoa-tu-la-ultimate-vfx":4.5,"nguyet-diep-ultimate":6.6,"nguyet-diep-ultimate-hit":6.6,"nguyet-diep-ultimate-vfx":6.6,"nyx-ultimate":2.3,"nyx-ultimate-hit":2.3,"nyx-ultimate-vfx":2.3,"qua-nhan-khong-mat-ultimate":2.8,"qua-nhan-khong-mat-ultimate-hit":2.8,"qua-nhan-khong-mat-ultimate-vfx":2.8,"sa-lau-lao-quy-ultimate":2.3,"sa-lau-lao-quy-ultimate-hit":2.3,"sa-lau-lao-quy-ultimate-vfx":2.3,"thach-dien-phat-tu-ultimate":1.3,"thach-dien-phat-tu-ultimate-boom":1.3,"thach-dien-phat-tu-ultimate-hit":1.3,"thach-dien-phat-tu-ultimate-vfx":1.3,"thach-thai-mau-ultimate":5.9,"thach-thai-mau-ultimate-hit":5.9,"thach-thai-mau-ultimate-vfx":5.9,"thanh-de-xuan-than-ultimate":5.7,"thanh-de-xuan-than-ultimate-hit":5.7,"thanh-de-xuan-than-ultimate-vfx":5.7,"thiet-hac-dao-nhan-ultimate":1.2,"thiet-hac-dao-nhan-ultimate-hit":1.2,"thiet-hac-dao-nhan-ultimate-vfx":1.2,"thiet-phien-ke-nu-ultimate":6.7,"thiet-phien-ke-nu-ultimate-hit":6.7,"thiet-phien-ke-nu-ultimate-vfx":6.7,"thiet-thi-ma-quan-ultimate":3.8,"thiet-thi-ma-quan-ultimate-hit":3.8,"thiet-thi-ma-quan-ultimate-vfx":3.8,"tho-a-ultimate":2.3,"tho-a-ultimate-hit":2.3,"tho-a-ultimate-vfx":2.3,"tinh-mac-ult-boom":4.1,"tinh-mac-ult-fall":4.1,"tinh-mac-ult-slam":4.1,"tinh-mac-ultimate":4.1,"tinh-mac-ultimate-hit":4.1,"tinh-mac-ultimate-vfx":4.1,"toa-lien-tu-nu-ultimate":1.1,"toa-lien-tu-nu-ultimate-hit":1.1,"toa-lien-tu-nu-ultimate-vfx":1.1,"toan-ban-thuong-nhan-ultimate":5.0,"toan-ban-thuong-nhan-ultimate-hit":5.0,"toan-ban-thuong-nhan-ultimate-vfx":5.0,"trieu-cot-ba-bong-ultimate":9.0,"trieu-cot-ba-bong-ultimate-hit":9.0,"trieu-cot-ba-bong-ultimate-vfx":9.0,"truc-nhan-vo-cot-ultimate":8.5,"truc-nhan-vo-cot-ultimate-hit":8.5,"truc-nhan-vo-cot-ultimate-vfx":8.5,"trung-co-dong-tu-ultimate":6.1,"trung-co-dong-tu-ultimate-hit":6.1,"trung-co-dong-tu-ultimate-vfx":6.1,"van-phong-ultimate":0.9,"van-phong-ultimate-hit":0.9,"van-phong-ultimate-wind":0.9,"xich-nhat-dao-dong-ultimate":8.5,"xich-nhat-dao-dong-ultimate-hit":8.5,"xich-nhat-dao-dong-ultimate-vfx":8.5}/*HV_ULT_LEVELS_END*/;
  const levelGain = event => { const db = Number(levels[event]); return Number.isFinite(db) ? Math.pow(10, db / 20) : 1; };
  // COMBAT_BUS_V1: every combat cue goes through one gentle limiter. A single cue (<= -8 dBFS) passes untouched; only the
  // sum of several cues landing together (an ultimate on a full team) is held back instead of clipping into a crackle.
  const defaults = Object.freeze({ bgm: 0.34, sfx: 1 });
  const clampLevel = (value, fallback) => {
    if (value == null || value === '' || !Number.isFinite(Number(value))) return fallback;
    return Math.max(0, Math.min(1, Number(value)));
  };
  let storedPrefs;
  function savedLevels() {
    // Host settings follow the live profile, including an account switch or cloud restore.
    try { if (typeof P !== 'undefined' && P) return P.profile?.vol || {}; } catch (_) {}
    // Direct battle.html has no host P. Read the same origin's saved levels only once.
    if (storedPrefs === undefined) {
      storedPrefs = {};
      try {
        const raw = window.localStorage?.getItem('an_ba_dao_save_v1');
        if (raw) storedPrefs = JSON.parse(raw)?.profile?.vol || {};
      } catch (_) {}
    }
    return storedPrefs;
  }
  const getVolume = kind => clampLevel(savedLevels()[kind], defaults[kind]);
  window.HonVietAudioLevels = Object.freeze({ get: getVolume, defaults });

  // The master is after any combat limiter, so moving the slider never changes cue balance.
  const volumes = new WeakMap();
  let activeMaster = null;
  function setVolume(value) {
    const n = clampLevel(value, defaults.sfx);
    if (activeMaster) activeMaster.gain.value = n;
    return n;
  }
  function sfxMaster(c) {
    if (!volumes.has(c)) {
      const node = c.createGain();
      node.connect(c.destination);
      volumes.set(c, node);
    }
    activeMaster = volumes.get(c);
    setVolume(getVolume('sfx'));
    return activeMaster;
  }
  const buses = new WeakMap();
  function combatBus(c, output) {
    if (!c || typeof c.createDynamicsCompressor !== 'function') return output;
    let bus = buses.get(c);
    if (!bus) {
      try {
        bus = c.createDynamicsCompressor();
        bus.threshold.value = -8; bus.knee.value = 4; bus.ratio.value = 12; bus.attack.value = 0.002; bus.release.value = 0.12;
        bus.connect(output);
      } catch (_) { bus = output; }
      buses.set(c, bus);
    }
    return bus;
  }
  const assetBase = new URL('assets/audio/sfx/', document.baseURI).href;
  let parentBus = null, parentPerformanceOffsetMs = 0;
  try {
    if (window.parent !== window) {
      const shared = window.parent.HonVietSfx;
      parentBus = shared?.createBattleChannel ? shared.createBattleChannel() : shared;
      const localOrigin = Number(performance.timeOrigin);
      const parentOrigin = Number(window.parent.performance?.timeOrigin);
      if (Number.isFinite(localOrigin) && Number.isFinite(parentOrigin)) {
        // Convert a child performance.now() timestamp into the parent's clock:
        // parentNow = childNow + childTimeOrigin - parentTimeOrigin.
        parentPerformanceOffsetMs = localOrigin - parentOrigin;
      } else {
        const localNow = Number(performance.now());
        const parentNow = Number(window.parent.performance?.now?.());
        if (Number.isFinite(localNow) && Number.isFinite(parentNow)) parentPerformanceOffsetMs = parentNow - localNow;
      }
    }
  } catch (_) {}
  const translatePerformanceFields = (item, delta) => {
    const copy = { ...item };
    for (const key of Object.keys(copy)) {
      if (/PerformanceMs$/.test(key) && Number.isFinite(Number(copy[key]))) copy[key] = Number(copy[key]) + delta;
    }
    return copy;
  };
  const optionsForParent = options => {
    if (!parentBus || !parentPerformanceOffsetMs) return options;
    const copy = { ...options };
    for (const key of ['cuePerformanceMs', 'audibleAtPerformanceMs']) {
      if (Number.isFinite(Number(copy[key]))) copy[key] = Number(copy[key]) + parentPerformanceOffsetMs;
    }
    return copy;
  };
  const active = new Set(), buffers = new Map(), loads = new Map(), analyses = new Map(), last = new Map();
  let lastReactionAt = -Infinity;
  const timing = [];
  const recordTiming = detail => {
    const item = { atPerformanceMs: performance.now(), ...detail };
    timing.push(item);
    if (timing.length > 160) timing.splice(0, timing.length - 160);
    return item;
  };
  function analyseBuffer(event, buffer) {
    if (analyses.has(event)) return analyses.get(event);
    const fallback = { audibleLeadInMs: 0, dominantCueMs: 0, method: 'unavailable' };
    if (!buffer || typeof buffer.getChannelData !== 'function' || !Number.isFinite(buffer.sampleRate) || buffer.sampleRate <= 0 || !buffer.numberOfChannels) {
      analyses.set(event, fallback); return fallback;
    }
    const sampleRate = buffer.sampleRate, channels = Math.max(1, buffer.numberOfChannels | 0);
    const first = buffer.getChannelData(0), length = first?.length || 0;
    if (!length) { analyses.set(event, fallback); return fallback; }
    const channelData = [first];
    for (let channel = 1; channel < channels; channel += 1) channelData.push(buffer.getChannelData(channel));
    const onsetWindow = Math.max(1, Math.round(sampleRate * 0.005));
    const peakWindow = Math.max(1, Math.round(sampleRate * 0.010));
    const onsetThreshold = Math.pow(10, -50 / 20);
    const onsetRing = new Float64Array(onsetWindow), peakRing = new Float64Array(peakWindow);
    let onsetSum = 0, peakSum = 0, onsetFrame = null, dominantFrame = 0, dominantRms = -1;
    for (let frame = 0; frame < length; frame += 1) {
      let power = 0;
      for (let channel = 0; channel < channels; channel += 1) {
        const value = Number(channelData[channel]?.[frame]) || 0;
        power += value * value;
      }
      power /= channels;
      const oi = frame % onsetWindow; onsetSum += power - onsetRing[oi]; onsetRing[oi] = power;
      const pi = frame % peakWindow; peakSum += power - peakRing[pi]; peakRing[pi] = power;
      if (onsetFrame === null && frame >= onsetWindow - 1 && Math.sqrt(onsetSum / onsetWindow) >= onsetThreshold) {
        onsetFrame = Math.max(0, frame - onsetWindow + 1);
      }
      if (frame >= peakWindow - 1) {
        const rms = Math.sqrt(peakSum / peakWindow);
        if (rms > dominantRms) { dominantRms = rms; dominantFrame = Math.max(0, frame - peakWindow + 1); }
      }
    }
    const result = {
      audibleLeadInMs: ((onsetFrame ?? 0) * 1000) / sampleRate,
      dominantCueMs: (dominantFrame * 1000) / sampleRate,
      method: 'decoded-buffer:rms-5ms--50db/onset;rms-10ms-max/dominant'
    };
    analyses.set(event, result);
    return result;
  }
  function timingEvents() {
    if (parentBus?.timingEvents) {
      return parentBus.timingEvents().map(item => ({
        ...translatePerformanceFields(item, -parentPerformanceOffsetMs),
        performanceClockDomain: 'battle-local',
        parentPerformanceOffsetMs
      }));
    }
    return timing.map(item => ({ ...item, performanceClockDomain: 'local', parentPerformanceOffsetMs: 0 }));
  }
  let ownContext = null, combatEnabled = true, combatEpoch = 0, played = 0;
  let battleSession = 0, disposed = false;
  const stamp = (key, value) => { document.documentElement.dataset[key] = String(value); };
  function context() {
    const early = window.__HV_EARLY_CTX;
    const shared = window.HonVietAudio?.context();
    if (shared) return shared;
    if (early) {
      ownContext = ownContext || early;
      return ownContext;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ownContext && AC) ownContext = new AC();
    return ownContext;
  }
  async function load(event) {
    if (buffers.has(event)) return buffers.get(event);
    if (loads.has(event)) return loads.get(event);
    const c = context();
    if (!c) throw new Error('Web Audio unavailable');
    const task = fetch(assetBase + files[event], { cache: 'force-cache' })
      .then(r => { if (!r.ok) throw new Error(`SFX ${event}: HTTP ${r.status}`); return r.arrayBuffer(); })
      .then(bytes => c.decodeAudioData(bytes))
      .then(buffer => { buffers.set(event, buffer); stamp('sfxLoaded', buffers.size); return buffer; })
      .finally(() => loads.delete(event));
    loads.set(event, task);
    return task;
  }
  // HV_SFX_READINESS_V1: decoding is not playback and is safe before release.
  async function prepare(event, options = {}) {
    if (disposed || options.signal?.aborted || !files[event]) return false;
    if (parentBus) return parentBus.prepare ? parentBus.prepare(event, options) : false;
    let timer, onAbort;
    try {
      const buffer = await new Promise((resolve, reject) => {
        onAbort = () => reject(new Error('SFX preparation cancelled'));
        options.signal?.addEventListener('abort', onAbort, { once: true });
        if (options.signal?.aborted) { onAbort(); return; }
        timer = setTimeout(() => reject(new Error('SFX preparation timeout')), Math.max(1, Number(options.timeoutMs) || 2000));
        load(event).then(resolve, reject);
      });
      if (buffer) analyseBuffer(event, buffer);
      return !disposed && !options.signal?.aborted;
    } catch (error) {
      stamp('sfxPrepareError', error.message || error);
      return false;
    } finally {
      clearTimeout(timer);
      if (onAbort) options.signal?.removeEventListener('abort', onAbort);
    }
  }
  function report(error) {
    stamp('sfxError', error.message || error);
    console.warn('[HonViet SFX]', error);
  }
  function unlock() {
    if (disposed) return Promise.resolve(false);
    if (parentBus) return parentBus.unlock();
    const c = context();
    if (!c) { stamp('sfxState', 'unsupported'); return Promise.resolve(false); }
    // resume() is invoked synchronously inside the real click/touch gesture.
    const resumed = window.HonVietAudio?.unlock
      ? window.HonVietAudio.unlock()
      : c.state === 'running' ? Promise.resolve() : c.resume();
    return resumed.then(() => {
      stamp('sfxState', c.state);
      if (c.state !== 'running') return false;
      // A hub gesture needs only the UI cues. Active battles already prepare
      // their own actors/action cues; explicit play still loads a cache miss.
      for (const event of ['ui', 'select']) load(event).catch(report);
      return true;
    }).catch(error => { report(error); return false; });
  }
  function stopCombat() {
    if (parentBus) return parentBus.stopCombat();
    combatEpoch += 1;
    window.HonVietAudio?.stopCombat?.();
    for (const voice of active) if (voice.group === 'combat') {
      voice.cancelled = true;
      if (voice.timingEvent) {
        voice.timingEvent.cancelled = true;
        voice.timingEvent.cancelReason = 'combat-stop';
        voice.timingEvent.cancelledPerformanceMs = performance.now();
      }
      try { voice.source.stop(); } catch (_) {}
      voice.cleanup();
    }
  }
  function setCombatEnabled(enabled) {
    if (disposed) return;
    if (parentBus) return parentBus.setCombatEnabled(enabled);
    combatEnabled = Boolean(enabled);
    if (!combatEnabled) stopCombat();
    else window.HonVietAudio?.beginCombat?.();
    stamp('sfxCombatEnabled', combatEnabled);
  }
  function endBattle() {
    if (parentBus) return parentBus.dispose ? parentBus.dispose() : parentBus.stopCombat?.();
    battleSession += 1;
    setCombatEnabled(false);
    stamp('sfxBattleActive', false);
  }
  function createBattleChannel() {
    stopCombat();
    const session = ++battleSession;
    setCombatEnabled(true);
    stamp('sfxBattleActive', true);
    const ownsSession = () => !disposed && session === battleSession;
    return {
      play: (event, options = {}) => ownsSession() && event !== 'forge-reveal'
        ? play(event, { ...options, group: ['ui', 'select'].includes(event) ? 'ui' : 'combat', battleSession: session })
        : Promise.resolve(false),
      prepare: (event, options = {}) => ownsSession() ? prepare(event, options) : Promise.resolve(false),
      unlock: () => ownsSession() ? unlock() : Promise.resolve(false),
      stopCombat: () => { if (ownsSession()) stopCombat(); },
      setCombatEnabled: enabled => { if (ownsSession()) setCombatEnabled(enabled); },
      isBattleActive: ownsSession,
      timingEvents: () => ownsSession() ? timingEvents() : [],
      dispose: () => { if (ownsSession()) endBattle(); }
    };
  }
  function isBattleActive() { return !disposed && (parentBus?.isBattleActive?.() ?? true); }
  function dispose() {
    if (disposed) return;
    // End the owned channel before closing this document. Old pagehide events
    // must never silence the next battle's channel in the shared parent.
    endBattle();
    disposed = true;
    for (const media of document.querySelectorAll?.('audio,video') || []) {
      try { media.pause(); media.currentTime = 0; } catch (_) {}
    }
  }
  async function play(event, options = {}) {
    const requestedAt = Date.now(), requestedPerformanceMs = performance.now();
    if (options.signal?.aborted) return false;
    if (!isBattleActive()) return false;
    if (parentBus) return parentBus.play(event, optionsForParent(options));
    if (!files[event] || getVolume('sfx') <= 0) return false;
    // Forge audio belongs to an explicit shell UI command, never combat.
    if (event === 'forge-reveal' && options.group !== 'ui') return false;
    const group = options.group || (['ui', 'select'].includes(event) ? 'ui' : 'combat');
    if (options.battleSession !== undefined && options.battleSession !== battleSession) return false;
    if (group === 'combat' && !combatEnabled) return false;
    const c = context();
    stamp('sfxState', c?.state || 'unsupported');
    if (!c || c.state !== 'running') return false;
    const now = performance.now(), key = group + ':' + event;
    if (now - (last.get(key) ?? -Infinity) < (event === 'co-nuong-pierce' ? 0 : event === 'forge-reveal' ? 120 : 70)) return false;
    // Voice priority (owner quality bar 14/12/2026, "tiếng ulti không bị cắt"): 0 = a victim's own hit reaction,
    // 1 = every other cue (default). Reactions of several targets struck in the same moment are merged into one
    // voice, so an ultimate that hits a whole team no longer floods the 6-voice pool.
    const priority = Number.isFinite(Number(options.priority)) ? Number(options.priority) : 1;
    if (priority <= 0 && now - lastReactionAt < 60) return false;
    if (priority <= 0) lastReactionAt = now;
    last.set(key, now);
    const ticket = combatEpoch;
    try {
      const buffer = await load(event);
      const decodedReadyPerformanceMs = performance.now();
      if (options.signal?.aborted || (Number.isFinite(options.maxDelayMs) && Date.now() - requestedAt > options.maxDelayMs)) {
        stamp('sfxLastResult', 'expired'); return false;
      }
      if (disposed || (options.battleSession !== undefined && options.battleSession !== battleSession)) return false;
      const masterLevel = getVolume('sfx');
      if (c.state !== 'running' || masterLevel <= 0) return false;
      if (group === 'combat' && (!combatEnabled || ticket !== combatEpoch)) return false;
      // Pool of 6: steal the oldest voice of the LOWEST priority, never a higher-priority one for a reaction.
      // Before 14/12/2026 the oldest voice of any kind was stopped, which cut the caster's ultimate cue as soon as
      // three targets reacted at the hit.
      while (active.size >= 6) {
        let victim = null;
        for (const v of active) if (!victim || v.priority < victim.priority) victim = v;
        if (victim.priority > priority) { stamp('sfxLastResult', 'dropped-low-priority'); return false; }
        try { victim.source.stop(); } catch (_) {}
        victim.cleanup();
      }
      const analysis = analyseBuffer(event, buffer);
      const cuePerformanceMs = Number.isFinite(Number(options.cuePerformanceMs))
        ? Number(options.cuePerformanceMs)
        : Number.isFinite(Number(options.audibleAtPerformanceMs)) ? Number(options.audibleAtPerformanceMs) : null;
      const sampleCue = options.sampleCue === 'dominant' ? 'dominant' : 'onset';
      // Owner 2026-10-26: MỌI tiếng phát đúng cao độ & tốc độ gốc. Trận nhúng bị ép x3, trước đây tiếng tướng
      // được tua theo tốc độ trận (AudioBufferSourceNode.playbackRate đổi cả tốc độ lẫn cao độ) -> nhanh gấp 3,
      // cao hơn ~19 nửa cung, owner nghe 'không đúng âm thanh gốc'. Nhịp phát vẫn theo tốc độ trận vì các runtime
      // tự canh thời điểm gọi play().
      const playbackRate=1;
      // ACCENT_SLICE_V1 (owner 15/12/2026): options.accent {before, after} plays only the cue's loudest moment,
      // `before` ms ahead of its dominant peak to `after` ms past it, with short fades. Used to re-strike a hero's own
      // ultimate-hit cue on each later wave of an area ultimate; the file itself is unchanged.
      const accent = options.accent && Number.isFinite(Number(options.accent.after)) ? options.accent : null;
      const sliceFromMs = accent ? Math.max(0, analysis.dominantCueMs - Math.max(0, Number(accent.before) || 0)) : 0;
      const sliceMs = accent ? Math.max(40, Math.min(buffer.duration * 1000 - sliceFromMs, analysis.dominantCueMs + Number(accent.after) - sliceFromMs)) : 0;
      const sampleCueOffsetMs = ((sampleCue === 'dominant' ? analysis.dominantCueMs : analysis.audibleLeadInMs) - sliceFromMs)/playbackRate;
      const source = c.createBufferSource(), gain = c.createGain();
      source.buffer = buffer;
      if(source.playbackRate)source.playbackRate.value=playbackRate;
      const extra = Number(options.gain);
      const level = (event === 'co-nuong-pierce' ? .20 : event === 'forge-reveal' ? 0.4 : group === 'ui' ? 0.3 : 0.38)
        * levelGain(event) * (Number.isFinite(extra) && extra >= 0 ? Math.min(extra, 2) : 1);
      gain.gain.value = level;
      const output = sfxMaster(c);
      source.connect(gain); gain.connect(group === 'combat' ? combatBus(c, output) : output);
      const voice = { source, group, priority, cleanup: null, cancelled: false, timingEvent: null };
      let cancel = null;
      voice.cleanup = () => {
        if (active.delete(voice)) stamp('sfxActive', active.size);
        if (cancel && options.signal) options.signal.removeEventListener('abort', cancel);
        try { source.disconnect(); gain.disconnect(); } catch (_) {}
      };
      cancel = () => {
        voice.cancelled = true;
        if (voice.timingEvent) {
          voice.timingEvent.cancelled = true;
          voice.timingEvent.cancelReason = 'signal-abort';
          voice.timingEvent.cancelledPerformanceMs = performance.now();
        }
        try { source.stop(); } catch (_) {}
        voice.cleanup();
      };
      if (options.signal) options.signal.addEventListener('abort', cancel, { once: true });
      source.onended = () => {
        if (voice.timingEvent) {
          voice.timingEvent.endedPerformanceMs = performance.now();
          voice.timingEvent.completed = !voice.cancelled;
        }
        voice.cleanup();
      };
      active.add(voice);
      const sourceRequestPerformanceMs = performance.now();
      const desiredSourcePerformanceMs = cuePerformanceMs === null ? null : cuePerformanceMs - sampleCueOffsetMs;
      const contextNow = Number(c.currentTime);
      let sourceScheduledPerformanceMs = sourceRequestPerformanceMs;
      let sourceStartContextTime = 0;
      let clockMapping = 'current-time';
      let outputTimestampContextTime = null;
      let outputTimestampPerformanceMs = null;
      let estimatedOutputLatencyMs = null;
      if (desiredSourcePerformanceMs !== null && Number.isFinite(contextNow)) {
        let outputTimestamp = null;
        try { outputTimestamp = c.getOutputTimestamp?.() || null; } catch (_) {}
        const outputContextTime = Number(outputTimestamp?.contextTime);
        const outputPerformanceMs = Number(outputTimestamp?.performanceTime);
        // A newly resumed output device can report (0,0), or a timestamp from
        // before suspension. Mapping the page clock through it schedules early
        // attacks seconds late; their action lease then cancels them unheard.
        const outputAgeMs = sourceRequestPerformanceMs - outputPerformanceMs;
        const freshOutputClock = Number.isFinite(outputContextTime) && Number.isFinite(outputPerformanceMs)
          && outputPerformanceMs > 0 && outputContextTime >= 0 && outputContextTime <= contextNow + .05
          && outputAgeMs >= -50 && outputAgeMs <= 1000;
        if (freshOutputClock) {
          clockMapping = 'output-timestamp';
          outputTimestampContextTime = outputContextTime;
          outputTimestampPerformanceMs = outputPerformanceMs;
          const earliestOutputPerformanceMs = outputPerformanceMs + Math.max(0, contextNow - outputContextTime) * 1000;
          estimatedOutputLatencyMs = Math.max(0, earliestOutputPerformanceMs - sourceRequestPerformanceMs);
          sourceScheduledPerformanceMs = Math.max(sourceRequestPerformanceMs, desiredSourcePerformanceMs, earliestOutputPerformanceMs);
          sourceStartContextTime = Math.max(contextNow, outputContextTime + Math.max(0, sourceScheduledPerformanceMs - outputPerformanceMs) / 1000);
        } else {
          sourceScheduledPerformanceMs = Math.max(sourceRequestPerformanceMs, desiredSourcePerformanceMs);
          sourceStartContextTime = contextNow + Math.max(0, sourceScheduledPerformanceMs - sourceRequestPerformanceMs) / 1000;
        }
      }
      // LATE_LEAD_IN_TRIM_V1 (owner 21/12/2026 "Dời lúc phát âm"): a cue asked for too late to start the file
      // early enough would land its hit after the frame. Skip only the quiet part before the sound's onset
      // (below the -50 dB onset gate, so nothing audible is cut), at most by how late it is, so the hit itself
      // still lands on the cue. The file and everything from its onset on play unchanged.
      const lateMs = desiredSourcePerformanceMs === null ? 0 : Math.max(0, sourceScheduledPerformanceMs - desiredSourcePerformanceMs);
      const leadInSkippedMs = accent ? 0 : Math.min(lateMs, Math.max(0, Number(analysis.audibleLeadInMs) || 0) / playbackRate);
      const expectedAudiblePerformanceMs = sourceScheduledPerformanceMs + Math.max(0, analysis.audibleLeadInMs - sliceFromMs)/playbackRate - leadInSkippedMs;
      const expectedCuePerformanceMs = sourceScheduledPerformanceMs + sampleCueOffsetMs - leadInSkippedMs;
      const baseLatency = Number(c.baseLatency), outputLatency = Number(c.outputLatency);
      voice.timingEvent = recordTiming({
        type: 'sfx:scheduled', event, group, playbackRate,
        battleSession: options.battleSession ?? battleSession,
        actionId: options.actionId || null, cue: options.cue || null, sampleCue,
        requestedPerformanceMs, decodedReadyPerformanceMs,
        cuePerformanceMs, audibleLeadInMs: analysis.audibleLeadInMs,
        dominantCueMs: analysis.dominantCueMs, sampleCueOffsetMs, leadInSkippedMs,
        sourceScheduledPerformanceMs, sourceStartContextTime,
        expectedAudiblePerformanceMs, expectedCuePerformanceMs,
        signedCueOffsetMs: cuePerformanceMs === null ? null : expectedCuePerformanceMs - cuePerformanceMs,
        gain: level * masterLevel, accent: accent ? { fromMs: sliceFromMs, ms: sliceMs } : null,
        clockMapping, outputTimestampContextTime, outputTimestampPerformanceMs, estimatedOutputLatencyMs,
        contextBaseLatencyMs: Number.isFinite(baseLatency) ? baseLatency * 1000 : null,
        contextOutputLatencyMs: Number.isFinite(outputLatency) ? outputLatency * 1000 : null,
        timingBasis: 'web-audio-output-scheduled',
        audibleCueBasis: 'decoded-buffer-envelope',
        analysisMethod: analysis.method
      });
      if (options.signal?.aborted) { cancel(); return false; }
      if (accent) {
        const t0 = Math.max(sourceStartContextTime, Number(c.currentTime) || 0);
        const fade = Math.min(0.07, sliceMs / 3000), end = t0 + sliceMs / 1000;
        try {
          gain.gain.setValueAtTime(0, t0);
          gain.gain.linearRampToValueAtTime(level, t0 + Math.min(0.006, sliceMs / 4000));
          gain.gain.setValueAtTime(level, end - fade);
          gain.gain.linearRampToValueAtTime(0, end);
        } catch (_) {}
        source.start(t0, sliceFromMs / 1000, sliceMs / 1000);
      } else if (leadInSkippedMs > 0) source.start(sourceStartContextTime, leadInSkippedMs * playbackRate / 1000);
      else source.start(sourceStartContextTime);
      stamp('sfxPlayed', ++played); stamp('sfxLast', event); stamp('sfxActive', active.size); stamp('sfxLastResult', 'played');
      return true;
    } catch (error) { report(error); return false; }
  }
  window.HonVietSfx = { play, prepare, unlock, setVolume, stopCombat, setCombatEnabled, createBattleChannel, endBattle, dispose, isBattleActive, timingEvents };
  for (const event of ['pointerdown', 'touchend', 'keydown']) {
    document.addEventListener(event, () => { void unlock(); }, { capture: true, passive: true });
  }
  document.addEventListener('click', event => {
    const control = event.target?.closest?.('button,[role="button"],a[href],select');
    if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true' || control.id === 'soundButton' || control.id === 'exitBattleButton') return;
    void unlock().then(ready => { if (ready) void play(control.matches('select') ? 'select' : 'ui', { group: 'ui' }); });
  }, { capture: true });
  window.addEventListener('pagehide', parentBus ? dispose : endBattle);
  stamp('sfxVersion', 'forge-isolation-v3');
})();






