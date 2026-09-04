const clone = (value) => JSON.parse(JSON.stringify(value));

export function createGuildBossCommand({ commandId, guildId, phase, attempts = 0, team = [] } = {}) {
  return { schema: 'hon-viet-guild-boss-command/v1', type: 'GuildBossAttempt', commandId, guildId, phase: Number(phase), attempts: Number(attempts), team };
}

export function validateGuildBoss(command, { guildId = null, attempts = 0, phase = 1, ownedHeroIds = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-guild-boss-command/v1' || command?.type !== 'GuildBossAttempt') return reject('invalid-schema');
  if (!guildId || command.guildId !== guildId) return reject('not-member');
  if (Number(attempts) >= 2) return reject('attempt-limit');
  if (![1, 2, 3].includes(Number(command.phase)) || Number(command.phase) !== Number(phase)) return reject('invalid-phase');
  const ids = (command.team || []).map((member) => typeof member === 'string' ? member : member?.id || member?.heroId).filter(Boolean);
  if (ids.length !== 6 || new Set(ids).size !== ids.length || ids.some((id) => !ownedHeroIds.includes(id))) return reject('invalid-team', { team: ids });
  return { accepted: true, guildId, phase: Number(command.phase), team: clone(command.team), event: { schema: 'hon-viet-guild-boss-command-event/v1', type: 'GuildBossAccepted', commandId: command.commandId, guildId, phase: Number(command.phase), team: ids } };
}

export function createGuildBossBus({ seen = new Set() } = {}) {
  return { dispatch(command, context = {}) { const key = String(command?.commandId || 'unknown'); if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key }; const result = validateGuildBoss(command, context); if (!result.accepted) return { ...result, key }; seen.add(key); return { ...result, key }; } };
}
