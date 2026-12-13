import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Owner 2026-11-28: ĐÚNG MỘT khung chi tiết cho toàn roster, Tịch Dao là chuẩn.
// Khác nhau chỉ còn icon kỹ năng và chỉ số; khung nhân vật được ĐO từ atlas, không đặt số cứng.
const S = '#hvHeroDetailRoot\\[data-vc-layout\\]';

function fitRuntime() {
  const timers = [];
  const window = { addEventListener() {} };
  const context = {
    globalThis: null,
    window,
    document: { body: {}, createElement: () => ({ getContext: () => null }) },
    setInterval: fn => { timers.push(fn); return 1; },
    setTimeout: () => 1,
    console,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(read('src/ui/hero-detail-idle-fit.js'), context);
  return { context, timers };
}

test('the idle canvas has one branch for every hero, sized by measurement not constants', () => {
  const css = read('src/ui/hero-detail-vo-cac.css');
  // Một nhánh duy nhất, đúng như Tịch Dao: cao theo var, rộng auto, canh giữa.
  assert.match(css, new RegExp(S + ' \\.hstage > canvas\\{[^}]*top:7\\.6%!important;height:var\\(--vc-idle-h\\)!important;width:auto!important'));
  // Không còn cỡ cứng cho riêng #authoredDetailIdle / #bachDienDetailIdle.
  assert.doesNotMatch(css, new RegExp(S + ' #authoredDetailIdle\\{'));
  assert.doesNotMatch(css, new RegExp(S + ' #bachDienDetailIdle\\{'));
  assert.doesNotMatch(css, /height:48\.2%|height:47\.2%|aspect-ratio:480\/440!important/);
  // Tên bằng chữ cho mọi tướng: không còn title.png bọc trong .hv-hd-top b.
  assert.doesNotMatch(css, /title\.png/);
  assert.match(css, new RegExp(S + ' \\.hv-hd-top b\\{[^}]*font-size:calc\\(34 \\* var\\(--vc-u\\)\\)!important'));
  // Không còn nền showcase riêng của từng tướng trên sân khấu chi tiết.
  assert.doesNotMatch(css, /\.hstage\.hv-depth-bg\{/);
  assert.match(css, new RegExp(S + ' #hdBody>\\.hstage\\{[^}]*background:none!important'));
});

test('measured foot line reproduces the approved Tich Dao frame', () => {
  const { context } = fitRuntime();
  const fit = context.window.__hvIdleFit;
  assert.ok(fit && typeof fit.fitBox === 'function', 'idle-fit runtime must expose its math');
  // Số đo thật của khung Tịch Dao ở 420x900 (stage 420x746.66, chân ở .vc-power-row 414.62,
  // alpha bbox union của idle chiếm 0.56758 cell).
  const box = fit.fitBox({ stageW: 420, stageH: 746.66, powerTop: 414.62, figTop: 0.43242, figBottom: 1 });
  assert.ok(box, 'fitBox must return a box');
  assert.ok(Math.abs(box.heightPct - 57.98) < 0.15, 'height stays Tich Dao 57.98% of the stage, got ' + box.heightPct.toFixed(2));
  assert.ok(Math.abs(box.shiftU - -154) < 1.5, 'foot shift stays Tich Dao -154u, got ' + box.shiftU.toFixed(2));
});

test('a taller cell gets a bigger canvas so the visible figure keeps one height', () => {
  const { context } = fitRuntime();
  const { fitBox } = context.window.__hvIdleFit;
  const narrow = fitBox({ stageW: 420, stageH: 746.66, powerTop: 414.62, figTop: 0.05, figBottom: 0.9 });
  const full = fitBox({ stageW: 420, stageH: 746.66, powerTop: 414.62, figTop: 0.02, figBottom: 0.99 });
  assert.ok(narrow.heightPx > full.heightPx, 'a cell with more transparent margin needs a taller canvas');
  const visible = b => (b.heightPx * 0.85) / 1;
  assert.ok(Math.abs(narrow.heightPx * 0.85 - full.heightPx * 0.97) < 1, 'same visible figure height (' + visible(narrow).toFixed(1) + ')');
});

test('the floor anchor is the median foot band, not the lowest pixel of the loop', () => {
  const { context } = fitRuntime();
  const { combine } = context.window.__hvIdleFit;
  assert.ok(typeof combine === 'function', 'combine must be exposed for the foot-line test');
  // 3 khung: 2 khung chân ở hàng 50, 1 khung có tia VFX rơi xuống hàng 70 (như luc_anh).
  const fig = combine([
    { top: 4, bottom: 50, foot: 50 },
    { top: 4, bottom: 70, foot: 50 },
    { top: 6, bottom: 58, foot: 50 },
  ], 100);
  assert.ok(Math.abs(fig.foot - 0.51) < 1e-9, 'foot = median foot row (0.51), got ' + fig.foot);
  assert.ok(Math.abs(fig.figBottom - 0.71) < 1e-9, 'height keeps the union bottom (0.71), got ' + fig.figBottom);
  assert.ok(Math.abs(fig.figTop - 0.04) < 1e-9, 'height keeps the union top (0.04), got ' + fig.figTop);
});

test('fitBox pins the measured foot on the power row even when VFX reach lower', () => {
  const { context } = fitRuntime();
  const { fitBox } = context.window.__hvIdleFit;
  const stageH = 746.66, powerTop = 414.62, u = 420 / 864;
  const withVfx = fitBox({ stageW: 420, stageH, powerTop, figTop: 0.1, figBottom: 0.9688, foot: 0.8854 });
  const noVfx = fitBox({ stageW: 420, stageH, powerTop, figTop: 0.1, figBottom: 0.8854, foot: 0.8854 });
  assert.ok(withVfx && noVfx);
  assert.ok(withVfx.heightPx < noVfx.heightPx, 'a lower VFX bottom shrinks the canvas, the foot still lands');
  const topPx = (7.6 / 100) * stageH + withVfx.shiftU * u;
  assert.ok(Math.abs(topPx + 0.8854 * withVfx.heightPx - powerTop) < 0.5, 'foot lands on the power row');
});

test('the shell installs the idle-fit runtime next to the tabs runtime', () => {
  const lane = read('scripts/hero-detail-tabs.mjs');
  assert.match(lane, /src\/ui\/hero-detail-idle-fit\.js/);
  assert.ok(existsSync(new URL('../src/ui/hero-detail-idle-fit.js', import.meta.url)));
  // Bảng profile không còn số đo khung nào.
  const ui = read('src/ui/hero-detail-tabs.js');
  assert.doesNotMatch(ui, /idleH:|idleShiftU:|idleShiftXU:/);
});

// S6-DC-P1 (strategy A): the detail-idle optional-target rewrite is pre-applied to source
// index.html (scripts/build/detail-idle-target.mjs deleted). This is the fail-closed contract
// that replaced the silent `continue` of the old build step: every detail idle renderer must
// ship the (target) signature + `const own=!target` so the SSR/summon screen can reuse them.
test('all four detail idle renderers ship the optional-target contract in source', () => {
  const html = read('index.html');
  const once = (needle) => assert.equal(html.split(needle).length - 1, 1, needle + ' must appear exactly once');
  once('function startLucAnhDetailIdle(target){const own=!target;');
  once('function startLinhDongDetailIdle(target){const own=!target;');
  once('function startBeAnDetailIdle(target){const own=!target;');
  once('function startOwnerRefreshDetailIdle(id,target){const own=!target;');
  assert.ok(!existsSync(new URL('../scripts/build/detail-idle-target.mjs', import.meta.url)), 'anchor-editing module must be deleted');
});

