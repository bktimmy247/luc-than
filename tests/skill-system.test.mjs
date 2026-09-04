import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSkillSystem, validateSkillDefinition } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/skill-system-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/skill-system-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');
const paths = [
  'assets/characters/dinh-loi/skill1/skill.json',
  'assets/characters/luc-anh/ultimate/skill.json',
  'assets/characters/thay-mo/basic/skill.json',
];
const skills = await Promise.all(paths.map((path) => readFile(new URL(path, root), 'utf8').then(JSON.parse)));

test('SkillSystem contract separates content, targeting and legacy execution ownership', () => {
  assert.equal(contract.schema, 'hon-viet-skill-system/v1');
  assert.deepEqual(contract.planEvents, ['cast', 'release', 'impact', 'status', 'sfx']);
  assert.equal(contract.ownership.targetResolution, 'TargetSelector');
  assert.equal(contract.ownership.combatExecution, 'legacy-adapter');
  assert.equal(contract.ownership.damageMath, 'legacy-runtime');
});

test('SkillSystem resolves hero/kind aliases and builds a generic action plan', () => {
  const system = createSkillSystem(skills);
  const skill = system.get('dinh-loi', 'skill1');
  assert.equal(skill.id, 'dinh-loi.skill1');
  const plan = system.resolveActionPlan({ heroId: 'dinh-loi', kind: 'skill1', actorId: 'dinh-loi', targetIds: ['thay-mo'] });
  assert.equal(plan.valid, true);
  assert.equal(plan.plan.skillId, 'dinh-loi.skill1');
  assert.deepEqual(plan.plan.events.map((event) => event.part), ['cast', 'wave', 'impact', 'shield']);
  assert.deepEqual(plan.plan.targetIds, ['thay-mo']);
});

test('SkillSystem supports AOE ultimate and ranged basic manifests', () => {
  const system = createSkillSystem(skills);
  assert.equal(system.get('luc-anh', 'ultimate').targeting.type, 'allEnemies');
  assert.equal(system.get('thay-mo', 'basic').movement.stationary, true);
  assert.equal(system.listAll().length, 3);
});

test('invalid skill definitions are rejected instead of silently normalized', () => {
  const result = validateSkillDefinition({ id: 'broken' });
  assert.equal(result.valid, false);
  assert.ok(result.issues.includes('invalid-schema'));
  assert.ok(result.issues.includes('missing-parts'));
  assert.throws(() => createSkillSystem([{ id: 'broken' }]), /SkillSystem/);
});

test('SkillSystem adapter is build-wired and leaves campaign flow intact', () => {
  assert.match(adapter, /window\.HonVietSkillSystemV1/);
  assert.match(adapter, /resolveActionPlan/);
  assert.match(build, /skill-system-adapter-v1\.mjs/);
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
