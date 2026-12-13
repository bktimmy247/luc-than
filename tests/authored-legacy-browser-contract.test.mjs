import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const battle = readFileSync(new URL('./fixtures/battle-pre-splus.html', import.meta.url), 'utf8');
const qa = readFileSync(new URL('../scripts/qa-authored-legacy-browser.mjs', import.meta.url), 'utf8');
const linhTiming = readFileSync(new URL('../scripts/linh-dong-timing-main-v1.mjs', import.meta.url), 'utf8');

test('legacy authored QA exposes deterministic Lục Ảnh actions and real Đình Lôi asset enumeration', () => {
  assert.ok(battle.includes('qaForceLucAnhAction: async(action="basic")'));
  assert.ok(battle.includes('getLucAnhAuthoredAssets'));
  assert.ok(battle.includes('Object.keys(DINH_LOI_ASSET_NAMES)'));
  assert.ok(!battle.includes('getDinhLoiAssets:()=>Object.fromEntries(Object.entries(DINH_LOI_IMAGES)'));
});

test('legacy authored browser QA covers Basic Skill Ultimate for all three authored heroes', () => {
  for (const hero of ['luc-anh','dinh-loi','ong-pho']) assert.ok(qa.includes(`key: '${hero}'`), hero);
  // 16947b94: Đình Lôi has no separate skill, so actions come from each hero's actionAssets.
  assert.ok(qa.includes('for (const action of Object.keys(spec.actionAssets))'));
  assert.ok(qa.includes("skill: ['idle','skill1','skill1Vfx']"));
  assert.ok(qa.includes("skill: ['idle','skill1']"));
  assert.ok(qa.includes("e.type==='marker:impact'"));
  assert.ok(qa.includes("e.type==='action:complete'"));
  assert.ok(qa.includes('Math.hypot(row.after.x-row.after.baseX,row.after.y-row.after.baseY)<=2'));
});

test('legacy authored browser QA requires action-scoped assets and both desktop/mobile viewports', () => {
  // 16947b94 retired Đình Lôi's skill1Wave/skill1Impact; skill1Shield is now granted by his basic.
  for (const asset of ['basicProjectile','basicImpact','skill1Vfx','ultimateVfx','skill1Shield','ultimateImpact']) {
    assert.ok(qa.includes(asset), asset);
  }
  assert.ok(qa.includes('actionAssets: {'));
  assert.ok(qa.includes('row.requiredAssets = spec.actionAssets[action]'));
  assert.ok(qa.includes('row.assetReady = row.requiredAssets.every'));
  assert.ok(qa.includes('action-scoped leases'));
  assert.ok(!qa.includes('const a=${spec.assets}'));
  assert.ok(qa.includes("['desktop',1280,800,1]"));
  assert.ok(qa.includes("['mobile',390,844,2]"));
  assert.ok(qa.includes("assetHttpErrors.length===0"));
  assert.ok(qa.includes("networkFailures.length===0"));
});


test('Linh Đồng build patch preserves the shared Phase-1 impact marker', () => {
  assert.ok(linhTiming.includes("if(resolveAtImpact){phase1Trace?.marker('impact'"));
  assert.ok(linhTiming.includes('resolveAction(actor, action, target, phase1ActionId);'));
});

test('legacy authored browser QA proves gameplay effect resolution, not trace markers alone', () => {
  // 16947b94: damage is proven on effective HP (hp+shield) and Đình Lôi guards on exact max() shield + guard status.
  assert.ok(qa.includes("row.effectResolved = row.enemyEffectiveHpAfter < row.enemyEffectiveHpBefore"));
  assert.ok(qa.includes("row.effectResolved = row.recipients.every(r=>r.guard && r.shieldAfter===r.expectedShield)"));
  assert.ok(qa.includes("row.effectResolved &&"));
});
