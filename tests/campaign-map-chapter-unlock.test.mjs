import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const sources = ['src/ui/campaign-map-runtime.js', 'src/ui/folded/campaign-map-v1-body.html'];
const chapters = Array.from({ length: 6 }, (_, i) => ({ name: 'Test chapter ' + (i + 1), desc: '' }));
function mountMap(script, unlockedChapters) {
  let root, onClick;
  const started = [];
  const window = {};
  const document = {
    body: { append(node) { root = node; } },
    getElementById: () => root,
    createElement: () => ({
      setAttribute() {},
      addEventListener(type, callback) {
        assert.equal(type, 'click');
        onClick = callback;
      }
    })
  };
  runInNewContext(script, {
    document, window, P: { unlockedChapters }, DATA: { chapters },
    startChapter: i => started.push(i)
  });
  window.HonVietCampMap.show();
  return {
    root, started, map: window.HonVietCampMap,
    click({ story = false, idx, disabled = false } = {}) {
      onClick({ target: { closest: () => ({
        disabled, dataset: idx === undefined ? {} : { cmCh: String(idx) },
        hasAttribute: name => story && name === 'data-cm-story'
      }) } });
    }
  };
}
for (const file of sources) {
  const script = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    .replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, '');
  test(file + ': an array save renders and opens its newly unlocked chapter', () => {
    const ui = mountMap(script, [0, 1]);
    assert.match(ui.root.innerHTML, /data-cm-ch="1"\s+aria-label="Chương 2:/);
    assert.match(ui.root.innerHTML, /data-cm-ch="2" disabled/);
    assert.match(ui.root.innerHTML, /<small>Chương 2\/6<\/small>/);
    ui.click({ idx: 2, disabled: true });
    assert.deepEqual(ui.started, []);
    ui.click({ idx: 1 });
    assert.deepEqual(ui.started, [1]);
    assert.equal(ui.map.isOpen(), false);
    ui.map.show();
    ui.click({ story: true });
    assert.deepEqual(ui.started, [1, 1]);
  });
  test(file + ': legacy numeric saves and valid zero-based IDs keep their map state', () => {
    for (const value of [3, [2, 0, 1, 99, -1, '5']]) {
      const ui = mountMap(script, value);
      assert.match(ui.root.innerHTML, /<small>Chương 3\/6<\/small>/);
      assert.match(ui.root.innerHTML, /data-cm-ch="3" disabled/);
      ui.click({ story: true });
      assert.deepEqual(ui.started, [2]);
    }
    const fresh = mountMap(script, []);
    assert.match(fresh.root.innerHTML, /<small>Chương 1\/6<\/small>/);
  });
}
