import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const url = (p) => new URL('../' + p, import.meta.url);
const read = (p) => readFileSync(url(p), 'utf8');

test('Rèn Binh dùng bàn bày thật và chỉ tải cảnh trong tab Cường hoá', () => {
  const css = read('src/ui/forge-tabs.css');
  const fold = read('src/ui/folded/forge-skin-a-v1-head.html');
  const concept = css.slice(css.indexOf('/* Rèn Binh — approved'));
  assert.ok(fold.includes(concept));
  assert.match(concept, /\.fa-forge-workbench\{[^}]*workbench-lacquer\.webp/);
  assert.ok(statSync(url('assets/ui/forge/workbench-lacquer.webp')).size < 115 * 1024);
  const js = read('src/ui/forge-tabs.js');
  const fragment = read('src/ui/folded/forge-skin-a-v1-body.html');
  const live = js.slice(js.indexOf('  function enhTab()'),js.indexOf('  // Phân giải:'));
  assert.ok(fragment.includes(live));
  assert.match(live, /vis\(it, 'fa-art fa-forge-display-art'\)/);
  assert.match(live, /data-fa-tab="craft"/);
  assert.match(js, /st.tab === 'enh' \? enhTab\(\)/);
});

test('so chỉ số thực, báo giá cũ, giữ handler Cường hoá và tab khác', () => {
  const js = read('src/ui/forge-tabs.js');
  assert.match(js, /globalThis\.hvShownItemStat\?\.\(item\) \?\? itemStat\(item\)/);
  assert.match(js, /Hiện tại[\s\S]+Sau nâng cấp/);
  assert.match(js, /qfmt\(shownStat\(it\)\)[\s\S]+qfmt\(shownStat\(nxt\)\)/);
  assert.match(js, /enhCost\(it\)/);
  assert.match(js, /cost\('gold', 'Vàng ' \+ qfmt\(c\.gold\)\)/);
  assert.match(js, /cost\('hoat', 'Hoạt Lực ' \+ qfmt\(c\.hoat\)\)/);
  assert.match(js, /atMax \|\| !c \|\| Boolean\(short\)/);
  assert.match(js, /enhanceItem\(it.uid, cid\('enhance'/);
  assert.match(js, /st.tab === 'salv' \? salvTab\(\) : craftTab\(\)/);
  assert.match(js, /milestones\(it\) \+ setInfo\(it\)/);
});
