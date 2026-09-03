import { normalizeLifecycleEvents } from './replay-recorder.mjs';

export function buildBattleReport(events = [], { battleId = null } = {}) {
  const timeline = normalizeLifecycleEvents(events);
  const id = battleId || timeline.find((event) => event.battleId)?.battleId || 'unknown';
  const actions = timeline.filter((event) => event.type === 'action_start');
  const results = timeline.filter((event) => event.type === 'action_result');
  const rounds = timeline.filter((event) => event.type === 'round_start');
  const outcome = timeline.filter((event) => event.type === 'outcome').at(-1) || null;
  const session = timeline.find((event) => event.type === 'session_start') || null;
  return {
    schema: 'hon-viet-battle-report/v1',
    battleId: id,
    session,
    summary: {
      rounds: rounds.length,
      moves: timeline.filter((event) => event.type === 'move_start').length,
      actions: actions.length,
      results: results.length,
      outcome: outcome?.outcome || 'ongoing',
    },
    actions,
    results,
    outcome,
    timeline,
  };
}

export function reportTotals(report) {
  return report.results.reduce((totals, result) => {
    if (result.resultType === 'damage') totals.damage += Number(result.amount) || 0;
    if (result.resultType === 'heal') totals.healing += Number(result.amount) || 0;
    return totals;
  }, { damage: 0, healing: 0 });
}
