const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeAiDecision(decision = {}) {
  return Object.freeze({
    schema: 'hon-viet-ai-decision/v1', type: 'ai_decision', battleId: decision.battleId || null, round: Number(decision.round) || 0,
    action: decision.action || 'unknown', actorId: decision.actorId || null, targetId: decision.targetId || null,
    reason: decision.reason || 'unspecified', energy: Number(decision.energy) || 0, priority: decision.priority || 'opposite',
  });
}

export function aiDecisionSnapshot(decision) {
  return clone(normalizeAiDecision(decision));
}
