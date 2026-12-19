import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const url = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(url(path), 'utf8');
const source = read('src/ui/bach-bao-ruong-runtime.js');
const folded = read('src/ui/folded/bach-bao-ruong-v1-body.html');
const css = read('src/ui/bach-bao-ruong.css');

test('Tụ Bảo Các has a read-only picker and one existing exchange action', () => {
  assert.ok(folded.includes(source.trim()));
  for (const code of [source, folded]) {
    assert.match(code, /data-pts-pick="\$\{it.id\}" aria-pressed="false"/);
    assert.equal((code.match(/class="hv-cabinet-redeem" data-bbr-buy/g) || []).length, 1);
    const section = code.slice(code.indexOf('function chooseCabinet('), code.indexOf('  window.paintBbrShop'));
    assert.match(section, /Thiếu /);
    assert.match(section, /buy\.disabled = short > 0/);
    assert.doesNotMatch(section, /\b(?:persist|giveHeroShards)\s*\(|\.pts\s*[-+]=/);
    assert.match(code, /it\.sh_ssr[^\n]+Mảnh SSR/);
    assert.match(code, /Rương Chí Bảo/);
    assert.doesNotMatch(section, /Chí Báo|Mảnh S\+/);
  }
});

test('cabinet art is scoped to the active points panel and has separate lightweight item sprites', () => {
  assert.ok(read('src/ui/folded/bach-bao-ruong-v1-head.html').includes(css.trim()));
  assert.match(css, /is-tile-open\[data-scity="pts"\][^{]+\{\s*background:[^;]+tubao-cabinet\.webp/);
  let bytes = 0;
  for (const id of ['cabinet','chest','gems','reliquary','satchel','supreme','violet']) {
    bytes += statSync(url('assets/ui/shop/tubao-' + id + '.webp')).size;
  }
  assert.ok(bytes < 300 * 1024);
});
