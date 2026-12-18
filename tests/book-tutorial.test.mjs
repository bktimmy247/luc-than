// Thien Thu (sach huong dan dau game, ban thu 2026-12-17).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { installBookTutorial, BOOK_TUTORIAL_JS } from '../scripts/build/book-tutorial.mjs';

const DIR = 'src/ui/book-tutorial';
const src = f => readFileSync(join(DIR, f), 'utf8');

// Canvas 2D gia: nhan moi lenh ve, tra ve gradient/anh gia; du de chay renderer ngoai trinh duyet.
function fakeCanvas(w, h) {
  const calls = { drawImage: 0, fill: 0, fillText: 0 };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ canvas: null, globalAlpha: 1, font: '10px x' }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return s => ({ width: String(s).length * (parseFloat(String(t.font).match(/([\d.]+)px/)?.[1]) || 10) * 0.5 });
      if (k === 'getImageData') return (x, y, ww, hh) => ({ data: new Uint8ClampedArray(Math.max(1, ww * hh * 4)) });
      if (k === '__calls') return calls;
      return (...a) => { if (k in calls) calls[k]++; return undefined; };
    },
    set(t, k, v) { t[k] = v; return true; }
  });
  const c = { width: w, height: h, getContext: () => ctx };
  ctx.canvas = c;
  return c;
}

function loadRenderer() {
  const g = { __HV_BOOK_CANVAS: fakeCanvas, Math, Map, Set, Number, String, Array, Object, JSON, Uint8ClampedArray };
  g.globalThis = g;
  vm.createContext(g);
  for (const f of ['steps.js', 'renderer.js']) vm.runInContext(src(f), g, { filename: f });
  return g;
}

test('build installs the book tutorial last into index.html', () => {
  const build = readFileSync('scripts/build-static.mjs', 'utf8');
  const at = build.indexOf("installBookTutorial(root);");
  assert.ok(at > 0, 'installer called');
  assert.ok(at > build.indexOf("fragment: 'giang-ho-theme-v1-head.html'"), 'after the Giang Ho Do theme');
  assert.deepEqual(BOOK_TUTORIAL_JS, ['steps.js', 'renderer.js', 'runtime.js']);
});

test('installer injects css in head and js before </body>, once', () => {
  const root = mkdtempSync(join(tmpdir(), 'hv-booktut-'));
  mkdirSync(join(root, 'dist'), { recursive: true });
  cpSync(DIR, join(root, DIR), { recursive: true });
  writeFileSync(join(root, 'dist/index.html'), '<html><head><title>x</title></head><body><main></main></body></html>');
  installBookTutorial(root);
  const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
  assert.ok(html.indexOf('id="hv-booktut-css"') < html.indexOf('</head>'));
  assert.ok(html.indexOf('id="hv-booktut-js"') > html.indexOf('<main>'));
  assert.ok(html.indexOf('HonVietBookSteps') < html.indexOf('HonVietBookRenderer =') && html.indexOf('HonVietBookRenderer =') < html.indexOf('HonVietBookTutorial ='));
  assert.throws(() => installBookTutorial(root), /already installed/);
});

