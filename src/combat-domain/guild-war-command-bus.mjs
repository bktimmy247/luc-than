const clone = (value) => JSON.parse(JSON.stringify(value));

export function createGuildWarCommand({ commandId, guildId, rivalId, attempts = 0, team = [] } = {}) {
  return { schema: 'hon-viet-guild-war-command/v1', type: 'GuildWarAttempt', commandId, guildId, rivalId, attempts: Number(attempts), team };
}

export function validateGuildWar(command, { guildId = null, rivalIds = [], attempts = 0, ownedHeroIds = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-guild-war-command/v1' || command?.type !== 'GuildWarAttempt') return reject('invalid-schema');
  if (!guildId || command.guildId !== guildId) return reject('not-member');
  if (Number(attempts) >= 3) return reject('attempt-limit');
  if (!rivalIds.includes(command.rivalId)) return reject('unknown-rival');
  const ids = (command.team || []).map((member) => typeof member === 'string' ? member : member?.id || member?.heroId).filter(Boolean);
  if (ids.length !== 6 || new Set(ids).size !== ids.length || ids.some((id) => !ownedHeroIds.includes(id))) return reject('invalid-team', { team: ids });
  return { accepted: true, guildId, rivalId: command.rivalId, team: clone(command.team), event: { schema: 'hon-viet-guild-war-command-event/v1', type: 'GuildWarAccepted', commandId: command.commandId, guildId, rivalId: command.rivalId, team: ids } };
}

export function createGuildWarBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateGuildWar(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
