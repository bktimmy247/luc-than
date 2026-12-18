import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const sources = ['src/ui/campaign-map-runtime.js', 'src/ui/folded/campaign-map-v1-body.html'];
const chapters = Array.from({ length: 6 }, (_, i) => ({ name: 'Test chapter ' + (i + 1), desc: '' }));
function mountMap(script, unlockedChapters) {
  let root, onClick;
  const entered = [];
  const info = { small: {}, b: {}, p: {} };
  const controls = { '[data-cm-go]': {}, '[data-cm-story]': {} };
  const window = { HonVietCampaignScene: { selectChapter(i) { entered.push(i); return true; } } };
  const P = { unlockedChapters };
  const document = {
    body: { append(node) { root = node; } },
    getElementById: () => root,
    createElement: () => ({
      setAttribute() {},
      querySelectorAll: () => [],
      querySelector(selector) { return controls[selector] || info[selector.split(' ').at(-1)]; },
      addEventListener(type, callback) {
        if (type === 'click') onClick = callback;
        else assert.equal(type, 'pointerdown');
      }
    })
  };
  runInNewContext(script, {
    document, window, P, DATA: { chapters },
    startChapter() { assert.fail('selecting or entering the stage must not start a battle'); }
  });
  window.HonVietCampMap.show();
  return {
    root, entered, info, controls, map: window.HonVietCampMap,
    click({ go = false, idx } = {}) {
      onClick({ target: { closest: () => ({
        disabled: go && controls['[data-cm-go]'].disabled,
        dataset: idx === undefined ? {} : { cmCh: String(idx) },
        hasAttribute: name => go && name === 'data-cm-go'
      }) } });
    }
  };
}
for (const file of sources) {
  const script = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    .replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, '');
  test(file + ': array saves allow selecting unlocked or inspecting locked chapters without combat', () => {
    const ui = mountMap(script, [0, 1]);
    assert.match(ui.root.innerHTML, /data-cm-ch="1"\s+aria-pressed="true" aria-label="Chương 2:/);
    assert.match(ui.root.innerHTML, /is-lock[^>]+data-cm-ch="2"\s+aria-pressed="false"/);
    assert.match(ui.root.innerHTML, /<small>Chương 2\/6<\/small>/);
    ui.click({ idx: 2 });
    assert.match(ui.info.small.textContent, /Chương 3\/6 · Chưa mở/);
    assert.equal(ui.controls['[data-cm-go]'].disabled, true);
    assert.equal(ui.controls['[data-cm-story]'].disabled, true);
    ui.click({ go: true });
    assert.deepEqual(ui.entered, []);
    ui.click({ idx: 1 });
    assert.equal(ui.map.isOpen(), true);
    assert.deepEqual(ui.entered, []);
    ui.click({ go: true });
    assert.deepEqual(ui.entered, [1]);
    assert.equal(ui.map.isOpen(), false);
  });
  test(file + ': legacy numeric saves and valid zero-based IDs keep their map state', () => {
    for (const value of [3, [2, 0, 1, 99, -1, '5']]) {
      const ui = mountMap(script, value);
      assert.match(ui.root.innerHTML, /<small>Chương 3\/6<\/small>/);
      assert.match(ui.root.innerHTML, /is-lock[^>]+data-cm-ch="3"\s+aria-pressed="false"/);
      for (const idx of [99, -1, 'foo']) ui.click({ idx });
      ui.click({ go: true });
      assert.deepEqual(ui.entered, [2]);
    }
    const fresh = mountMap(script, []);
    assert.match(fresh.root.innerHTML, /<small>Chương 1\/6 · Chưa mở<\/small>/);
    assert.match(fresh.root.innerHTML, /data-cm-go disabled/);
    fresh.click({ go: true });
    assert.deepEqual(fresh.entered, []);
  });
}
