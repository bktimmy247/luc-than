const clone = (value) => JSON.parse(JSON.stringify(value));

export function createArenaMatchCommand({ commandId, mode = 'arena', opponentId, staminaCost = 5, team = [] } = {}) {
  return { schema: 'hon-viet-arena-command/v1', type: 'ArenaMatch', commandId, mode, opponentId, staminaCost: Number(staminaCost), team };
}

export function validateArenaMatch(command, { stamina = 0, ownedHeroIds = [], maxTeamSize = 6 } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-arena-command/v1' || command?.type !== 'ArenaMatch') return reject('invalid-schema');
  if (!['arena', 'season'].includes(command.mode)) return reject('invalid-mode', { mode: command.mode });
  if (!command.opponentId) return reject('missing-opponent');
  const team = Array.isArray(command.team) ? command.team : [];
  const ids = team.map((member) => typeof member === 'string' ? member : member?.id || member?.heroId).filter(Boolean);
  if (ids.length !== maxTeamSize || new Set(ids).size !== ids.length || ids.some((id) => !ownedHeroIds.includes(id))) return reject('invalid-team', { team: ids });
  const cost = Math.max(0, Number(command.staminaCost) || 0);
  if (Number(stamina) < cost) return reject('insufficient-stamina', { required: cost, available: Number(stamina) });
  return { accepted: true, mode: command.mode, opponentId: String(command.opponentId), staminaCost: cost, team: clone(team), event: { schema: 'hon-viet-arena-command-event/v1', type: 'ArenaMatchAccepted', commandId: command.commandId, mode: command.mode, opponentId: String(command.opponentId), team: ids, staminaCost: cost } };
}

export function createArenaCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateArenaMatch(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
