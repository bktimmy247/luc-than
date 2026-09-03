import { beginAction, commitAction, findFighter } from './battle-session.mjs';
import { selectTargets } from './target-selector.mjs';

export function resolveDomainAction(session, { actionId, kind = 'basic', skillId = null, targetRule, results = [], events = [], cooldownKey, cooldownActions = 0 } = {}) {
  const actor = findFighter(session, session.pending?.actorId);
  if (!actor) throw new Error('ActionPipeline requires an active actor');
  const targets = targetRule ? selectTargets(targetRule, { actor, fighters: [...session.teams.allies, ...session.teams.enemies] }) : [];
  const action = beginAction(session, { actionId, kind, skillId, targetIds: targets.map((target) => target.id), cooldownKey, cooldownActions });
  if (action.error) return { session: action, targets, results: [] };
  const resolvedResults = results.map((result) => ({ ...result, sourceId: result.sourceId || actor.id, targetId: result.targetId || targets[0]?.id }));
  return { session: commitAction(action, { results: resolvedResults, events }), targets, results: resolvedResults };
}
