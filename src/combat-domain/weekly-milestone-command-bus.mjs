const clone = (value) => JSON.parse(JSON.stringify(value));

export function createClaimWeeklyMilestoneCommand({ commandId, weekIndex, points } = {}) {
  return { schema: 'hon-viet-weekly-milestone-command/v1', type: 'ClaimWeeklyMilestone', commandId, weekIndex: Number(weekIndex), points: Number(points) };
}

export function validateClaimWeeklyMilestone(command, { weekIndex, currentPoints = 0, claimed = [], milestones = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-weekly-milestone-command/v1' || command?.type !== 'ClaimWeeklyMilestone') return reject('invalid-schema');
  if (Number(command.weekIndex) !== Number(weekIndex)) return reject('invalid-week', { weekIndex: command.weekIndex, expected: weekIndex });
  const milestone = milestones.find((entry) => Number(entry.p) === Number(command.points));
  if (!milestone) return reject('unknown-milestone', { points: command.points });
  if (claimed.map(Number).includes(Number(command.points))) return reject('milestone-already-claimed', { points: command.points });
  if (Number(currentPoints) < Number(milestone.p)) return reject('milestone-not-ready', { points: command.points, currentPoints, required: milestone.p });
  return { accepted: true, points: Number(milestone.p), reward: clone(milestone.reward || {}), event: { schema: 'hon-viet-weekly-milestone-command-event/v1', type: 'WeeklyMilestoneClaimed', commandId: command.commandId, weekIndex: Number(weekIndex), points: Number(milestone.p), reward: clone(milestone.reward || {}) } };
}

export function createWeeklyMilestoneCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateClaimWeeklyMilestone(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
