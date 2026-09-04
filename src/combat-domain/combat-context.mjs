const freeze = (value) => Object.freeze(value);

export function createMoveContext({ battleId, round, move, actorId } = {}) {
  if (!battleId || !actorId) throw new Error('MoveCtx requires battleId and actorId');
  return freeze({ schema: 'hon-viet-move-context/v1', battleId, round: Number(round) || 0, move: Number(move) || 0, actorId, phase: 'move' });
}

export function createActionContext(moveContext, { actionIndex = Number(moveContext.action || 0) + 1, actionId, action = 'basic', kind = 'basic', skillId = null, targetIds = [] } = {}) {
  if (!moveContext || moveContext.phase !== 'move') throw new Error('ActionCtx requires a MoveCtx');
  if (!actionId) throw new Error('ActionCtx requires actionId');
  return freeze({ schema: 'hon-viet-action-context/v1', battleId: moveContext.battleId, round: moveContext.round, move: moveContext.move, action: Number(actionIndex) || 1, actionId, kind, skillId, actorId: moveContext.actorId, targetIds: freeze([...targetIds]), phase: 'action' });
}

export function completeActionContext(actionContext, { resultCount = 0 } = {}) {
  if (!actionContext || actionContext.phase !== 'action') throw new Error('ActionCtx must be active');
  return freeze({ ...actionContext, phase: 'result', resultCount: Math.max(0, Number(resultCount) || 0) });
}
