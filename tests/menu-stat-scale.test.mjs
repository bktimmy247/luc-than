import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = read('index.html');

test('menu ×10 helpers scale HP, Công, Thủ and lực chiến for display only', () => {
  const start = index.indexOf('const MENU_STAT_SCALE = 10;');
  assert.ok(start > 0, 'MENU_STAT_SCALE marker present');
  const end = index.indexOf('\n', index.indexOf('affixLines = function affixLinesShown'));
  const ctx = {
    DATA: { items: { statMap: { weapon: 'atk', armor: 'hp', charm: 'def', boots: 'spd' } } },
    AFFIX_KEYS: { hpFlat: { kind: 'flat', stat: 'hp', label: 'HP' }, crit: { kind: 'pct', stat: 'crit', label: 'Bạo kích' } },
    itemStat: item => item.v,
    affixLines: () => [{ key: 'hpFlat', value: 12, text: '+12 HP' }, { key: 'crit', value: 3, text: '+3% Bạo kích' }],
  };
  vm.runInNewContext(`${index.slice(start, end)}\nthis.out = { hvShownStat, hvShownPower, hvShownItemStat, affixLines };`, ctx);
  const { hvShownStat, hvShownPower, hvShownItemStat, affixLines } = ctx.out;
  assert.equal(hvShownStat(824.4), 8244);
  assert.equal(hvShownPower(1234), 12340);
  assert.equal(hvShownItemStat({ slot: 'weapon', v: 40 }), 400);
  assert.equal(hvShownItemStat({ slot: 'boots', v: 7 }), 7, 'Tốc is not scaled');
  const lines = affixLines({});
  assert.equal(lines[0].text, '+120 HP');
  assert.equal(lines[1].text, '+3% Bạo kích', '% affixes are not scaled');
});

test('stored power and gates stay at base scale', () => {
  assert.match(index, /function heroPower\(/);
  assert.doesNotMatch(index, /function heroPower\([^)]*\)\{[^}]*MENU_STAT_SCALE/, 'heroPower itself is not scaled');
  assert.match(index, /hvShownPower\(heroPower\(id\)\)/);
});

test('menu fragments show ×10 numbers', () => {
  const marks = {
    'src/ui/folded/hero-detail-tabs-body.html': 'globalThis.hvShownStat?.(v)',
    'src/ui/folded/account-gear-v1-body.html': 'globalThis.hvShownPower?.(teamPower())',
    'src/ui/folded/hero-roster-phase-a-v4-body.html': 'globalThis.hvShownPower?.(heroPower(id))',
    'src/ui/folded/tower-runtime-v1-body.html': 'globalThis.hvShownPower?.(gate.required)',
    'src/ui/folded/shop-runtime-v1-body.html': 'hvShownItemStat',
    'src/ui/folded/hunt-runtime-v1-body.html': 'globalThis.hvShownStat?.(best)',
    'src/ui/folded/profile-v1-body.html': 'hvShownPower',
    'src/ui/folded/friends-hall-v1-body.html': 'hvShownPower',
  };
  for (const [path, mark] of Object.entries(marks)) assert.ok(read(path).includes(mark), `${path} uses ${mark}`);
});
