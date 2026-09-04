import { applyStatus } from './status-system.mjs';

const TYPES = new Set(['damage', 'heal', 'status', 'death']);
const clone = (value) => JSON.parse(JSON.stringify(value));

export function validateCombatResult(result) {
  const issues = [];
  if (!TYPES.has(result?.type)) issues.push('invalid-type');
  if (!result?.targetId) issues.push('missing-target');
  if (['damage', 'heal'].includes(result?.type) && !Number.isFinite(Number(result.amount))) issues.push('invalid-amount');
  if (result?.type === 'status' && !result.status?.type) issues.push('missing-status');
  return { valid: issues.length === 0, issues };
}

export function normalizeCombatResult(result, { actionId = null, index = 0 } = {}) {
  const validation = validateCombatResult(result);
  if (!validation.valid) throw new Error(`CombatResult: ${validation.issues.join(', ')}`);
  return { schema: 'hon-viet-combat-result/v1', actionId, index, ...clone(result), amount: Number(result.amount) || 0 };
}

export function applyCombatResult(fighter, result) {
  if (!fighter || !result) return fighter;
  const next = clone(fighter);
  if (result.type === 'damage') next.hp = Math.max(0, Number(next.hp) - Math.max(0, Number(result.amount) || 0));
  if (result.type === 'heal') next.hp = Math.min(Number(next.hpMax ?? next.maxHp ?? next.hp), Number(next.hp) + Math.max(0, Number(result.amount) || 0));
  if (result.type === 'status') return applyStatus(next, result.status);
  if (result.type === 'death') { next.hp = 0; next.dead = true; }
  if (next.hp <= 0) next.dead = true;
  return next;
}

export function reduceCombatResults(teams, results = []) {
  const nextTeams = clone(teams);
  const applied = [], unknownTargets = [], defeatedIds = [];
  const totals = { damage: 0, healing: 0 };
  for (const raw of results) {
    const result = normalizeCombatResult(raw, { actionId: raw.actionId, index: raw.index ?? applied.length });
    const all = [...nextTeams.allies, ...nextTeams.enemies];
    const target = all.find((fighter) => fighter.id === result.targetId);
    if (!target) { unknownTargets.push(result.targetId); continue; }
    const beforeHp = Number(target.hp);
    const updated = applyCombatResult(target, result);
    const list = target.team === 'ally' ? nextTeams.allies : nextTeams.enemies;
    const index = list.findIndex((fighter) => fighter.id === target.id);
    list[index] = updated;
    if (result.type === 'damage') totals.damage += result.amount;
    if (result.type === 'heal') totals.healing += Math.max(0, Number(updated.hp) - beforeHp);
    if (!target.dead && updated.dead) defeatedIds.push(target.id);
    applied.push(result);
  }
  return { teams: nextTeams, applied, unknownTargets, defeatedIds, totals };
}

export function outcomeFromTeams(teams) {
  const alliesAlive = teams.allies.some((fighter) => Number(fighter.hp) > 0 && !fighter.dead);
  const enemiesAlive = teams.enemies.some((fighter) => Number(fighter.hp) > 0 && !fighter.dead);
  if (!enemiesAlive) return { type: 'victory', reason: 'enemies_defeated' };
  if (!alliesAlive) return { type: 'defeat', reason: 'allies_defeated' };
  return null;
}
