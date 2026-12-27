import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const slugs = readdirSync(new URL('assets/characters/', root)).filter(s => existsSync(new URL(`assets/characters/${s}/basic-scene.json`, root)));
const battle = read('battle.html');

test('only the old-code heroes the owner picked have a painted basic', () => {
  // owner 24/12/2026: "11 12 chỉ thay Hồng Thương lấy 1 còn tướng khác để atk gốc", "đợt 13 toàn bộ giữ atk gốc"
  for (const s of ['be-an', 'bach-dien', 'co-nuong', 'ky-van', 'linh-dong', 'tieu-phong', 'tich-dao']) assert.ok(!slugs.includes(s), s);
  assert.ok(slugs.includes('hong-thuong'));
});

for (const slug of slugs) test(`${slug}: painted basic is complete and light`, () => {
  const def = JSON.parse(read(`assets/characters/${slug}/basic-scene.json`)), b = def.battle.actions.basic, scene = JSON.parse(read(b.scene.src));
  assert.ok(battle.includes(`"${def.sourceId}"`), 'in the battle runtime');
  assert.ok(b.hits.every((h, i) => h > (b.hits[i - 1] ?? 0) && h < b.recovery), 'markers rise inside the action');
  let decoded = 0;
  for (const [k, c] of Object.entries(def.clips)) for (const p of c.pages) {
    assert.ok(statSync(new URL(p.src, root)).size > 0, p.src); decoded += p.atlasWidth * p.atlasHeight * 4;
    assert.ok(p.atlasWidth >= p.cols * c.cellW && p.atlasHeight >= p.rows * c.cellH, `${k} cells fit`);
  }
  // the shared image budget of a battle is 128 MB: the poses of one basic must leave the other fighters on screen
  assert.ok(decoded < 40 * 1024 * 1024, `${Math.round(decoded / 1048576)} MB decoded`);
  for (const [, clip, frame] of scene.frames) assert.ok(frame >= 0 && frame < def.clips[clip].frames, `${clip} ${frame}`);
});

test('Hồng Thương keeps his three contacts, one per beat', () => {
  assert.equal(JSON.parse(read('assets/characters/hong-thuong/basic-scene.json')).battle.actions.basic.hits.length, 3);
  assert.match(read('src/runtime/legacy-basic-scene.js'), /deferHongThuong:\{contacts:3,/);
});
