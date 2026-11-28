import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Owner 2026-11-28: MỘT giao diện chi tiết cho toàn bộ roster. Bảng VC_HERO_PROFILES chỉ còn là
// dữ liệu trình bày tuỳ chọn; không được dùng làm điều kiện bật layout (bug 43 tướng rơi về layout cũ).
test('the 9:16 detail layout is enabled for every roster hero, not an allowlist', () => {
  const ui = read('src/ui/hero-detail-tabs.js');
  const enabled = ui.match(/const vcEnabled = ([^;]+);/);
  assert.ok(enabled, 'vcEnabled must stay the single switch for the shared layout');
  assert.match(enabled[1], /DATA\.heroes\[id\]/, 'layout follows DATA.heroes membership');
  assert.doesNotMatch(enabled[1], /VC_HERO_PROFILES|hasOwnProperty/,
    'VC_HERO_PROFILES must not gate the layout any more');
  assert.match(ui, /const vcProfile = id => VC_HERO_PROFILES\[id\] \|\| \{\};/);
  // Job + skill icons read through the fallback profile, never straight from the table.
  assert.match(ui, /role\.textContent = vcProfile\(id\)\.job \|\| hero\.role/);
  assert.match(ui, /const skillArt = vcProfile\(id\)\.skillIcons;/);
  // Legacy presentation path stays as dead code only; every mounted hero builds the shared workspace.
  assert.match(ui, /body\.replaceChildren\(stage, medals, overview, features, sheet\)/);
});

test('heroes without authored art still get an idle inside the same frame', () => {
  const ui = read('src/ui/hero-detail-tabs.js');
  assert.match(ui, /if \(vcEnabled\(id\) && stage && !stage\.querySelector\('canvas'\)\)/,
    'static-art heroes must synthesize an idle canvas');
  assert.match(ui, /still\.id = 'hvStaticDetailIdle'/);
  assert.match(ui, /portraitSrc\(id, 'master'\) \|\| portraitSrc\(id, 'card'\)/);
  const css = read('src/ui/hero-detail-vo-cac.css');
  // Owner 2026-11-28: no separate box for the static canvas either - it takes the SAME
  // measured branch as every authored canvas (Tich Dao's frame).
  assert.doesNotMatch(css, /#hvStaticDetailIdle\{/,
    'the static idle must not carry its own 480x440 / 47.2% box any more');
  assert.match(css, /#hvHeroDetailRoot\[data-vc-layout\] \.hstage > canvas\{[^}]*height:var\(--vc-idle-h\)!important/,
    'every idle canvas takes the generic measured branch');
});

test('every hero with shipped skill seals renders images instead of letter chips', () => {
  const ui = read('src/ui/hero-detail-tabs.js');
  const list = ui.match(/const VC_SKILL_SEAL_HEROES = Object\.freeze\(\[([\s\S]*?)\]\);/);
  assert.ok(list, 'VC_SKILL_SEAL_HEROES must list the 12 shipped seal sets');
  const ids = [...list[1].matchAll(/'([a-z0-9_]+)'/g)].map(m => m[1]);
  assert.equal(ids.length, 12);
  for (const id of ids) for (const slot of ['basic', 'ultimate', 'passive']) {
    assert.ok(existsSync(new URL(`../assets/ui/skill-seals/${id}/${slot}.jpg`, import.meta.url)),
      `${id}/${slot}.jpg must exist`);
  }
  assert.match(ui, /assets\/ui\/skill-seals\/' \+ id \+ '\/' \+ slot \+ '\.jpg'/);
});
