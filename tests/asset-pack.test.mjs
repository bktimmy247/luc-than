import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readInlineJson } from '../scripts/build/asset-pack.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(root + path, 'utf8');
const pack = JSON.parse(read('dist/asset-pack.json')), host = read('dist/index.html');
const plain = value => JSON.parse(JSON.stringify(value));
const ORIGIN = 'https://game.test';

test('gói: mọi tệp có thật trong dist, đúng dung lượng và mã băm', () => {
  const seen = new Set();
  for (const [path, size, hash] of pack.files) {
    assert.ok(!seen.has(path), 'trùng ' + path); seen.add(path);
    assert.ok(existsSync(root + 'dist/assets/' + path), path);
    const data = readFileSync(root + 'dist/assets/' + path);
    assert.equal(data.length, size, path);
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 8), hash, path);
  }
  const used = new Set([pack.ui, pack.battle, pack.later, pack.scenes, ...Object.values(pack.heroes).flatMap(h => [h.d, h.b, h.s, h.u, h.f || []])].flat(2));
  assert.equal(used.size, pack.files.length, 'không có tệp thừa');
});

test('gói: mọi tướng authored có hình chi tiết, thân đứng chờ, đòn thường và tuyệt kỹ', () => {
  const heroes = readInlineJson(read('dist/battle.html'), 'AUTHORED_HEROES');
  assert.ok(Object.keys(heroes).length >= 90);
  for (const hero of Object.values(heroes)) {
    const row = pack.heroes[hero.id];
    assert.ok(row, hero.id);
    const files = new Set([...row.b, ...row.s, ...row.u].flat().map(i => 'assets/' + pack.files[i][0]));
    for (const key of ['idle', 'run', 'basic', 'hit', 'fall-die', 'ultimate']) for (const page of hero.clips[key]?.pages || []) assert.ok(files.has(page.src), hero.id + ' ' + page.src);
    assert.ok(row.d.length >= 1, hero.id);
  }
  for (const id of ['linh_dong', 'luc_anh', 'thay_mo', 'ky_van']) assert.ok(pack.heroes[id].f?.length > 5, 'hình treo máy riêng của ' + id);
});

test('ảnh chờ: đủ cho mọi idle chi tiết và đúng cỡ một ô', async () => {
  const detail = readInlineJson(host, 'AUTHORED_DETAIL_IDLE');
  const posters = JSON.parse(host.match(/window\.HV_DETAIL_POSTER=(\{[^\n]*\});\n/)[1]);
  assert.deepEqual(Object.keys(posters).sort(), Object.keys(detail).sort());
  for (const id of Object.keys(detail).slice(0, 6)) {
    const info = await sharp(root + 'dist/' + posters[id]).metadata();
    assert.deepEqual([info.width, info.height], [detail[id].cellW, detail[id].cellH], id);
  }
  const ui = new Set(pack.ui.map(i => 'assets/' + pack.files[i][0]));
  for (const src of Object.values(posters)) assert.ok(ui.has(src), src);
});

