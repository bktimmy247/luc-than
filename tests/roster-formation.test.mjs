import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assignFormationSlot, createBattleTeams, formationSnapshot, normalizeFormation, rosterSnapshot, unlockHero, validateFormation, validateRoster, normalizeRoster, ownedHeroIds } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const rosterContract = JSON.parse(await readFile(new URL('content/roster-state-v1.json', root), 'utf8'));
const formationContract = JSON.parse(await readFile(new URL('content/formation-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/roster-formation-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const roster = normalizeRoster({
  heroA: { owned: true, level: 40, stars: 8 },
  heroB: { owned: false, level: 0, stars: 0 },
  heroC: { owned: true, level: 3, stars: 2 },
});

test('RosterState normalizes owned identity and progression bounds', () => {
  assert.equal(roster.schema, 'hon-viet-roster-state/v1');
  assert.deepEqual(ownedHeroIds(roster), ['heroA', 'heroC']);
  assert.equal(roster.heroes.heroA.level, 30);
  assert.equal(roster.heroes.heroA.stars, 6);
  assert.equal(validateRoster(roster).valid, true);
  assert.deepEqual(rosterSnapshot(roster).owned, ['heroA', 'heroC']);
  assert.equal(rosterContract.requiredHeroFields.includes('heroId'), true);
});

test('RosterState unlock is immutable and rejects unknown/already-owned heroes', () => {
  const unlocked = unlockHero(roster, 'heroB');
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.roster.heroes.heroB.owned, true);
  assert.equal(roster.heroes.heroB.owned, false);
  assert.equal(unlockHero(roster, 'missing').reason, 'unknown-hero');
  assert.equal(unlockHero(roster, 'heroA').reason, 'already-owned');
});

test('Formation normalizes row/slot, owned heroes and duplicate identities', () => {
  const formation = normalizeFormation([
    { id: 'heroA', row: 'front' },
    { id: 'heroC', row: 'back' },
    { id: 'heroA', row: 'back' },
    { id: 'heroB', row: 'front' },
  ], roster);
  assert.equal(formation.schema, 'hon-viet-formation/v1');
  assert.deepEqual(formation.members, [{ heroId: 'heroA', slot: 0, row: 'front' }, { heroId: 'heroC', slot: 3, row: 'back' }]);
  assert.equal(validateFormation(formation, roster).valid, true);
  assert.equal(formationContract.maxSize, 6);
});

test('Formation validates conflicts and supports deterministic slot replacement', () => {
  const invalid = { members: [{ heroId: 'heroA', slot: 0 }, { heroId: 'heroA', slot: 0 }, { heroId: 'heroB', slot: 6 }] };
  const issues = validateFormation(invalid, roster).issues;
  assert.ok(issues.includes('duplicate-hero'));
  assert.ok(issues.includes('duplicate-slot'));
  assert.ok(issues.includes('invalid-slot'));
  const base = normalizeFormation([{ id: 'heroA', slot: 0 }, { id: 'heroC', slot: 3 }], roster);
  const moved = assignFormationSlot(base, 'heroC', 1, roster);
  assert.equal(moved.ok, true);
  assert.equal(moved.formation.members.find((member) => member.heroId === 'heroC').slot, 1);
  assert.equal(formationSnapshot(moved.formation).size, 2);
});

test('Roster and Formation adapters are build-wired without changing campaign', () => {
  assert.match(adapter, /HonVietRosterFormationV1/);
  assert.match(adapter, /normalizeFormation/);
  assert.match(build, /roster-formation-adapter-v1\.mjs/);
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
