import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-qa-inspector-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/combat-qa-inspector-v1.mjs', root), 'utf8');
const battle = await readFile(new URL('battle.html', root), 'utf8');

test('Combat QA Inspector contract is read-only and surfaces lifecycle/domain violations', () => {
  assert.equal(contract.schema, 'hon-viet-combat-qa-inspector/v1');
  assert.deepEqual(contract.sections, ['session', 'initiative', 'decisions', 'events', 'report', 'violations']);
  assert.equal(contract.readOnly, true);
});

test('RED: QA inspector runtime surface is wired to battle domain APIs', () => {
  assert.match(adapter, /HonVietCombatQAInspectorV1/);
  assert.match(adapter, /data-hv-combat-qa-inspector/);
  assert.match(adapter, /SessionProjection/);
  assert.match(adapter, /violations/);
  assert.match(adapter, /box\.id='battleDebug'/);
  assert.match(battle, /turnOrder/);
});
