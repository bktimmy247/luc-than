import { normalizeLifecycleEvents } from './replay-recorder.mjs';

const allowedBefore = {
  session_start: ['idle', 'result'],
  round_start: ['session', 'round', 'move', 'action', 'result'],
  move_start: ['round', 'result'],
  action_start: ['move', 'result'],
  action_result: ['action', 'result'],
  outcome: ['round', 'move', 'action', 'result'],
};

export function projectBattleSession(events = [], { battleId = null } = {}) {
  const timeline = normalizeLifecycleEvents(events);
  const id = battleId || timeline.find((event) => event.battleId)?.battleId || 'unknown';
  const state = {
    schema: 'hon-viet-session-projection/v1', battleId: id, phase: 'idle', round: 0, move: 0, action: 0,
    activeActorId: null, activeActionKind: null, resultCount: 0, outcome: null, violations: [], eventCount: timeline.length,
  };
  for (const event of timeline) {
    if (event.battleId !== id) { state.violations.push({ code: 'battle-mismatch', event }); continue; }
    const accepted = allowedBefore[event.type];
    if (!accepted) { state.violations.push({ code: 'unknown-event', event }); continue; }
    if (!accepted.includes(state.phase)) state.violations.push({ code: 'invalid-transition', from: state.phase, eventType: event.type, seq: event.seq });
    if (event.type === 'session_start') {
      state.phase = 'session'; state.round = 0; state.move = 0; state.action = 0; state.resultCount = 0; state.outcome = null; state.activeActorId = null; state.activeActionKind = null;
    } else if (event.type === 'round_start') {
      state.phase = 'round'; state.round = Number(event.round) || state.round + 1; state.move = 0; state.activeActorId = null; state.activeActionKind = null;
    } else if (event.type === 'move_start') {
      state.phase = 'move'; state.move = Number(event.move) || state.move + 1; state.activeActorId = event.actorId || null; state.activeActionKind = null;
    } else if (event.type === 'action_start') {
      state.phase = 'action'; state.action = Number(event.action) || state.action + 1; state.activeActorId = event.actorId || state.activeActorId; state.activeActionKind = event.actionKind || null;
    } else if (event.type === 'action_result') {
      state.phase = 'result'; state.resultCount += 1;
    } else if (event.type === 'outcome') {
      state.phase = 'result'; state.outcome = event.outcome || null;
    }
  }
  return state;
}

export function projectionHealthy(projection) {
  return Boolean(projection && projection.schema === 'hon-viet-session-projection/v1' && projection.violations.length === 0);
}
