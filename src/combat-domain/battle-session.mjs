import { addStatus } from './status-system.mjs';
import { armCooldown, cooldownReady } from './cooldown-system.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createBattleSession({ battleId, allies = [], enemies = [], mode = 'campaign', maxRounds = 15 } = {}) {
  if (!battleId) throw new Error('BattleSession requires battleId');
  return {
    schema: 'hon-viet-battle-session/v1', battleId, mode, maxRounds,
    phase: 'session', round: 0, move: 0, action: 0,
    teams: { allies: clone(allies), enemies: clone(enemies) },
    pending: null, results: [], outcome: null,
    replay: { schema: 'hon-viet-replay/v1', events: [] }, cooldowns: {},
  };
}

export function beginRound(session, round = session.round + 1) {
  if (session.outcome) return session;
  if (round > session.maxRounds) return { ...session, phase: 'result', outcome: { type: 'draw', reason: 'round_limit' } };
  return { ...session, phase: 'round', round, move: 0, pending: null };
}

export function beginMove(session, actorId) {
  if (session.phase !== 'round' && session.phase !== 'move') throw new Error('Move must begin inside a round');
  if (!findFighter(session, actorId)) throw new Error(`Unknown fighter: ${actorId}`);
  return { ...session, phase: 'move', move: session.move + 1, pending: { actorId, actionId: null, kind: null, targetIds: [] } };
}

export function beginAction(session, { actionId, kind = 'basic', skillId = null, targetIds = [], cooldownKey = null, cooldownActions = 0 } = {}) {
  if (session.phase !== 'move') throw new Error('Action must begin inside a move');
  const actorId = session.pending?.actorId;
  if (!actorId || !actionId) throw new Error('Action requires actorId and actionId');
  if (cooldownKey && !cooldownReady(session.cooldowns, cooldownKey, session.action)) return { ...session, error: 'cooldown' };
  const next = { ...session, phase: 'action', action: session.action + 1, pending: { ...session.pending, actionId, kind, skillId, targetIds } };
  return cooldownKey ? { ...next, cooldowns: armCooldown(session.cooldowns, cooldownKey, session.action, cooldownActions) } : next;
}

export function commitAction(session, { results = [], events = [], nextPhase = 'round' } = {}) {
  if (session.phase !== 'action') throw new Error('Cannot commit outside an action');
  const normalized = results.map((result, index) => ({
    schema: 'hon-viet-combat-result/v1', index, actionId: session.pending.actionId,
    ...clone(result),
  }));
  let next = { ...session, phase: nextPhase, pending: null, results: [...session.results, ...normalized], teams: applyResults(session.teams, normalized) };
  next = recordReplay(next, { type: 'action', actionId: normalized[0]?.actionId || null, actorId: session.pending.actorId, kind: session.pending.kind, results: normalized });
  return evaluateOutcome(next);
}

export function recordReplay(session, event) {
  const seq = session.replay.events.length + 1;
  return { ...session, replay: { ...session.replay, events: [...session.replay.events, { seq, round: session.round, move: session.move, action: session.action, ...clone(event) }] } };
}

export function findFighter(session, fighterId) {
  return [...session.teams.allies, ...session.teams.enemies].find((fighter) => fighter.id === fighterId) || null;
}

function applyResults(teams, results) {
  const next = clone(teams);
  for (const result of results) {
    const all = [...next.allies, ...next.enemies];
    const fighter = all.find((item) => item.id === result.targetId);
    if (!fighter) continue;
    if (result.type === 'damage') fighter.hp = Math.max(0, Number(fighter.hp) - Math.max(0, Number(result.amount) || 0));
    if (result.type === 'heal') fighter.hp = Math.min(Number(fighter.hpMax ?? fighter.maxHp ?? fighter.hp), Number(fighter.hp) + Math.max(0, Number(result.amount) || 0));
    if (result.type === 'status') Object.assign(fighter, addStatus(fighter, result.status));
    if (fighter.hp <= 0) fighter.dead = true;
  }
  return next;
}

function evaluateOutcome(session) {
  const alliesAlive = session.teams.allies.some((fighter) => Number(fighter.hp) > 0 && !fighter.dead);
  const enemiesAlive = session.teams.enemies.some((fighter) => Number(fighter.hp) > 0 && !fighter.dead);
  if (!enemiesAlive) return { ...session, phase: 'result', outcome: { type: 'victory', reason: 'enemies_defeated' } };
  if (!alliesAlive) return { ...session, phase: 'result', outcome: { type: 'defeat', reason: 'allies_defeated' } };
  if (session.round >= session.maxRounds) return { ...session, phase: 'result', outcome: { type: 'draw', reason: 'round_limit' } };
  return session;
}
