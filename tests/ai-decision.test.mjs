import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeAiDecision } from '../src/combat-domain/ai-decision.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/ai-decision-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/ai-decision-adapter-v1.mjs', root), 'utf8');
const battle = await readFile(new URL('battle.html', root), 'utf8');

test('AI decision contract captures policy output without owning execution', () => {
  assert.equal(contract.schema, 'hon-viet-ai-decision/v1');
  assert.deepEqual(contract.fields, ['battleId', 'round', 'action', 'actorId', 'targetId', 'reason', 'energy', 'priority']);
  assert.equal(contract.ownership.execution, 'legacy-runtime');
});

test('AI decision normalizer produces a safe immutable snapshot', () => {
  const decision = normalizeAiDecision({ battleId: 'b1', round: 2, action: 'ultimate', actorId: 'hero', targetId: 'foe', reason: 'ultimate-ready', energy: 60, priority: 'weakest' });
  assert.equal(decision.schema, 'hon-viet-ai-decision/v1');
  assert.equal(Object.isFrozen(decision), true);
  assert.equal(decision.action, 'ultimate');
});

test('runtime adapter is wired to the AI intent call site without changing battle execution', () => {
  assert.match(adapter, /HonVietAiDecisionV1/);
  assert.equal(contract.eventType, 'ai_decision');
  assert.match(battle, /selectAiIntent/);
});

test('RED: AI intent call-site hook emits the decision snapshot after legacy intent selection', () => {
  assert.match(adapter, /data-hv-ai-intent-hook/);
  assert.match(adapter, /honviet:ai-decision/);
  assert.match(adapter, /decideAi/);
  assert.match(adapter, /actionCount/);
});