test('pages each teach one action with a real target; two starter pages lead to the free ×10', () => {
  const g = loadRenderer();
  const { STEPS, IMAGES } = g.HonVietBookSteps;
  // Owner 2026-12-18: khởi đầu kiểu gacha với bé An. Bé An một mình chưa thắng nổi ải 1-1,
  // nên hai trang Lời Tựa dẫn tới lượt ×10 tân thủ trước trận đầu; save cũ bỏ qua hai trang này.
  assert.deepEqual(JSON.parse(JSON.stringify(STEPS.map(s => s.key))), ['summon', 'pull', 'city', 'map', 'challenge', 'speed', 'final']);
  for (const s of STEPS) {
    assert.ok(s.left.title && s.left.kicker && s.right.lines.length, s.key);
    assert.ok(s.cta, s.key);
    if (s.final) { assert.equal(s.right.task, null); assert.ok(s.stamp); continue; }
    if (s.go) { assert.equal(s.go, 'summon'); assert.ok(s.starterPull); }
    assert.ok(s.right.task && s.target && s.hint, s.key);
    if (s.left.plate) assert.ok(IMAGES[s.left.plate.img], s.key + ' plate');
  }
  assert.equal(STEPS[0].target, '#hubScreen [data-art-go="summon"]');
  assert.ok(STEPS[0].starterPull);
  assert.equal(STEPS[1].target, '#hvSummonRoot .hva-x10');
  assert.ok(STEPS[1].starterPull);
  assert.equal(STEPS[2].target, '#hubScreen [data-art-go="campaign"]');
  assert.equal(STEPS[2].left.pageNo, 1, 'old saves still open on Trang Một');
  assert.equal(STEPS[3].target, '#hvCampMap [data-cm-go]');
  assert.equal(STEPS[4].target, '#hvCampaignScene [data-hv-afk-challenge]');
  assert.equal(STEPS[5].target, '#embeddedSpeedBadge');
  assert.ok(STEPS[5].inBattle);
  for (const p of Object.values(IMAGES)) assert.ok(existsSync(p), p);
});

test('battle speed badge and campaign targets exist in the game sources', () => {
  assert.match(readFileSync('battle.html', 'utf8'), /id="embeddedSpeedBadge"|embeddedSpeedBadge/);
  const camp = readFileSync('src/ui/campaign-map-runtime.js', 'utf8');
  assert.match(camp, /data-cm-go/);
});

test('director plays open, turn, stamp and close with impacts in order', () => {
  const g = loadRenderer();
  const { STEPS } = g.HonVietBookSteps;
  const R = g.HonVietBookRenderer.create({ images: {} });
  const D = g.HonVietBookRenderer.createDirector(R, {});
  const ctx = fakeCanvas(390, 844).getContext('2d');
  D.resize(390, 844);
  const events = [];
  D.on('impact', k => events.push(k));
  D.on('closed', () => events.push('closed'));
  let t = 0, maxCover = 0, minY = 0, sawLeaf = false;
  const run = (until) => { for (; t <= until; t += 16) { const st = D.step(t); R.draw(ctx, 390, 844, st); maxCover = Math.max(maxCover, st.cover || 0); minY = Math.min(minY, st.y || 0); if ((st.leaves || []).length) sawLeaf = true; } };
  D.open(0, STEPS[0].left, STEPS[0].right, []); run(1600);
  assert.ok(minY < 0, 'book rises before it drops (anticipation)');
  assert.ok(Math.abs(maxCover - Math.PI) < 1e-6, 'cover opens fully and never past the table');
  assert.ok(sawLeaf, 'a page follows the cover');
  D.turn(t, STEPS[1].left, STEPS[1].right); run(t + 1300);
  D.stamp(t); run(t + 1200);
  D.close(t, { x: 300, y: 700, w: 80, h: 40 }); run(t + 800);
  assert.deepEqual(events, ['open', 'cover', 'turn', 'stamp', 'close', 'closed']);
  assert.ok(ctx.__calls.drawImage > 500, 'pages and cover are drawn');
});

