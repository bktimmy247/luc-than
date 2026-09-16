import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(root, rel));

const atlasFiles = [
  'assets/characters/bach-dien/idle-atlas.webp',
  'assets/characters/bach-dien/run-atlas.webp',
  'assets/characters/bach-dien/hit-atlas.webp',
  'assets/characters/bach-dien/fall-atlas.webp',
  'assets/characters/bach-dien/basic-atlas.webp',
  'assets/characters/bach-dien/ultimate-atlas.webp',
  'assets/characters/bach-dien/skill1_vfx-atlas.webp',
  'assets/characters/bach-dien/ultimate_vfx-atlas.webp',
  'assets/characters/bach-dien/avatar.webp',
  'assets/audio/bach-dien/atk.m4a',
  'assets/audio/bach-dien/ultimate.m4a'
];

test('BACH-V6-0 Extreme v6 assets and runtime metadata are complete', () => {
  for (const rel of atlasFiles) assert.ok(exists(rel), rel);
  const meta = JSON.parse(read('assets/characters/bach-dien/runtime-meta.json'));
  assert.equal(meta.schema, 'bach-dien-runtime/v6');
  assert.equal(meta.heroId, 'hero_splus_bach_dien');
  assert.equal(meta.encoding, 'webp-lossy-rgba');
  assert.equal(meta.totalFrames, 178);
  assert.equal(meta.records.length, 8);
  assert.deepEqual(meta.clipFrameCounts, {
    idle: 22, run: 30, hit: 12, fall: 16, atk: 20,
    ultimate: 24, vfx_atk: 22, vfx_ultimate: 32
  });
});

test('BACH-V6-1 battle runtime binds Bạch Diện and all v6 states', () => {
  const battle = read('battle.html');
  assert.match(battle, /function isBachDien\(/);
  assert.match(battle, /function drawBachDienHero\(/);
  assert.match(battle, /function drawBachDienFx\(/);
  assert.match(battle, /function startBachDienFx\(/);
  assert.match(battle, /BACH_DIEN_ASSET_BASE="assets\/characters\/bach-dien\/"/);
  assert.match(battle, /id: "bach_dien", sourceId: "hero_splus_bach_dien"/);
  assert.match(battle, /drawLinhDongHero\(context,unit,time\) \|\| drawBachDienHero/);
  assert.match(battle, /drawLinhDongFx\(ctx,time\);\s*drawBachDienFx\(ctx,time\);/);
  assert.match(battle, /isBachDien\(actor\)&&action==="skill"/);
  assert.match(battle, /isBachDien\(actor\)&&action==="ultimate"/);
});

test('BACH-V6-2 build owner restores Bạch Diện helpers after legacy patch owners', () => {
  const build = read('scripts/build-static.mjs');
  const owner = read('scripts/bach-dien-runtime-v6.mjs');
  assert.match(build, /await import\('\.\/bach-dien-runtime-v6\.mjs'\)/);
  assert.match(owner, /const start = '  \/\/ Bạch Diện Thần Quân — Extreme v6 atlas integration'/);
  assert.match(owner, /const end = '  \/\/ v3\.13: authored status icon art/);
  assert.match(owner, /source\.slice\(startIndex, endIndex\)/);
});

test('BACH-V6-3 Ultra v5 fallback remains available outside the game repo', () => {
  const fallback = path.resolve(root, '..', 'bach-dien-runtime-ultra-v5');
  assert.ok(fs.existsSync(path.join(fallback, 'ULTRA-QA-REPORT.json')));
  assert.ok(fs.existsSync(path.join(fallback, 'delivery', 'idle-bach-dien-ultra-q90.webp')));
});
