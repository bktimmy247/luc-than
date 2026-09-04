import { armCooldown, cooldownReady } from './cooldown-system.mjs';
import { normalizeCombatResult, outcomeFromTeams, reduceCombatResults } from './combat-result.mjs';
import { createBattleTeams, findTeamFighter } from './battle-teams.mjs';
import { createRoundManager, beginManagedRound } from './round-manager.mjs';
import { completeActionContext, createActionContext, createMoveContext } from './combat-context.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createBattleSession({ battleId, allies = [], enemies = [], mode = 'campaign', maxRounds = 15 } = {}) {
  if (!battleId) throw new Error('BattleSession requires battleId');
  return {
    schema: 'hon-viet-battle-session/v1', battleId, mode, maxRounds,
    phase: 'session', round: 0, move: 0, action: 0, roundManager: createRoundManager({ maxRounds }),
    teams: createBattleTeams({ allies, enemies }),
    pending: null, results: [], outcome: null,
    replay: { schema: 'hon-viet-replay/v1', events: [] }, cooldowns: {},
  };
}

export function beginRound(session, round = session.round + 1) {
  if (session.outcome) return session;
  const roundManager = beginManagedRound(session.roundManager, round);
  if (roundManager.ended) return { ...session, phase: 'result', roundManager, outcome: roundManager.outcome };
  return { ...session, phase: 'round', round: roundManager.round, move: 0, pending: null, roundManager };
}

export function beginMove(session, actorId) {
  if (session.phase !== 'round' && session.phase !== 'move') throw new Error('Move must begin inside a round');
  if (!findFighter(session, actorId)) throw new Error(`Unknown fighter: ${actorId}`);
  const move = session.move + 1;
  const moveContext = createMoveContext({ battleId: session.battleId, round: session.round, move, actorId });
  return { ...session, phase: 'move', move, pending: { ...moveContext, actionId: null, kind: null, targetIds: [] } };
}

export function beginAction(session, { actionId, kind = 'basic', skillId = null, targetIds = [], cooldownKey = null, cooldownActions = 0 } = {}) {
  if (session.phase !== 'move') throw new Error('Action must begin inside a move');
  const actorId = session.pending?.actorId;
  if (!actorId || !actionId) throw new Error('Action requires actorId and actionId');
  if (cooldownKey && !cooldownReady(session.cooldowns, cooldownKey, session.action)) return { ...session, error: 'cooldown' };
  const actionIndex = session.action + 1;
  const actionContext = createActionContext(session.pending, { actionIndex, actionId, action: kind, kind, skillId, targetIds });
  const next = { ...session, phase: 'action', action: actionIndex, pending: actionContext };
  return cooldownKey ? { ...next, cooldowns: armCooldown(session.cooldowns, cooldownKey, session.action, cooldownActions) } : next;
}

export function commitAction(session, { results = [], events = [], nextPhase = 'round' } = {}) {
  if (session.phase !== 'action') throw new Error('Cannot commit outside an action');
  const normalized = results.map((result, index) => normalizeCombatResult(result, { actionId: session.pending.actionId, index }));
  const reduced = reduceCombatResults(session.teams, normalized);
  const completedContext = completeActionContext(session.pending, { resultCount: reduced.applied.length });
  let next = { ...session, phase: nextPhase, pending: null, lastActionContext: completedContext, results: [...session.results, ...reduced.applied], teams: reduced.teams };
  next = recordReplay(next, { type: 'action', actionId: normalized[0]?.actionId || null, actorId: session.pending.actorId, kind: session.pending.kind, results: normalized });
  return evaluateOutcome(next);
}

export function recordReplay(session, event) {
  const seq = session.replay.events.length + 1;
  return { ...session, replay: { ...session.replay, events: [...session.replay.events, { seq, round: session.round, move: session.move, action: session.action, ...clone(event) }] } };
}

export function findFighter(session, fighterId) {
  return findTeamFighter(session.teams, fighterId);
}

function evaluateOutcome(session) {
  const outcome = outcomeFromTeams(session.teams);
  if (outcome) return { ...session, phase: 'result', outcome };
  if (session.round >= session.maxRounds) return { ...session, phase: 'result', outcome: { type: 'draw', reason: 'round_limit' } };
  return session;
}