test('pages are drawn at the screen pixel density so text and art stay sharp', () => {
  const sizes = [];
  const g = { __HV_BOOK_CANVAS: (w, h) => { sizes.push([w, h]); return fakeCanvas(w, h); }, Math, Map, Set, Number, String, Array, Object, JSON, Uint8ClampedArray };
  g.globalThis = g; vm.createContext(g);
  for (const f of ['steps.js', 'renderer.js']) vm.runInContext(src(f), g, { filename: f });
  const { STEPS } = g.HonVietBookSteps;
  const R = g.HonVietBookRenderer.create({ images: {} });
  const D = g.HonVietBookRenderer.createDirector(R, {});
  const ctx = fakeCanvas(390 * 3, 844 * 3).getContext('2d');
  const maxW = () => Math.max(...sizes.map(s => s[0]));
  D.resize(390, 844, 3);
  const L = R.layout(390, 844, 3);
  D.open(0, STEPS[0].left, STEPS[0].right, []);
  for (let t = 0; t <= 1600; t += 16) R.draw(ctx, 390, 844, D.step(t));
  assert.ok(maxW() >= Math.floor(L.pageW * 3), 'iPhone (3x): page canvases have 3 pixels per CSS pixel');
  sizes.length = 0; D.resize(390, 844, 1);
  for (let t = 1600; t <= 1700; t += 16) R.draw(ctx, 390, 844, D.step(t));
  assert.ok(maxW() < L.pageW * 1.5, 'a 1x screen does not pay for 3x canvases');
  const rt = src('runtime.js');
  assert.match(rt, /Math\.min\(3, Math\.max\(1, window\.devicePixelRatio/);
  assert.match(rt, /director\.resize\(W, H, dpr\)/);
});

test('reduced motion keeps the same story but shorter', () => {
  const g = loadRenderer();
  const R = g.HonVietBookRenderer.create({ images: {} });
  const D = g.HonVietBookRenderer.createDirector(R, { reducedMotion: true });
  D.resize(1280, 800);
  const { STEPS } = g.HonVietBookSteps;
  D.open(0, STEPS[0].left, STEPS[0].right, []);
  let st; for (let t = 0; t <= 700; t += 16) st = D.step(t);
  assert.equal(st.cover, Math.PI);
  assert.ok(!st.particles.length && !st.dust.length);
});

test('runtime stays out of automated QA browsers and veterans, and can be replayed', () => {
  const rt = src('runtime.js');
  assert.match(rt, /navigator\.webdriver === true/);
  assert.match(rt, /tutorial'\) === '1'/);
  assert.match(rt, /clearedChapters/);
  assert.match(rt, /uiSeen\.bookTutorial/);
  assert.match(rt, /replay\(\)/);
  assert.match(rt, /Bỏ qua hướng dẫn/);
  // khong sua logic tran: chi doc getState, khong goi start/setSpeed
  assert.doesNotMatch(rt, /__HON_VIET__\.(start|setSpeed|cycleSpeed)\(/);
});

test('book overlay only blocks taps while the book is open', () => {
  const css = src('book-tutorial.css');
  assert.match(css, /#hvBookTut\{[^}]*pointer-events:none/);
  assert.match(css, /#hvBookTut\.is-blocking\{pointer-events:auto/);
  for (const m of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(existsSync(m[1]), m[1]);
});

test('every page has a narrated line in the male voice the owner chose', () => {
  const g = loadRenderer();
  const { STEPS, VOICES, VOICE_DEFAULT } = g.HonVietBookSteps;
  assert.equal(VOICE_DEFAULT, 'nam');
  assert.deepEqual(Object.keys(VOICES), ['nam'], 'the female trial voice is not shipped');
  // Mọi trang đều có giọng, cả 2 trang Chiêu Mộ tân thủ; trang Thành Chính có thêm bản sau lượt gọi.
  const keys = STEPS.map(s => s.key).concat('cityAfterPull');
  assert.equal(STEPS[0].key, 'summon', 'the greeting page comes first');
  for (const k of keys) {
    const url = VOICES.nam[k];
    assert.match(url, /^assets\/audio\/thien-thu\/nam\/\d-[a-z-]+\.mp3$/, k);
    assert.ok(existsSync(url), url);
    const size = readFileSync(url).length;
    assert.ok(size > 20000 && size < 400000, url + ' ' + size);
  }
  assert.notEqual(VOICES.nam.city, VOICES.nam.cityAfterPull);
  assert.ok(!existsSync('assets/audio/thien-thu/nu'));
});

test('narration follows the book: starts after the clasp, fades on every exit, obeys volume, never blocks', () => {
  const rt = src('runtime.js');
  const fn = name => { const at = rt.indexOf('function ' + name + '('); assert.ok(at > 0, name); return rt.slice(at, rt.indexOf('\n  }\n', at)); };
  assert.match(fn('openStep'), /playVoice\(i, reduced \? \d+ : (\d+)\)/);
  assert.ok(Number(fn('openStep').match(/playVoice\(i, reduced \? \d+ : (\d+)\)/)[1]) > 330, 'voice after the clasp');
  for (const f of ['onCta', 'onSkip', 'finish', 'onClosed']) assert.match(fn(f), /stopVoice\(\d+\)/, f);
  assert.match(fn('playVoice'), /level <= 0\) return/);
  assert.match(fn('playVoice'), /phase !== 'book' \|\| prog\.step !== i/, 'stale page never speaks');
  assert.match(fn('stopVoice'), /linearRampToValueAtTime\(0\.0001/);
  assert.match(fn('voiceLevel'), /v\.voice != null \? v\.voice : v && v\.sfx != null \? v\.sfx : 1/);
  assert.match(fn('loadVoice'), /\.catch\(\(\) => \{ voiceBufs\.delete\(url\); return null; \}\)/);
  assert.match(fn('playVoice'), /'pointerdown', 'touchend', 'keydown'/, 'iOS: first tap starts the line');
});

test('narration plays the open page, fades on exit, waits for a tap when audio is locked', async () => {
  const rt = src('runtime.js');
  const block = rt.slice(rt.indexOf('  // ---------- giọng đọc'), rt.indexOf('  // ---------- DOM ----------'));
  const g = loadRenderer();
  const log = [];
  let now = 0;
  const timers = [];
  const listeners = new Map();
  class Param { constructor() { this.value = 1; } setValueAtTime(v) { this.value = v; } linearRampToValueAtTime(v, t) { log.push(['ramp', v, t]); this.value = v; } cancelScheduledValues() {} }
  const ctx = {
    state: 'running', currentTime: 10, destination: {},
    createBufferSource() { const s = { connect() {}, start(t) { log.push(['start', s.buffer.url]); }, stop(t) { log.push(['stop', t]); } }; return s; },
    createGain() { return { gain: new Param(), connect() {} }; },
    decodeAudioData: async b => ({ duration: 8, url: b.url }),
    resume() { this.state = 'running'; return Promise.resolve(); }
  };
  const env = {
    BS: g.HonVietBookSteps, STEPS: g.HonVietBookSteps.STEPS, q: new URLSearchParams(''),
    bar: { contains: t => t === 'cta' },
    saveObj: () => env.P, P: { profile: { vol: { sfx: 0.8 } } }, afterPull: false,
    hasStarterPull: () => !!(env.P.flags && env.P.flags.starterTenPull === 'ready'),
    state: { phase: 'book', prog: { step: 2 } },
    window: { HonVietAudio: { context: () => ctx } },
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => now },
    setTimeout: (f, ms) => { timers.push(f); return timers.length; },
    fetch: async url => ({ ok: true, arrayBuffer: async () => ({ url }) }),
    addEventListener: (e, f) => listeners.set(e, f), removeEventListener: e => listeners.delete(e),
    Number, Math, Map, Promise, String, Object, Error
  };
  vm.createContext(env);
  vm.runInContext(`Object.defineProperty(this, 'phase', { get: () => state.phase }); Object.defineProperty(this, 'prog', { get: () => state.prog });
    (function(){ ${block}; this.api = { playVoice, stopVoice, voiceLevel, voiceUrl }; }).call(this);`, env);
  const flush = async () => { for (let i = 0; i < 5; i++) { await new Promise(r => setImmediate(r)); while (timers.length) timers.shift()(); } };
  const api = env.api;
  assert.equal(api.voiceLevel(), 0.8, 'follows the sound effects slider');
  // save cũ không có lượt gọi miễn phí: Thành Chính (step 2) vẫn đọc câu có lời chào
  assert.equal(api.voiceUrl(2), 'assets/audio/thien-thu/nam/1-city.mp3');
  // người chơi mới: lời chào ở trang đầu, Thành Chính đọc bản không có lời chào
  env.P.flags = { starterTenPull: 'ready' };
  assert.equal(api.voiceUrl(0), 'assets/audio/thien-thu/nam/0-summon.mp3');
  assert.equal(api.voiceUrl(1), 'assets/audio/thien-thu/nam/0-pull.mp3');
  assert.equal(api.voiceUrl(2), 'assets/audio/thien-thu/nam/1-city-sau-chieu-mo.mp3', 'preloaded from the pull page');
  env.P.flags = { starterTenPull: 'used' };
  assert.equal(api.voiceUrl(2), 'assets/audio/thien-thu/nam/1-city-sau-chieu-mo.mp3', 'after a reload');
  delete env.P.flags; env.afterPull = true;
  assert.equal(api.voiceUrl(2), 'assets/audio/thien-thu/nam/1-city-sau-chieu-mo.mp3', 'right after the pull');
  env.afterPull = false;
  api.playVoice(2, 650); await flush();
  assert.deepEqual(log.find(x => x[0] === 'start'), ['start', 'assets/audio/thien-thu/nam/1-city.mp3']);
  assert.deepEqual(log.find(x => x[0] === 'ramp'), ['ramp', 0.8, 10.06]);
  log.length = 0; api.stopVoice(200);
  assert.deepEqual(log.find(x => x[0] === 'ramp'), ['ramp', 0.0001, 10.2]);
  assert.ok(log.find(x => x[0] === 'stop'));

  // trang đã gập trước khi tải xong thì không đọc
  log.length = 0; api.playVoice(3, 0); env.state.phase = 'closing'; await flush();
  assert.ok(!log.find(x => x[0] === 'start'));

  // âm lượng 0: im lặng
  env.state.phase = 'book'; env.P.profile.vol.sfx = 0; api.playVoice(2, 0); await flush();
  assert.ok(!log.find(x => x[0] === 'start'));

  // iOS chưa mở tiếng: chờ lần chạm đầu (bỏ qua chạm vào nút dưới sách)
  env.P.profile.vol.sfx = 1; ctx.state = 'suspended'; env.state.prog = { step: 3 };
  api.playVoice(3, 0); await flush();
  assert.ok(listeners.has('pointerdown'));
  listeners.get('pointerdown')({ target: 'cta' }); await flush();
  assert.ok(!log.find(x => x[0] === 'start'), 'tap on the button does not start the line');
  listeners.get('pointerdown')({ target: 'page' }); await flush();
  assert.deepEqual(log.find(x => x[0] === 'start'), ['start', 'assets/audio/thien-thu/nam/2-map.mp3']);
  assert.ok(!listeners.has('pointerdown'), 'listener removed');
});

test('saved tutorial progress follows the page key, old index-only saves map to the old 5-page order', () => {
  const rt = readFileSync('src/ui/book-tutorial/runtime.js', 'utf8');
  const start = rt.indexOf('  const LEGACY_KEYS');
  const block = rt.slice(start, rt.indexOf('  function readProgress', start));
  const g = loadRenderer();
  const env = { STEPS: g.HonVietBookSteps.STEPS };
  vm.createContext(env);
  vm.runInContext(block + ';this.stepOf=stepOf;', env);
  const idx = k => env.STEPS.findIndex(s => s.key === k);
  assert.equal(env.stepOf(null), 0);
  assert.equal(env.stepOf({ step: 1 }), idx('map'), 'main saved step 1 = map');
  assert.equal(env.stepOf({ step: 4, done: true }), idx('final'));
  assert.equal(env.stepOf({ step: 0, key: 'pull' }), idx('pull'), 'key wins over the number');
  assert.match(rt, /p\.uiSeen\.bookTutorial = \{ step: v\.step, key: STEPS\[v\.step\] && STEPS\[v\.step\]\.key/);
});
