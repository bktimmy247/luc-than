const clone = (value) => JSON.parse(JSON.stringify(value));

export function createSeasonRewardCommand({ commandId, seasonIndex, lp } = {}) {
  return { schema: 'hon-viet-season-reward/v1', type: 'ClaimSeasonMilestone', commandId, seasonIndex: Number(seasonIndex), lp: Number(lp) };
}

export function validateSeasonReward(command, { seasonIndex, currentLp = 0, claimed = [], milestones = {} } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-season-reward/v1' || command?.type !== 'ClaimSeasonMilestone') return reject('invalid-schema');
  if (Number(command.seasonIndex) !== Number(seasonIndex)) return reject('invalid-season');
  const reward = milestones[command.lp];
  if (!reward) return reject('unknown-milestone', { lp: command.lp });
  if (claimed.map(Number).includes(Number(command.lp))) return reject('milestone-already-claimed');
  if (Number(currentLp) < Number(command.lp)) return reject('milestone-not-ready', { currentLp, required: command.lp });
  return { accepted: true, lp: Number(command.lp), reward: clone(reward), event: { schema: 'hon-viet-season-reward-event/v1', type: 'SeasonMilestoneClaimed', commandId: command.commandId, seasonIndex: Number(seasonIndex), lp: Number(command.lp), reward: clone(reward) } };
}

export function createSeasonRewardBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateSeasonReward(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
