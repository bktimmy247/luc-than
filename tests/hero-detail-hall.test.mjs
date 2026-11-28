import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

const SHOWCASE = [
  'lac-yen', 'cung-thu-tre', 'co-dao-ganh-hoi', 'phong-tu',
  'thuy-nuong-roi-nuoc', 'hong-lien-dao-nuong', 'thach-quyen',
  'dinh-loi', 'to-diep'
];

test('L43-T1: live hero-detail tabs and three authored showcases stay frozen', () => {
  const html = read('index.html');
  assert.match(html, /function renderHeroDetail\(/);
  assert.match(html, /detailBackground:'assets\/ui\/hero-detail\/ong-pho-showcase-bg\.png'/);
  assert.match(html, /detailBackground:'assets\/ui\/hero-detail\/luc-anh-showcase-bg\.png'/);
  assert.match(html, /detailBackground:'assets\/ui\/hero-detail\/thay-mo-showcase-bg\.png'/);
  const tabs = read('src/ui/hero-detail-tabs.js');
  assert.match(tabs, /body.replaceChildren\(stage, dock, workspace\)/);
});

test('L43-T2: #hvHeroDetailRoot is a body overlay with overflow auto', () => {
  const css = read('src/ui/hero-detail-hall.css');
  assert.match(css, /#hvHeroDetailRoot\{[^}]*position:fixed;[^}]*inset:0;[^}]*overflow:auto/);
  assert.match(css, /#hvHeroDetailRoot\.is-open\{display:flex/);
  assert.match(css, /#hvHeroDetailRoot\[hidden\]\{display:none!important/);
  assert.doesNotMatch(css, /#hvHeroDetailRoot\{[^}]*overflow:hidden/);
  assert.match(css, /assets\/ui\/hero-detail\/hero-detail-hall\.jpg/);
  assert.doesNotMatch(css, /menu-v3233/);
});

test('L43-T3: hall mounts on body and wraps showScreen without a second document listener', () => {
  const ui = read('src/ui/hero-detail-hall-runtime.js');
  assert.match(ui, /document\.body\.append\(root\)/);
  assert.match(ui, /const baseShowScreen = showScreen/);
  assert.match(ui, /root\.classList\.toggle\(['"]is-open['"]/);
  assert.match(ui, /getElementById\(['"]hdBody['"]\)/);
  assert.match(ui, /renderHeroDetail/);
  assert.doesNotMatch(ui, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});

test('L43-T4: stub lane loads runtime and build-static keeps the reserved import', () => {
  const build = read('scripts/build-static.mjs');
  const inject = read('scripts/hero-detail-hall-v1.mjs');
  const stub = read('scripts/lanes/tkt-0053-hero-detail.mjs');
  assert.match(build, /lanes\/tkt-0053-hero-detail\.mjs/);
  assert.match(stub, /await import\(['"]\.\.\/hero-detail-hall-v1.mjs['"]\)/);
  assert.match(inject, /src\/ui\/hero-detail-hall-runtime\.js/);
  assert.match(inject, /src\/ui\/hero-detail-hall\.css/);
});

test('L43-T5: no hero paints its own showcase - the shared reference frame is the only stage', () => {
  const ui = read('src/ui/hero-detail-hall-runtime.js');
  const hall = join(root, 'assets/ui/hero-detail/hero-detail-hall.jpg');
  // Nền dùng chung vẫn còn nguyên.
  assert.equal(existsSync(hall), true);
  assert.ok(readFileSync(hall).length > 50000);
  // Owner 2026-11-28: bỏ nền showcase riêng của từng tướng. Ảnh cũ vẫn nằm trong assets
  // nhưng runtime KHÔNG được trỏ tới nữa, và phải chủ động gỡ nền cũ khỏi .hstage.
  for (const slug of SHOWCASE) {
    assert.equal(existsSync(join(root, 'assets/ui/hero-detail/' + slug + '-showcase-bg.jpg')), true, slug + ' asset kept on disk');
    assert.doesNotMatch(ui, new RegExp(slug + '-showcase-bg'), slug + ' must not be referenced');
  }
  assert.doesNotMatch(ui, /lac_yen:/);
  assert.doesNotMatch(ui, /to_diep:/);
  assert.match(ui, /clearShowcase/);
  assert.match(ui, /classList\.remove\?\.\('hv-depth-bg'\)/);
  assert.match(ui, /removeProperty\?\.\('--hero-detail-bg'\)/);
});
