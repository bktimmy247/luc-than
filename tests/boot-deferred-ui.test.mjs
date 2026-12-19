import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const boot = read('src/ui/boot-loader.js');
const art = ['assets/ui/expedition/monglo-full.webp', 'assets/ui/expedition/floor-plaque.webp'];

function bootHarness({ saveData = false, cached, idleSupported = true, failingAsset, controlledPaint = false, lineup = false } = {}) {
  const requested = [], timers = [], idle = [], frames = [], manifests = [];
  const el = { isConnected: true, classList: { add() {} }, querySelector: () => ({ style: {} }),
    remove() { this.isConnected = false; } };
  const ST = { screen: 'hub' };
  const document = { hidden: false, baseURI: 'https://game.example/',
    createElement: tag => tag === 'div' ? el : {}, head: { append() {} }, body: { append() {} } };
  const window = {
    navigator: { connection: { saveData } },
    performance: { getEntriesByName: url => url.endsWith(cached || '{not-cached}') ? [{ responseStatus: 200 }] : [] }
  };
  if (controlledPaint) window.requestAnimationFrame = fn => frames.push(fn);
  if (idleSupported) window.requestIdleCallback = fn => idle.push(fn);
  function clearTimeout(timer) {
    const i = timers.indexOf(timer); if (i !== -1) timers.splice(i, 1);
  }
  const ctx = {
    window, URL, URLSearchParams, ST, document, NET: { user: 'guest-1' },
    P: {
      heroes: lineup ? { test_hero: { owned: true }, first_pick: { owned: true }, locked: { owned: false } } : { test_hero: { owned: true } },
      squad: lineup ? [{ id: 'first_pick' }] : []
    },
    DATA: { heroes: { test_hero: {}, first_pick: {}, locked: {} } },
    setInterval() { return 0; }, clearInterval() {},
    setTimeout(fn, ms) { const timer = { fn, ms }; timers.push(timer); return timer; },
    clearTimeout,
    fetch: async src => { manifests.push(src); return { ok: true, json: async () => ({ clips: {
      idle: { file: 'idle.webp' }, attack: { pages: [{ file: 'attack-0.webp' }, { file: 'attack-1.webp' }] }
    } }) }; },
    Image: class {
      decode() { return Promise.resolve(); }
      set src(src) {
        requested.push([src, this.fetchPriority || 'auto', el.isConnected]);
        if (!src.endsWith(failingAsset || '{no-failure}')) queueMicrotask(() => this.onload?.());
      }
    }
  };
  runInNewContext(boot, ctx);
  window.HV_BOOT.run(); window.HV_BOOT.run();
  function fire(ms) {
    const idx = timers.findIndex(timer => timer.ms === ms);
    assert.notEqual(idx, -1, 'timer ' + ms + ' exists');
    timers.splice(idx, 1)[0].fn();
  }
  return { window, ST, document, requested, timers, idle, frames, manifests, el, fire, ctx };
}
const settle = () => new Promise(resolve => setImmediate(resolve));
test('shipped team fragment embeds the same boot code', () => {
  assert.ok(read('src/ui/folded/team-3d-v1-body.html').includes(boot));
});
test('owned hero idle and Team block boot; side-route art waits until removal and idle', async () => {
  const a = bootHarness();
  await settle();
  assert.deepEqual(a.requested.map(([url]) => url), [
    'assets/ui/loading/boot-bg.webp', 'assets/ui/loading/bar-frame.webp',
    'assets/ui/an-ba-dao/logo-v1.webp', 'assets/ui/team/team-concept-tray.webp',
    'assets/ui/team/slot-frame.webp', 'assets/ui/expedition/back-medal.webp',
    'assets/characters/test-hero/idle.webp'
  ]);
  assert.ok(!a.timers.some(timer => timer.ms === 20000), 'settled images cancel their watchdogs');
  a.fire(350); assert.equal(a.window.HV_BOOT_DONE, true); assert.equal(a.el.isConnected, true);
  assert.equal(a.requested.length, 7);
  a.fire(600); assert.equal(a.el.isConnected, false); assert.equal(a.requested.length, 7);
  a.fire(1200); assert.equal(a.requested.length, 7);
  assert.equal(a.idle.length, 1);
  a.idle[0]();
  assert.deepEqual(a.requested.slice(7), art.map(src => [src, 'low', false]));
});
test('save-data and navigation suppress warm; fallback skips route-loaded art', async () => {
  const saving = bootHarness({ saveData: true });
  const cached = bootHarness({ idleSupported: false, cached: art[0] });
  const navigating = bootHarness();
  const hidden = bootHarness();
  await settle();
  saving.fire(350); saving.fire(600);
  assert.equal(saving.timers.some(timer => timer.ms === 1200), false);
  cached.fire(350); cached.fire(600); cached.fire(1200);
  assert.deepEqual(cached.requested.slice(7), [[art[1], 'low', false]]);
  navigating.fire(350); navigating.fire(600); navigating.fire(1200);
  navigating.ST.screen = 'battle'; navigating.idle[0]();
  assert.equal(navigating.requested.length, 7);
  hidden.fire(350); hidden.fire(600); hidden.fire(1200);
  hidden.document.hidden = true; hidden.idle[0]();
  assert.equal(hidden.requested.length, 7);
});
test('a stalled hero page retains its deadline and does not trap the login screen', async () => {
  const a = bootHarness({ failingAsset:'idle.webp' });
  await settle();
  assert.equal(a.timers.filter(x=>x.ms===20000).length,1);
  assert.equal(a.window.HV_BOOT_DONE, undefined);
  a.fire(20000);
  await settle();
  a.fire(350); a.fire(600);
  assert.equal(a.window.HV_BOOT_DONE, true);
  assert.equal(a.el.isConnected, false);
});

