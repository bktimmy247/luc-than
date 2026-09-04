const clone = (value) => JSON.parse(JSON.stringify(value));

export function createClaimGuildMissionCommand({ commandId, guildId, missionId } = {}) {
  return { schema: 'hon-viet-guild-mission-command/v1', type: 'ClaimGuildMission', commandId, guildId, missionId };
}

export function validateClaimGuildMission(command, { guildId = null, missions = {}, definitions = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-guild-mission-command/v1' || command?.type !== 'ClaimGuildMission') return reject('invalid-schema');
  if (!guildId || command.guildId !== guildId) return reject('not-member');
  const definition = definitions.find((entry) => entry.id === command.missionId);
  const state = missions[command.missionId] || { progress: 0, claimed: false };
  if (!definition) return reject('unknown-mission', { missionId: command.missionId });
  if (state.claimed) return reject('mission-already-claimed', { missionId: command.missionId });
  if (Number(state.progress) < Number(definition.goal)) return reject('mission-not-ready', { missionId: command.missionId, progress: state.progress, goal: definition.goal });
  const reward = { guildPoints: Number(definition.reward) || 0, gold: (Number(definition.reward) || 0) * 4 };
  return { accepted: true, missionId: command.missionId, reward, event: { schema: 'hon-viet-guild-mission-command-event/v1', type: 'GuildMissionClaimed', commandId: command.commandId, guildId, missionId: command.missionId, reward: clone(reward) } };
}

export function createGuildMissionCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateClaimGuildMission(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
