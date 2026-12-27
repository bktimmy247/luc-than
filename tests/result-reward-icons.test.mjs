import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { RESOURCE_ICONS, REWARD_ICONS, REWARD_ICON_FALLBACK } from '../scripts/result-reward-icons.mjs';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');

test('reward icons: one canonical asset per logical reward, no shop glyph with baked text', () => {
  // Resource icons follow the current bag/BBR artwork; mastery and XP retain their own art.
  assert.equal(REWARD_ICONS.gold, RESOURCE_ICONS.gold);
  assert.equal(REWARD_ICONS.mastery, 'assets/result-v7/icons/icon-tinh-thong-d0d9461b.webp');
  assert.equal(REWARD_ICONS.playerXp, 'assets/result-v7/icons/icon-sach-exp-eae50b19.webp');
  assert.equal(REWARD_ICONS.shards, 'assets/result-v7/icons/icon-manh-806cb26a.webp');
  assert.equal(REWARD_ICONS.stamina, RESOURCE_ICONS.stamina);
  assert.notEqual(RESOURCE_ICONS.stamina, RESOURCE_ICONS.hoat);
  assert.notEqual(RESOURCE_ICONS.tinh, REWARD_ICONS.mastery);
  for (const src of Object.values(REWARD_ICONS)) assert.ok(existsSync(new URL(src, root)), `missing ${src}`);
  // The economy glyph carries baked "300" / "Hạn mua 1/1" text and must not be
  // used as a reward tile icon.
  assert.ok(!Object.values(REWARD_ICONS).some(src => src.includes('meta/economy/icon-gems')));
  assert.equal(REWARD_ICONS.gems, RESOURCE_ICONS.gems);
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

test('AFK chest chips and receipt represent the real grant keys, not mastery or stamina', () => {
  for (const file of ['src/ui/campaign-scene.js', 'src/ui/folded/afk-chest-runtime-v1-body.html']) {
    const src = read(file);
    const rows = src.slice(src.indexOf('const sceneRewards = ['), src.indexOf('const sceneDock = ['));
    assert.ok(rows.includes(`['gold', 'Vàng', '${RESOURCE_ICONS.gold}']`), `${file} gold chip`);
    assert.ok(rows.includes(`['tinh', 'Tinh Lực', '${RESOURCE_ICONS.tinh}']`), `${file} tinh chip`);
    assert.ok(rows.includes(`['hoat', 'Hoạt Lực', '${RESOURCE_ICONS.hoat}']`), `${file} hoat chip`);
    assert.doesNotMatch(rows, /Tinh thông|icon-tinh-thong|resource-energy/);
    assert.ok(src.includes(`src="${RESOURCE_ICONS.gems}" alt="Ngọc"`), `${file} gems wallet`);
    assert.match(src, /sceneRewards\.filter\(\(\[key\]\) => outcome\.reward\[key\] > 0\)/);
  }
  for (const file of ['src/ui/campaign-scene.css', 'src/ui/folded/afk-chest-runtime-v1-head.html'])
    assert.match(read(file), /\.cs-rewards img\{width:30px;height:30px;object-fit:contain/);
});

test('Túi and Bách Bảo Rương agree on base assets; result gold cannot swap artwork by label', () => {
  for (const file of ['src/ui/folded/bag-hall-v1-body.html', 'src/ui/folded/bach-bao-ruong-v1-body.html']) {
    const src = read(file);
    for (const key of ['gold', 'gems', 'tinh', 'hoat', 'so']) {
      assert.ok(existsSync(new URL(RESOURCE_ICONS[key], root)), `missing ${RESOURCE_ICONS[key]}`);
      assert.ok(src.includes(`${key}: '${RESOURCE_ICONS[key]}'`), `${file} ${key}`);
    }
  }
  assert.ok(read('src/ui/folded/bach-bao-ruong-v1-body.html').includes('src="${ART.gems}" alt="Ngọc"'));
  for (const file of ['src/ui/folded/shop-3d-v1-body.html', 'src/ui/folded/index-concepts-body.html'])
    assert.ok(read(file).includes(RESOURCE_ICONS.gems), `${file} gems`);
  const result = read('src/ui/folded/result-v7-body.html');
  assert.ok(result.includes(`gold:"${RESOURCE_ICONS.gold}"`));
  assert.ok(result.includes(`gems:"${RESOURCE_ICONS.gems}"`));
  assert.doesNotMatch(result, /goldStage/);
  assert.ok(result.includes(REWARD_ICONS.mastery));
});

test('Hub, both shops, Jobs and Mail load the canonical Ngọc art at its own cache path', () => {
  for (const name of [
    'src/ui/folded/hub-responsive-visibility-v1-head.html', 'src/ui/folded/shop-runtime-v1-body.html',
    'src/ui/folded/shop-3d-v1-body.html', 'src/ui/folded/jobs-hall-v1-body.html', 'src/ui/folded/mail-hall-v1-body.html'
  ]) {
    const src = read(name);
    assert.ok(src.includes(RESOURCE_ICONS.gems), name);
    assert.doesNotMatch(src, /resource-gem-imagen\.(?:png|webp)/, name);
  }
  const mail = read('src/ui/folded/mail-hall-v1-body.html');
  assert.match(mail, /rw\.tinh\b[^\n]+label: 'Tinh Lực'/);
  assert.match(mail, /rw\.hoat\b[^\n]+label: 'Hoạt Lực'/);
});