function fakeWorker({ hit = null, broken = false, stuck = false } = {}) {
  const handlers = {}, calls = [];
  const self = { addEventListener: (name, fn) => { handlers[name] = fn; }, location: { origin: ORIGIN }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(read('src/sw.js'), { self, URL, Date, clearTimeout, setTimeout: (fn, ms) => setTimeout(fn, ms / 50), caches: { open: () => stuck ? new Promise(() => { calls.push('chờ'); }) : Promise.resolve().then(() => { if (broken) throw new Error('đầy'); return { match: async key => { calls.push(key); return hit; } }; }) }, fetch: async () => 'mạng' });
  return { calls, ask(path, { method = 'GET', headers = {} } = {}) {
    let answer = null;
    handlers.fetch({ request: { method, url: path.startsWith('http') ? path : ORIGIN + path, headers: { has: name => name in headers } }, respondWith: value => { answer = value; } });
    return answer;
  } };
}
test('service worker: chỉ trả hình đã cất, HTML/API/nhạc theo đoạn/trình tải đi thẳng ra mạng', async () => {
  const worker = fakeWorker({ hit: 'kho' });
  assert.equal(await worker.ask('/assets/a.webp'), 'kho');
  assert.deepEqual(worker.calls, ['/assets/a.webp']);
  for (const [path, options] of [['/'], ['/battle.html?embedded=1'], ['/api/health'], ['/asset-pack.json'], ['/assets/qa/x.js'], ['/assets/a.json'], ['/assets/a.webp?v=2'], ['https://khac.test/assets/a.webp'],
    ['/assets/a.mp3', { headers: { range: 1 } }], ['/assets/a.webp', { headers: { 'x-hv-pack': 1 } }], ['/assets/a.webp', { method: 'HEAD' }]]) assert.equal(worker.ask(path, options), null, path);
  assert.equal(await worker.ask('/battle.html?embedded=1&session=x&pack=1'), 'kho');
  assert.equal(worker.calls.at(-1), '/battle.html');
  assert.equal(await fakeWorker().ask('/assets/a.webp'), 'mạng', 'chưa có trong kho');
  assert.equal(await fakeWorker({ broken: true }).ask('/assets/a.webp'), 'mạng', 'kho hỏng vẫn chơi được');
  const jammed = fakeWorker({ stuck: true });
  assert.equal(await jammed.ask('/assets/a.webp'), 'mạng', 'kho kẹt thì hết hạn chờ là ra mạng');
  assert.equal(await jammed.ask('/assets/b.webp'), 'mạng');
  assert.equal(jammed.calls.length, 1, 'kẹt một lần thì các hình sau không phải chờ nữa');
});

const body = text => new TextEncoder().encode(text);
const hashed = text => createHash('sha256').update(text).digest('hex').slice(0, 8);
function manifest(content) {
  const files = Object.entries(content).map(([path, text]) => [path, body(text).length, hashed(text)]);
  const at = path => files.findIndex(file => file[0] === path);
  return { ui: [at('ui.webp')], battle: [at('san.webp'), at('../battle.html')], later: [at('nhac.mp3')], scenes: [], page: at('../battle.html'), files, heroes: {
    an: { d: [at('an-d.webp')], b: [at('an-b.webp')], s: [at('an-s.webp')], u: [at('an-u.webp')] },
    dich: { d: [], b: [[at('dich-to.webp'), at('dich-nho.webp')]], s: [], u: [at('dich-u.webp')] } } };
}
const CONTENT = { '../battle.html': '<trận>', 'nhac.mp3': 'nhạc', 'ui.webp': 'ui', 'san.webp': 'sân', 'an-d.webp': 'd', 'an-b.webp': 'bb', 'an-s.webp': 'sss', 'an-u.webp': 'uuuu', 'dich-to.webp': 'to', 'dich-nho.webp': 'nho', 'dich-u.webp': 'du' };
function client({ content = CONTENT, kho = new Map(), respond, storage = true, jam = '' } = {}) {
  const asked = [];
  const url = key => new URL(key, ORIGIN).pathname;
  const cache = { match: async key => kho.get(url(key))?.clone(), put: async (key, value) => { if (jam === 'put') return new Promise(() => {}); kho.set(url(key), value); }, delete: async key => kho.delete(url(key)), keys: () => jam === 'keys' ? new Promise(() => {}) : Promise.resolve([...kho.keys()].map(key => ({ url: ORIGIN + key }))) };
  const window = { location: {}, addEventListener() {}, navigator: { userAgent: 'iPhone', ...(storage ? { serviceWorker: { register: async () => ({}) } } : {}) }, caches: storage ? {} : undefined };
  window.top = window;
  const context = { window, location: { pathname: '/' }, document: { baseURI: ORIGIN + '/', hidden: false }, caches: { open: async () => cache }, URL, Response, Blob, AbortController, setTimeout: jam ? (fn, ms) => setTimeout(fn, ms / 50) : setTimeout, clearTimeout, console,
    fetch: async (path, options) => {
      if (path === 'asset-pack.json') return new Response(JSON.stringify(manifest(content)));
      const name = path.replace('assets/', ''); asked.push(name);
      const special = respond?.(name, options);
      return special || new Response(body(content[name]), { headers: { 'content-type': 'image/webp' } });
    } };
  vm.runInNewContext(read('src/ui/asset-pack.js'), context);
  return { pack: window.HV_PACK, asked, kho };
}

test('lần đầu tải đủ đội và địch có báo tiến độ; lần sau không tải lại; bản mới chỉ tải tệp đã đổi', async () => {
  const first = client(), seen = [];
  assert.equal(await first.pack.firstRun({ squad: ['an'], foes: ['hero_splus_dich'], onProgress: (done, total) => seen.push([done, total]) }), true);
  assert.deepEqual([...first.asked].sort(), ['../battle.html', 'an-b.webp', 'an-s.webp', 'an-u.webp', 'dich-nho.webp', 'san.webp', 'ui.webp'], 'iPhone lấy bản nhỏ');
  const [done, total] = seen.at(-1);
  assert.equal(done, total); assert.ok(total > 0);
  await new Promise(resolve => setTimeout(resolve, 1700)); // sổ kho ghi trễ 1,5 giây

  const again = client({ kho: first.kho });
  await again.pack.firstRun({ squad: ['an'], foes: ['dich'] });
  assert.deepEqual(again.asked, []);
  assert.equal(again.pack.battle(['an']), null, 'đủ hình thì vào trận thẳng');
  assert.equal(again.pack.page(), true);
  assert.ok(first.kho.has('/battle.html'));

  const changed = client({ kho: first.kho, content: { ...CONTENT, 'an-b.webp': 'bản mới' } });
  await changed.pack.firstRun({ squad: ['an'], foes: ['dich'] });
  assert.deepEqual(changed.asked, ['an-b.webp']);
  assert.equal(await (await changed.kho.get('/assets/an-b.webp')).text(), 'bản mới');
});

test('vào trận khi còn thiếu hình: chờ đủ thân và đòn thường, tuyệt kỹ tải tiếp phía sau', async () => {
  const run = client(); await run.pack.ready;
  const wait = run.pack.battle(['an', 'dich']);
  assert.ok(wait); await wait;
  for (const name of ['an-b.webp', 'an-s.webp', 'dich-nho.webp', 'san.webp']) assert.ok(run.pack.has('assets/' + name), name);
});

test('tệp lỗi, tệp cụt, máy không có kho: không kẹt và không cất tệp hỏng', async () => {
  const broken = client({ respond: name => name === 'an-b.webp' ? new Response('x', { status: 500 }) : name === 'an-s.webp' ? new Response(body('s')) : null });
  assert.equal(await broken.pack.firstRun({ squad: ['an'] }), false);
  assert.ok(broken.pack.has('assets/ui.webp')); assert.ok(!broken.pack.has('assets/an-b.webp')); assert.ok(!broken.kho.has('/assets/an-s.webp'));
  const offline = client({ respond: () => { throw new Error('mất mạng'); } });
  assert.equal(await offline.pack.firstRun({ squad: ['an'], foes: ['dich'] }), false);
  for (const jam of ['put', 'keys']) {
    const stuck = client({ jam });
    assert.equal(await stuck.pack.firstRun({ squad: ['an'] }), true, 'kho kẹt (' + jam + ') vẫn tải xong và vào được game');
    assert.equal(stuck.pack.page(), false);
  }
  const bare = client({ storage: false });
  assert.equal(await bare.pack.firstRun({ squad: ['an'] }), true);
  assert.equal(plain(bare.pack.inspect()).stored, false);
  assert.equal(bare.pack.page(), false, 'không có kho thì trang trận đi đường mạng');
});

test('bấm xem tướng: lấy idle chi tiết trước, có rồi thì không bắt chờ', async () => {
  const run = client(); await run.pack.ready;
  const wait = run.pack.want('an');
  assert.ok(wait); assert.equal(await wait, true); assert.ok(run.pack.has('assets/an-d.webp'));
  await new Promise(resolve => setTimeout(resolve, 20));
  const quiet = client(); await quiet.pack.ready;
  assert.equal(await quiet.pack.want('an', true), true, 'hình dựng sẵn vẫn được tải');
  assert.equal(quiet.pack.want('an', true), null);
  assert.equal(run.pack.want('an'), null); assert.equal(run.pack.want('khong-co'), null);
});

test('trận thường không tải hình boss: mỗi hình boss chỉ tải khi boss lên sân', () => {
  for (const file of ['src/ui/hunt-battle-visual.js', 'src/ui/folded/hunt-runtime-v1-battle-head.html']) {
    const text = read(file);
    assert.match(text, /Object\.defineProperty\(huntImages, form/); assert.match(text, /Object\.defineProperty\(huntAnimImages, slugKey/);
  }
  const made = [];
  class Image { set src(value) { made.push(value); } }
  const window = {}; window.window = window;
  vm.runInNewContext(read('src/ui/hunt-battle-visual.js'), { window, Image, document: { readyState: 'complete', addEventListener() {}, documentElement: { dataset: {} } }, performance, requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, innerWidth: 390, console, location: { search: '' }, URLSearchParams });
  assert.deepEqual(made, []);
});

test('màn tải và trận nối đúng vào gói, chữ trên màn không có chú thích kỹ thuật', () => {
  const boot = read('src/ui/boot-loader.js');
  assert.match(boot, /pack\.firstRun\(\{ squad, foes: upcomingFoes\(1\)/);
  assert.match(boot, /Vào game ngay/);
  assert.match(host, /window\.HV_PACK\?\.battle\?\.\(battleConfig\.heroes\.map/);
  assert.ok(host.indexOf('id="hv-asset-pack-js"') < host.indexOf('</head>'));
  assert.equal(read('dist/sw.js'), read('src/sw.js'));
  const battle = read('dist/battle.html');
  assert.match(battle, /typeof authoredBodiesPending === "function" && authoredBodiesPending\(\)/);
});
