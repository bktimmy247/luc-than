import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { REWARD_ICONS, REWARD_ICON_FALLBACK } from '../scripts/result-reward-icons.mjs';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');

test('reward icons: one canonical asset per logical reward, no shop glyph with baked text', () => {
  // Owner 15/12/2026: one gold-framed item-icon family everywhere rewards are drawn.
  assert.equal(REWARD_ICONS.gold, 'assets/result-v7/icons/icon-vang-e67534a1.webp');
  assert.equal(REWARD_ICONS.mastery, 'assets/result-v7/icons/icon-tinh-thong-d0d9461b.webp');
  assert.equal(REWARD_ICONS.playerXp, 'assets/result-v7/icons/icon-sach-exp-eae50b19.webp');
  assert.equal(REWARD_ICONS.shards, 'assets/result-v7/icons/icon-manh-806cb26a.webp');
  assert.equal(REWARD_ICONS.stamina, 'assets/result-v7/icons/icon-hoat-luc-91290edb.webp');
  for (const src of Object.values(REWARD_ICONS)) assert.ok(existsSync(new URL(src, root)), `missing ${src}`);
  // The economy glyph carries baked "300" / "Hạn mua 1/1" text and must not be
  // used as a reward tile icon.
  assert.ok(!Object.values(REWARD_ICONS).some(src => src.includes('meta/economy/icon-gems')));
  assert.ok(REWARD_ICONS.gems.includes('icon-ngoc'));
  // playerXp and exp are the same logical reward and must share one asset.
  assert.equal(REWARD_ICONS.playerXp, REWARD_ICONS.exp);
  // every entry is a local asset under assets/
  for (const src of Object.values(REWARD_ICONS)) assert.match(src, /^assets\/.+\.(png|webp)$/);
  assert.match(REWARD_ICON_FALLBACK, /^assets\//);
});

test('battle.html reward cards mirror the shared map (no drift, gems present, neutral fallback)', () => {
  const battle = read('battle.html');
  assert.match(battle, /RESULT_REWARD_ART_FALLBACK = "assets\/result-art\/reward-empty-slot-imagen-v154\.png"/);
  for (const [id, src] of Object.entries(REWARD_ICONS)) {
    const key = id === 'shards' ? 'shards' : id;
    assert.ok(battle.includes(`${key}: "${src}"`), `battle.html missing ${key} -> ${src}`);
  }
  const cardMap = battle.slice(battle.indexOf('RESULT_REWARD_ART_ICONS = Object.freeze({'),
    battle.indexOf('const RESULT_REWARD_ART_FALLBACK'));
  assert.ok(!cardMap.includes('meta/economy/icon-gems'), 'battle cards still use the shop glyph');
  // Unknown ids must not fall back to mastery art (that reads as a wrong reward).
  assert.ok(!/return item\.icon \|\| RESULT_REWARD_ART_ICONS\.mastery;/.test(battle));
});

test('result loot tiles use the shared map instead of a private icon table', () => {
  const contract = read('scripts/result-screen-contract-v1.mjs');
  assert.match(contract, /from '\.\/result-reward-icons\.mjs'/);
  assert.match(contract, /const REWARD_ICON_MAP = rewardIconMapLiteral\(\)/);
  assert.ok(!contract.includes("gems:'assets/meta/economy/icon-gems.png'"), 'private loot icon table came back');
  assert.ok(!contract.includes("esc(icons[r.id]||'assets/result-icons-art/scroll-imagen.png')"),
    'unknown rewards still fall back to the EXP scroll');
});

test('result word mark is vector, sized to the crest, and no longer the 480px raster', () => {
  const patch = read('scripts/build/owner-refresh-20261018.mjs');
  assert.ok(patch.includes('assets/result-art/result-word-v2/'), 'word mark not pointed at the vector asset');
  assert.ok(/result-word-v2\/[\s\S]{0,40}\.svg/.test(patch), 'word mark src is not an .svg');
  assert.ok(!patch.includes('-letters.png'), 'raster lettering still referenced');
  assert.match(patch, /\.irv-word\{[^}]*width:min\(62vw,286px\)!important/);
  assert.match(patch, /\.irv-word\{[^}]*aspect-ratio:auto!important/);
  const svg = read('assets/result-art/result-word-v2/victory.svg');
  assert.match(svg, /viewBox="0 0 [\d.]+ [\d.]+"/);
  assert.ok(!/<text/.test(svg), 'word mark must be outlines, not live text');
});

test('campaign AFK chest chips and flying loot use the same framed reward icons', () => {
  for (const file of ['src/ui/campaign-scene.js', 'src/ui/folded/afk-chest-runtime-v1-body.html']) {
    const src = read(file);
    assert.ok(src.includes(`['gold', 'Vàng', '${REWARD_ICONS.gold}']`), `${file} gold chip`);
    assert.ok(src.includes(`['tinh', 'Tinh thông', '${REWARD_ICONS.mastery}']`), `${file} mastery chip`);
    assert.ok(src.includes(`['hoat', 'Hoạt lực', '${REWARD_ICONS.stamina}']`), `${file} stamina chip`);
    assert.ok(!src.includes('result-icons-art/'), `${file} still draws old reward art`);
  }
  for (const file of ['src/ui/campaign-scene.css', 'src/ui/folded/afk-chest-runtime-v1-head.html'])
    assert.match(read(file), /\.cs-rewards img\{width:30px;height:30px;object-fit:contain/);
});
