import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(new URL('../src/ui/campaign-scene.js', import.meta.url), 'utf8');
const chunk = source.slice(source.indexOf('const HOME_SLOT'), source.indexOf('function drawScene('));

test('AC11 minimap viewport is the inverse of the actual world projection', () => {
  const api = runInNewContext(chunk + '\n({ campaignMapView, homePartyPose });');
  for (const [w,h] of [[390,696],[375,520],[620,850]]) {
    const view = api.campaignMapView(w,h);
    const rect = view.viewport;
    assert.ok(Math.abs(rect.x * view.width + view.left) < .001);
    assert.ok(Math.abs(rect.y * view.height + view.top) < .001);
    assert.ok(Math.abs(rect.width * view.width - w) < .001);
    assert.ok(Math.abs(rect.height * view.height - h) < .001);
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x+rect.width <= 1 && rect.y+rect.height <= 1);
    for (let slot=0;slot<6;slot++) {
      const p=api.homePartyPose({slot},w,h);
      assert.ok(Math.abs(p.x-(view.left+p.worldX*view.width)) < .001);
      assert.ok(Math.abs(p.y-(view.top+p.worldY*view.height)) < .001);
    }
  }
});

test('AC11 map and scene share art; map opens and closes through the existing scene handler', () => {
  assert.match(source, /data-scene-action="open-map"/);
  assert.match(source, /sceneAction === 'close-map'/);
  assert.match(source, /cs-map-sheet/);
  assert.match(source, /data-map-viewport/);
  assert.doesNotMatch(source, /document\.addEventListener\(['"]click/);
});

const mapRuntime = readFileSync(new URL('../src/ui/campaign-map-runtime.js', import.meta.url), 'utf8');
const mapFolded = readFileSync(new URL('../src/ui/folded/campaign-map-v1-body.html', import.meta.url), 'utf8');
const mapCss = readFileSync(new URL('../src/ui/campaign-map.css', import.meta.url), 'utf8');
const mapCssFolded = readFileSync(new URL('../src/ui/folded/campaign-map-v1-head.html', import.meta.url), 'utf8');

function mapHarness({ reduced = false } = {}) {
  const events = new Map(), timers = new Map(), actions = [], storyLines = [];
  const find = tag => ({
    style: {}, tag, attrs: {}, dataset: {},
    setAttribute(name, value) { this.attrs[name] = value; },
    hasAttribute(name) { return Object.hasOwn(this.attrs, name); },
    closest() { return this.tag === 'button' ? this : null; },
    addEventListener() {},
    remove() { this.removed = true; }
  });
  const stage = find('div');
  stage.getBoundingClientRect = () => ({ left: 20, top: 30, width: 390, height: 700 });
  const layer = { parentElement: stage, nodes: [], append(el) { this.nodes.push(el); } };
  const node = (index, disabled = false) => Object.assign(find('button'), {
    disabled, dataset: { cmCh: String(index) }, attrs: { 'data-cm-ch': String(index) }
  });
  const nodes = [node(0), node(1), node(2)];
  const controls = { go: find('button'), story: find('button') };
  const info = { small: {}, b: {}, p: {} };
  const story = { open: false, title: {}, body: {
    replaceChildren() { storyLines.length = 0; },
    append(line) { storyLines.push(line.textContent); }
  },
  querySelector(sel) { return sel === 'h2' ? this.title : this.body; },
  showModal() { this.open = true; }, close() { this.open = false; } };
  const map = Object.assign(find('section'), {
    addEventListener(name, fn) { events.set(name, fn); },
    querySelector(sel) {
      if (sel === '.hvcm-ripple-layer') return layer;
      if (sel === '.hvcm-story-dialog') return story;
      if (sel === '[data-cm-go]') return controls.go;
      if (sel === '[data-cm-story]') return controls.story;
      return info[sel.split(' ').at(-1)];
    },
    querySelectorAll() { return nodes; }
  });
  let attached = false, serial = 0;
  const P = { unlockedChapters: [0, 2], clearedChapters: [0], gold: 99, stamina: 14 };
  const window = {
    matchMedia() { return { matches: reduced }; },
    HonVietCampaignScene: { selectChapter(index) { actions.push(['enter', index]); return true; } }
  };
  runInNewContext(mapRuntime, {
    P, window,
    DATA: { chapters: [
      { name: 'Đô Thành', desc: 'Thành cũ', first: 'intro' }, { name: 'Rừng' },
      { name: 'Biển', desc: 'Bờ biển' }
    ] },
    SCENES: { intro: { text: 'Lời dẫn thật', next: 'fight' }, fight: { type: 'battle', next: 'after' }, after: { text: 'Không vượt qua đoạn chiến đấu' } },
    startChapter() { throw new Error('Map must never start combat'); },
    startStory() { throw new Error('Map must never enter stateful story'); },
    document: {
      getElementById() { return attached ? map : null; },
      createElement(tag) { return tag === 'section' ? map : find(tag); },
      body: { append() { attached = true; } }
    },
    setTimeout(fn) { timers.set(++serial, fn); return serial; },
    clearTimeout(id) { timers.delete(id); }
  });
  function button(name) { return Object.assign(controls[name] || find('button'), { attrs: { ['data-cm-' + name]: '' } }); }
  return { P, map, nodes, stage, layer, events, timers, actions, story, storyLines, window, button };
}

test('Giang Hồ Đồ canonical JS and CSS match the shipped folded fragments', () => {
  assert.equal(mapFolded, '<script id="hv-campmap-js">' + mapRuntime + '</script>\n');
  assert.equal(mapCssFolded, '<style id="hv-campmap-css">' + mapCss + '</style>\n');
});

test('Giang Hồ Đồ selects a chapter without touching the save; Truyện reads it and Vào ải only reveals its AFK scene', () => {
  const h = mapHarness();
  const before = JSON.stringify(h.P);
  h.window.HonVietCampMap.show();
  assert.match(h.map.innerHTML, /data-cm-ch="2"\s+aria-pressed="true"/);
  h.events.get('click')({ target: h.nodes[1] });
  assert.equal(h.nodes[1].attrs['aria-pressed'], 'true');
  assert.match(h.map.querySelector('.hvcm-info small').textContent, /Chưa mở/);
  assert.equal(h.button('go').disabled, true);
  assert.equal(h.button('story').disabled, true);
  h.events.get('click')({ target: h.button('go') });
  h.events.get('click')({ target: h.button('story') });
  assert.equal(h.story.open, false);
  assert.deepEqual(h.actions, []);
  h.events.get('click')({ target: h.nodes[0] });
  assert.equal(h.nodes[0].attrs['aria-pressed'], 'true');
  assert.equal(h.nodes[2].attrs['aria-pressed'], 'false');
  assert.match(h.map.querySelector('.hvcm-info b').textContent, /Đô Thành/);
  assert.equal(h.map.hidden, false);
  h.events.get('click')({ target: h.button('story') });
  assert.equal(h.story.title.textContent, 'Đô Thành');
  assert.deepEqual(h.storyLines, ['Lời dẫn thật']);
  assert.deepEqual(h.actions, []);
  h.events.get('click')({ target: h.button('story-close') });
  h.events.get('click')({ target: h.button('go') });
  assert.deepEqual(h.actions, [['enter', 0]]);
  assert.equal(h.map.hidden, true);
  assert.equal(JSON.stringify(h.P), before);
});

test('Giang Hồ Đồ primary pointer ripple is exact, decorative, bounded and cleared when leaving', () => {
  const h = mapHarness();
  h.window.HonVietCampMap.show();
  const pointer = h.events.get('pointerdown');
  const tap = { target: h.stage, button: 0, isPrimary: true, clientX: 117.5, clientY: 380 };
  pointer({ ...tap, target: h.button('go') });
  pointer({ ...tap, button: 2 });
  assert.equal(h.layer.nodes.length, 0);
  pointer({ ...tap, target: h.nodes[0] });
  const ring = h.layer.nodes.at(-1);
  assert.deepEqual(ring.style, { left: '25%', top: '50%' });
  h.events.get('click')({ target: h.nodes[0] });
  assert.equal(ring.removed, undefined);
  pointer(tap); pointer(tap); pointer(tap);
  assert.equal(h.timers.size, 3);
  assert.equal(ring.removed, true);
  const finish = h.timers.values().next().value;
  finish();
  assert.equal(h.timers.size, 2);
  h.window.HonVietCampMap.close();
  assert.equal(h.timers.size, 0);
  assert.ok(h.layer.nodes.every(el => el.removed));

  const reduced = mapHarness({ reduced: true });
  reduced.window.HonVietCampMap.show();
  reduced.events.get('pointerdown')({ ...tap, target: reduced.stage });
  assert.equal(reduced.layer.nodes.length, 0);
});
