const clone = (value) => JSON.parse(JSON.stringify(value));

export function createClaimActivityMilestoneCommand({ commandId, points } = {}) {
  return { schema: 'hon-viet-activity-milestone-command/v1', type: 'ClaimActivityMilestone', commandId, points: Number(points) };
}

export function validateClaimActivityMilestone(command, { currentPoints = 0, claimed = [], milestones = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-activity-milestone-command/v1' || command?.type !== 'ClaimActivityMilestone') return reject('invalid-schema');
  const milestone = milestones.find((entry) => Number(entry.p) === Number(command.points));
  if (!milestone) return reject('unknown-milestone', { points: command.points });
  if (claimed.map(Number).includes(Number(command.points))) return reject('milestone-already-claimed', { points: command.points });
  if (Number(currentPoints) < Number(milestone.p)) return reject('milestone-not-ready', { points: command.points, currentPoints, required: milestone.p });
  return { accepted: true, points: Number(milestone.p), reward: clone(milestone.reward || {}), event: { schema: 'hon-viet-activity-milestone-command-event/v1', type: 'ActivityMilestoneClaimed', commandId: command.commandId, points: Number(milestone.p), reward: clone(milestone.reward || {}) } };
}

export function createActivityMilestoneCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateClaimActivityMilestone(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
