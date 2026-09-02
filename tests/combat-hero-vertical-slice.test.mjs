import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-hero-vertical-slice-v1.json', root), 'utf8'));
const battle = await readFile(new URL('battle.html', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const patch = await readFile(new URL('scripts/combat-hero-vertical-slice-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const skill = JSON.parse(await readFile(new URL('assets/characters/dinh-loi/skill1/skill.json', root), 'utf8'));

 test('Combat + Hero contract describes one complete Dinh Loi skill timeline', () => {
  assert.equal(contract.schema, 'hon-viet-combat-hero-vslice/v1');
  assert.equal(contract.heroId, 'dinh-loi');
  assert.equal(contract.skillId, 'dinh-loi.skill1');
  assert.deepEqual(contract.timeline.map((x) => x.event), ['cast', 'release', 'impact', 'status', 'sfx']);
  assert.equal(contract.runtime.logicOwner, 'runtime');
});

test('the authored skill has the visual parts and shield effect required by the contract', () => {
  assert.equal(skill.schema, 'hon-viet-skill/v1');
  assert.equal(skill.kind, 'talent');
  assert.deepEqual(Object.keys(skill.parts), ['cast', 'wave', 'impact', 'shield']);
  assert.equal(skill.targeting.type, 'lowestHealthAlly');
  assert.equal(skill.effect.counterReady, true);
  assert.equal(skill.runtime.preserveAllFrames, true);
});

test('Hero progression action is exposed through the existing hero detail runtime', () => {
  assert.match(index, /function renderHeroDetail\(id\)/);
  assert.match(index, /function levelUpHero\(id\)/);
  assert.match(index, /id="lvBtn"/);
  assert.match(index, /id="awBtn"/);
  assert.match(contract.progression.actions.join(','), /levelUp/);
});

test('the vertical-slice patch embeds the contract and adds a visible skill timeline panel', () => {
  assert.match(patch, /combat-hero-vertical-slice-v1\.json/);
  assert.match(patch, /window\.__HV_COMBAT_HERO_V1/);
  assert.match(patch, /hv-combat-hero-vslice/);
  assert.match(patch, /skillTimeline/);
  assert.match(build, /skill-atlas-registry-v1/);
  assert.match(index, /heroDetailScreen/);
});
