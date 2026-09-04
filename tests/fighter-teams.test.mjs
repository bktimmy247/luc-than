import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createBattleTeams, findTeamFighter, livingTeam, normalizeFighterState, teamSummary, validateBattleTeams } from '../src/combat-domain/index.mjs';
import { createBattleSession } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const fighterContract = JSON.parse(await readFile(new URL('content/fighter-state-v1.json', root), 'utf8'));
const teamContract = JSON.parse(await readFile(new URL('content/battle-teams-v1.json', root), 'utf8'));
const campaign = await readFile(new URL('index.html', root), 'utf8');

const six = (team, prefix) => Array.from({ length: 6 }, (_, slot) => ({ id: `${prefix}-${slot}`, team, slot, hp: 100, hpMax: 100, statuses: [] }));

test('FighterState contract normalizes team, HP/death, status and cooldown state', () => {
  const fighter = normalizeFighterState({ id: 'hero', team: 'player', hp: 140, hpMax: 100, energy: -2 });
  assert.equal(fighter.schema, 'hon-viet-fighter-state/v1');
  assert.equal(fighter.team, 'ally');
  assert.equal(fighter.hp, 100);
  assert.equal(fighter.dead, false);
  assert.deepEqual(fighter.statuses, []);
  assert.deepEqual(fighter.cooldowns, {});
  assert.deepEqual(fighterContract.teamValues, ['ally', 'enemy']);
});

test('BattleTeams creates six-versus-six normalized team state', () => {
  const teams = createBattleTeams({ allies: six('ally', 'hero'), enemies: six('enemy', 'foe') });
  assert.equal(teams.schema, 'hon-viet-battle-teams/v1');
  assert.equal(teams.allies.length, 6);
  assert.equal(teams.enemies.length, 6);
  assert.equal(findTeamFighter(teams, 'hero-2').team, 'ally');
  assert.equal(livingTeam(teams, 'enemies').length, 6);
  assert.deepEqual(teamSummary(teams, 'allies'), { team: 'allies', total: 6, alive: 6, defeated: 0 });
  assert.equal(teamContract.maxTeamSize, 6);
});

test('BattleTeams rejects empty, oversized and duplicate rosters', () => {
  assert.equal(validateBattleTeams({ allies: [], enemies: six('enemy', 'foe') }).valid, false);
  assert.ok(validateBattleTeams({ allies: [...six('ally', 'hero'), { id: 'hero-6', team: 'ally' }], enemies: six('enemy', 'foe') }).issues.includes('allies-over-cap'));
  assert.ok(validateBattleTeams({ allies: [{ id: 'same', team: 'ally' }], enemies: [{ id: 'same', team: 'enemy' }] }).issues.includes('duplicate-fighter-id'));
});

test('BattleSession owns normalized BattleTeams without altering campaign semantics', () => {
  const session = createBattleSession({ battleId: 'teams-session', allies: [{ id: 'hero', team: 'player', hp: 40, hpMax: 100 }], enemies: [{ id: 'foe', team: 'enemy', hp: 40, hpMax: 100 }] });
  assert.equal(session.teams.schema, 'hon-viet-battle-teams/v1');
  assert.equal(session.teams.allies[0].team, 'ally');
  assert.equal(session.teams.enemies[0].team, 'enemy');
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