test('loading art gets priority and the 0% shell takes a paint before manifests, even if artwork stalls', async () => {
  const a = bootHarness({ controlledPaint:true, failingAsset:'boot-bg.webp' });
  assert.deepEqual(a.requested.map(([url, priority]) => [url, priority]), [
    ['assets/ui/loading/boot-bg.webp','high'], ['assets/ui/loading/bar-frame.webp','high']
  ]);
  assert.match(a.el.innerHTML, />0%<\/div>/);
  assert.deepEqual(a.manifests, []);
  a.frames.shift()();
  await settle();
  assert.deepEqual(a.manifests, []);
  a.frames.shift()();
  await settle();
  assert.deepEqual(a.manifests, [], 'the art has a small head start');
  a.fire(800);
  await settle();
  assert.equal(a.manifests.length,1,'a stalled backdrop cannot strand the game');
  assert.equal(a.requested.length,7);
});

test('only the saved lineup blocks entry; reserve warms later on an idle visible Hub', async () => {
  const a = bootHarness({ lineup:true, idleSupported:false });
  await settle();
  assert.deepEqual(a.manifests, ['assets/characters/first-pick/runtime-meta.json']);
  assert.deepEqual(a.requested.filter(([url]) => url.includes('/characters/')),
    [['assets/characters/first-pick/idle.webp', 'auto', true]]);
  a.fire(350);
  assert.equal(a.window.HV_BOOT_DONE, true);
  a.fire(600);
  a.ST.screen = 'battle';
  a.fire(1400);
  await settle();
  assert.equal(a.manifests.length, 1);
  a.ST.screen = 'hub';
  a.document.hidden = true;
  a.fire(1400);
  await settle();
  assert.equal(a.manifests.length, 1);
  a.document.hidden = false;
  a.ctx.P = structuredClone(a.ctx.P); // Persist may replace the save object without changing account.
  a.fire(1400);
  await settle();
  assert.deepEqual(a.manifests, [
    'assets/characters/first-pick/runtime-meta.json',
    'assets/characters/first-pick/runtime-meta.json'
  ]);
  assert.deepEqual(a.requested.filter(([url, priority]) => url.includes('/characters/') && priority === 'low'), [
    ['assets/characters/first-pick/attack-0.webp', 'low', false],
    ['assets/characters/first-pick/attack-1.webp', 'low', false]
  ]);
  a.fire(1400);
  await settle();
  assert.deepEqual(a.manifests, [
    'assets/characters/first-pick/runtime-meta.json',
    'assets/characters/first-pick/runtime-meta.json',
    'assets/characters/test-hero/runtime-meta.json'
  ]);
  assert.equal(a.requested.filter(([url,priority,overlay]) => url.includes('/test-hero/') && priority === 'low' && !overlay).length, 2);
  a.fire(1400);
  await settle();
  assert.equal(a.requested.filter(([url]) => url.includes('/test-hero/')).length, 3);
  assert.ok(a.requested.every(([url]) => !url.includes('/locked/')));
});
test('data saver skips reserve candidates without holding the Hub', async () => {
  const a = bootHarness({ lineup:true, saveData:true });
  await settle();
  a.fire(350); a.fire(600);
  assert.equal(a.window.HV_BOOT_DONE, true);
  assert.ok(!a.timers.some(timer => timer.ms === 1400));
  assert.deepEqual(a.manifests, ['assets/characters/first-pick/runtime-meta.json']);
});

test('an account switch abandons the previous save’s reserve queue', async () => {
  const a = bootHarness({ lineup:true, idleSupported:false });
  await settle();
  a.fire(350); a.fire(600);
  a.ctx.NET.user = 'new-login';
  a.fire(1400);
  await settle();
  assert.deepEqual(a.manifests, ['assets/characters/first-pick/runtime-meta.json']);
});
