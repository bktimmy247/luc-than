import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/ui/boot-loader.js', import.meta.url), 'utf8');

function boot(search = '') {
  let time = 0, order = 0;
  const tasks = [];
  const visible = {};
  const events = [];
  const add = (fn, delay = 0) => {
    const handle = { at: time + delay, order: order++, fn };
    tasks.push(handle);
    return handle;
  };
  const clear = h => { if (h) h.fn = null; };
  const connection = {};
  const heroBase = 'assets/characters/';
  const ctx = {
    URL, URLSearchParams, setTimeout: add, clearTimeout: clear,
    setInterval() {}, clearInterval() {},
    P: { squad: [{ id: 'be_an' }], heroes: { be_an: { owned: true }, reserve: { owned: true }, locked: { owned: false } } },
    DATA: { heroes: { be_an: {}, reserve: {}, locked: {} } },
    ST: { screen: 'hub' },
    window: {
      navigator: { connection, userAgent: 'iPhone' }, location: { search },
      HV_BOOT_ATLAS_INDEX: {
        bySlug: { 'be-an': ['idle.webp', 'basic.webp', 'ult.webp'], reserve: ['idle.webp'], locked: ['idle.webp'] },
        idleBySlug: { 'be-an': ['idle.webp'], reserve: ['idle.webp'], locked: ['idle.webp'] },
        ready: { [heroBase + 'be-an/ult.webp']: { mobile: heroBase + 'be-an/mobile/ult.webp' } }
      },
      requestIdleCallback: fn => add(fn)
    },
    document: {
      hidden: false, baseURI: 'https://game.test/', body: { append() {} }, head: { append() {} },
      querySelector: selector => selector.includes('Battle') && ctx.inBattle,
      createElement: () => ({
        classList: { add() {} }, querySelector: key => visible[key] ??= { style: {} },
        remove() { events.push({ src: 'hub' }); }
      })
    },
    Image: class {
      set src(src) {
        events.push({ src, priority: this.fetchPriority });
        add(() => this.onload?.());
      }
    }
  };
  vm.runInNewContext(source, ctx);
  ctx.window.HV_BOOT.run();
  return {
    ctx, connection, events, heroBase,
    async until(predicate) {
      for (let step = 0; step < 120; step++) {
        for (let i = 0; i < 24; i++) await Promise.resolve();
        if (predicate()) return;
        tasks.sort((a, b) => a.at - b.at || a.order - b.order);
        const next = tasks.shift();
        if (!next) break;
        if (!next.fn) continue;
        time = next.at;
        next.fn();
      }
      assert.ok(predicate(), JSON.stringify(events));
    }
  };
}

test('Sảnh chỉ chờ idle của Bé An; bộ đánh tải nền trước tướng dự bị và dừng khi vào trận', async () => {
  const { ctx, events, heroBase, until } = boot();
  const heroEvents = () => events.filter(e => e.src.startsWith(heroBase));
  await until(() => events.some(e => e.src === 'hub'));
  assert.deepEqual(heroEvents(), [{ src: heroBase + 'be-an/idle.webp', priority: undefined }]);
  ctx.inBattle = true;
  await until(() => events.some(e => e.src.endsWith('floor-plaque.webp')));
  assert.equal(heroEvents().length, 1);
  ctx.inBattle = false;
  await until(() => heroEvents().length === 4);
  assert.deepEqual(heroEvents().slice(1), [
    { src: heroBase + 'be-an/basic.webp', priority: 'low' },
    { src: heroBase + 'be-an/mobile/ult.webp', priority: 'low' },
    { src: heroBase + 'reserve/idle.webp', priority: 'low' }
  ]);
});

test('Tiết kiệm dữ liệu bỏ tải nền nhưng vẫn vào Sảnh bằng idle', async () => {
  const { connection, events, heroBase, until } = boot();
  connection.saveData = true;
  await until(() => events.some(e => e.src === 'hub'));
  assert.deepEqual(events.filter(e => e.src.startsWith(heroBase)).map(e => e.src),
    [heroBase + 'be-an/idle.webp']);
});

test('Chế độ chẩn đoán vẫn tải toàn bộ atlas gốc trước khi vào Sảnh', async () => {
  const { events, heroBase, until } = boot('?bootAll=1');
  await until(() => events.some(e => e.src === 'hub'));
  assert.deepEqual(events.filter(e => e.src.startsWith(heroBase)).map(e => e.src), [
    heroBase + 'be-an/idle.webp', heroBase + 'be-an/basic.webp',
    heroBase + 'be-an/ult.webp', heroBase + 'reserve/idle.webp'
  ]);
});
