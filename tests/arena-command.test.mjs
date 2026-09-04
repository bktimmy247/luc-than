import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createArenaCommandBus, createArenaMatchCommand, validateArenaMatch } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/arena-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/arena-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const team = Array.from({ length: 6 }, (_, i) => ({ id: `hero-${i}`, row: i < 3 ? 'front' : 'back' }));
const context = { stamina: 10, ownedHeroIds: team.map((hero) => hero.id) };

test('ArenaMatch contract separates preflight from battle/rank settlement', () => {
  assert.equal(contract.schema, 'hon-viet-arena-command/v1');
  assert.equal(contract.command, 'ArenaMatch');
  assert.deepEqual(contract.modes, ['arena', 'season']);
  assert.equal(contract.ownership.battleExecution, 'legacy-runtime');
  assert.equal(contract.ownership.rankSettlement, 'legacy-runtime');
});

test('valid ArenaMatch is accepted with opaque opponent and 6v6 team', () => {
  const bus = createArenaCommandBus();
  const result = bus.dispatch(createArenaMatchCommand({ commandId: 'arena-1', mode: 'arena', opponentId: 'rival-1', staminaCost: 5, team }), context);
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'ArenaMatchAccepted');
  assert.equal(result.event.team.length, 6);
});

test('ArenaMatch rejects invalid mode/opponent/team/stamina', () => {
  const command = createArenaMatchCommand({ commandId: 'arena-2', mode: 'arena', opponentId: 'rival-1', staminaCost: 5, team });
  assert.equal(validateArenaMatch({ ...command, mode: 'guild' }, context).reason, 'invalid-mode');
  assert.equal(validateArenaMatch({ ...command, opponentId: '' }, context).reason, 'missing-opponent');
  assert.equal(validateArenaMatch({ ...command, team: team.slice(0, 5) }, context).reason, 'invalid-team');
  assert.equal(validateArenaMatch({ ...command, team: [...team, { id: 'hero-0' }] }, context).reason, 'invalid-team');
  assert.equal(validateArenaMatch(command, { ...context, stamina: 4 }).reason, 'insufficient-stamina');
});

test('ArenaMatch command dedupes without changing team/stamina context', () => {
  const bus = createArenaCommandBus();
  const command = createArenaMatchCommand({ commandId: 'arena-dup', mode: 'season', opponentId: 'rival-2', staminaCost: 5, team });
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.equal(context.stamina, 10);
});

test('Arena adapter hooks startArena before legacy stamina/battle start', () => {
  assert.match(adapter, /HonVietArenaCommandV1/);
  assert.match(adapter, /data-hv-arena-command/);
  assert.match(adapter, /honviet:arena-match-request/);
  assert.match(index, /spendStamina\(ARENA\.cost\)/);
  assert.match(build, /arena-command-adapter-v1\.mjs/);
  assert.match(index, /function startArena\(i\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
