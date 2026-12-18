import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const idle = read('src/ui/team-idle.js');
const runtime = read('src/ui/team-3d-runtime.js');
const folded = read('src/ui/folded/team-3d-v1-body.html');

test('team screen notifies the same idle runtime in the shipped fragment', () => {
  assert.ok(folded.includes(runtime));
  assert.ok(folded.includes(idle));
  assert.match(runtime, /team-3d-active', open\);\s+window\.HV_TEAM_IDLE\?\.setOpen\(open\)/);
});

test('team idle polling starts only while open, refreshes on re-render, and stops on close', () => {
  const timers = new Map();
  let id = 0, layouts = 0;
  const field = { getBoundingClientRect: () => { layouts++; return { width: 0 }; } };
  const root = { hidden: true, querySelector: () => field };
  const window = { HV_BOOT: {} };
  runInNewContext(idle, {
    window,
    document: { getElementById: () => root },
    P: { heroes: {} }, DATA: { heroes: {} },
    setTimeout() {},
    setInterval(fn, ms) { timers.set(++id, { fn, ms }); return id; },
    clearInterval(timer) { timers.delete(timer); }
  });
  const values = () => [...timers.values()];
  assert.deepEqual(values().map(x => x.ms), [300]);
  values()[0].fn();
  assert.deepEqual(values().map(x => x.ms), [300], 'do not warm the formation while the boot shell is loading');
  window.HV_BOOT_DONE = true;
  values()[0].fn(); // Warmup runs once after boot, then retires its timer.
  assert.deepEqual(values(), []);
  const api = window.HV_TEAM_IDLE;
  assert.equal(layouts, 0);
  root.hidden = false;
  api.setOpen(true);
  api.setOpen(true);
  assert.equal(layouts, 2);
  assert.deepEqual(values().map(x => x.ms), [120]);
  values()[0].fn();
  assert.equal(layouts, 3);
  root.hidden = true;
  api.setOpen(false);
  api.setOpen(false);
  assert.deepEqual(values(), []);
  assert.equal(layouts, 3);
  root.hidden = false;
  api.setOpen(true);
  assert.equal(layouts, 4);
  assert.equal(values().length, 1);
});

test('idle atlas paints once per authored frame, retaining fallback until ready and recovering a canvas reset', () => {
  const frames = new Map(), listeners = new Map(), images = [], draws = [];
  let now = 0, seq = 0, lost = false;
  let clears = 0;
  const canvas = {
    getContext: () => ({
      isContextLost: () => lost,
      clearRect() { clears++; },
      drawImage(im, x, y) { draws.push([im.src, x, y]); },
    }),
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); },
  };
  const window = {};
  runInNewContext(idle.replace('  window.HV_TEAM_IDLE =', '  window.atlasPlayer = atlasPlayer;\n  window.HV_TEAM_IDLE ='), {
    window,
    Image: class { constructor() { images.push(this); } },
    performance: { now: () => now },
    requestAnimationFrame(fn) { frames.set(++seq, fn); return seq; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setInterval() {},
  });
  const player = window.atlasPlayer(canvas, {
    slug: 'test',
    c: { cellW: 20, cellH: 30, frames: 3, cols: 2, frameDurationsMs: [90, 110, 150],
      pages: [{ file: '0.webp', frames: 2 }, { file: '1.webp', frames: 1 }] }
  });
  function tick(ms) {
    now = ms;
    assert.equal(frames.size, 1);
    const [id, fn] = frames.entries().next().value;
    frames.delete(id);
    fn();
  }
  tick(0); tick(15);
  assert.equal(player.hasPaint(), false);
  Object.assign(images[0], { complete: true, naturalWidth: 40 });
  tick(30); tick(60); tick(89);
  assert.equal(player.hasPaint(), true);
  tick(90); tick(140);
  tick(200); tick(230); // Page 1 is still loading; keep the last visible frame.
  assert.equal(draws.length, 2);
  Object.assign(images[1], { complete: true, naturalWidth: 20 });
  tick(250); tick(300); tick(350); tick(365);
  assert.deepEqual(draws, [
    ['assets/characters/test/0.webp', 0, 0],
    ['assets/characters/test/0.webp', 20, 0],
    ['assets/characters/test/1.webp', 0, 0],
    ['assets/characters/test/0.webp', 0, 0],
  ]);
  lost = true;
  tick(374);
  lost = false;
  listeners.get('contextrestored')();
  assert.equal(player.hasPaint(), false);
  tick(380);
  assert.equal(player.hasPaint(), true);
  assert.equal(draws.length, 5);
  assert.equal(clears, draws.length);
  player.stop();
  assert.equal(frames.size, 0);
  assert.equal(listeners.size, 0);
});
