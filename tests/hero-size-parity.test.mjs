// Owner rule 2026-12-01: Hỏa Tinh Lân's idle body is the battle-size standard. Every active
// hero must draw the same body height in battle at the same depth, in every state.
//
// The battle painters multiply the declared idle body by 0.74 (desktop base) x 310/ref
// (HERO_VISUAL_SCALE) x depth, so the registered reference must stay equal to the pack's
// measured idle body — otherwise the hero silently shrinks or grows. Action clips must carry
// the calibration that brings them back to idle size.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BATTLE_HERO_BODY_HEIGHT, createHeroPresentationRegistry } from '../src/render/hero-presentation.mjs';
import { loadHeroPresentations } from '../scripts/hero-presentation-registry.mjs';

const registry = loadHeroPresentations();
const BASE = 0.74;
const ROW2 = 0.83 + (520 - 290) / 1500;

function drawnIdle(profile) {
  const scale = BATTLE_HERO_BODY_HEIGHT / profile.referenceBodyHeight * (profile.battleScale ?? 1);
  return profile.referenceBodyHeight * scale * BASE * ROW2;
}

test('every registered hero draws the same idle body height as Hỏa Tinh Lân', () => {
  const anchor = registry.profiles['hero_splus_hoa_tinh_lan'];
  assert.ok(anchor, 'Hỏa Tinh Lân must stay registered');
  assert.equal(anchor.referenceBodyHeight, 171, 'the standard is Hỏa Tinh Lân 171px idle body');
  const target = drawnIdle(anchor);
  // Owner decision 2026-12-01: Bạch Hổ Sát Thần's +15% stature is retired, so there is no
  // exception any more. Tích Đạo keeps its 0.98 calibration (tests/hero-body-standard.test.mjs,
  // 200/0.98 local body), which lands inside the 2.5% tolerance — invisible at battle scale.
  for (const profile of Object.values(registry.profiles)) {
    const height = drawnIdle(profile);
    assert.ok(Math.abs(height / target - 1) <= 0.025,
      `${profile.heroId}: idle ${height.toFixed(1)}px vs standard ${target.toFixed(1)}px`);
  }
});

test('authored idle bodies still match the pack measurement (ref == runtime-meta idle body)', () => {
  let checked = 0;
  for (const profile of Object.values(registry.profiles)) {
    const slug = (profile.aliases.find(a => a.includes('-')) ||
      profile.heroId.replace(/^hero_splus_/, '').replace(/_/g, '-')).toLowerCase();
    const metaPath = join('assets/characters', slug, 'runtime-meta.json');
    if (!slug || !existsSync(metaPath)) continue;
    if (profile.registration !== 'source-body') continue; // pre-registered painters own their dest box
    const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
    const idle = meta.clips?.idle;
    if (!idle?.body) continue;
    assert.ok(Math.abs(idle.body - profile.referenceBodyHeight) <= 1,
      `${slug}: pack idle body ${idle.body} != referenceBodyHeight ${profile.referenceBodyHeight}`);
    checked += 1;
  }
  assert.ok(checked >= 55, `checked ${checked} authored heroes`);
});

// The 2026-12-01 pass re-measured every state against its own idle (idle-measure-raw.json) and
// corrected the clips that drew a body more than 10% off. These values are the contract.
const CLIP_CALIBRATION = {
  'bach-ho-sat-than:run': 1.062,
  'bach-ho-sat-than:basic': 1.066,
  'bach-ho-sat-than:hit': 1.087,
  'lang-nguyet:ultimate': 1.408,
  'hoa-nghiet-nu:hit': 0.885,
  'kim-o-chien-than:run': 1.186,
  'kim-o-chien-than:basic': 1.124,
  'lang-chan:run': 1.117,
  'lang-chan:basic': 1.212,
  'lang-nguyet:run': 1.172,
  'thiet-hac-dao-nhan:run': 0.801,
  'tho-a:run': 1.131,
  'tho-a:basic': 1.117
};

test('action clips keep their measured idle-parity calibration', () => {
  for (const [key, expected] of Object.entries(CLIP_CALIBRATION)) {
    const [slug, clip] = key.split(':');
    const meta = JSON.parse(readFileSync(join('assets/characters', slug, 'runtime-meta.json'), 'utf8'));
    assert.equal(meta.clips[clip].scaleFix, expected, `${slug} ${clip} scaleFix drifted`);
  }
});

test('source-body clips keep their idle-parity bodyHeight (Tích Đạo)', () => {
  const pres = JSON.parse(readFileSync('assets/characters/tich-dao/presentation.json', 'utf8'));
  assert.equal(pres.clips.idle.bodyHeight, 200);
  for (const [clip, expected] of Object.entries({ run: 145.4, basic: 172.4, ultimate: 172.4, hit: 177.6 })) {
    assert.equal(pres.clips[clip].bodyHeight, expected, `tich-dao ${clip} bodyHeight drifted`);
    assert.ok(pres.clips[clip].bodyHeight < pres.clips.idle.bodyHeight,
      `tich-dao ${clip} must be enlarged back to idle size`);
  }
});

test('every registered profile survives the contract validator unchanged', () => {
  const one = createHeroPresentationRegistry(Object.values(registry.profiles));
  assert.equal(Object.keys(one.profiles).length, Object.keys(registry.profiles).length);
});
