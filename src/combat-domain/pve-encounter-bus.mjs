const clone = (value) => JSON.parse(JSON.stringify(value));
const MODES = new Set(['expedition', 'tower', 'worldBoss']);

export function createPveEncounterCommand({ commandId, mode = 'tower', stageId, staminaCost = 5, team = [] } = {}) {
  return { schema: 'hon-viet-pve-encounter/v1', type: 'StartPveEncounter', commandId, mode, stageId, staminaCost: Number(staminaCost), team };
}

export function validatePveEncounter(command, { stamina = 0, ownedHeroIds = [], unlockedStages = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-pve-encounter/v1' || command?.type !== 'StartPveEncounter') return reject('invalid-schema');
  if (!MODES.has(command.mode)) return reject('invalid-mode', { mode: command.mode });
  if (!command.stageId) return reject('missing-stage');
  if (unlockedStages.length && !unlockedStages.includes(command.stageId)) return reject('stage-locked', { stageId: command.stageId });
  const ids = (command.team || []).map((member) => typeof member === 'string' ? member : member?.id || member?.heroId).filter(Boolean);
  if (ids.length !== 6 || new Set(ids).size !== ids.length || ids.some((id) => !ownedHeroIds.includes(id))) return reject('invalid-team', { team: ids });
  const cost = Math.max(0, Number(command.staminaCost) || 0);
  if (Number(stamina) < cost) return reject('insufficient-stamina', { required: cost, available: Number(stamina) });
  return { accepted: true, mode: command.mode, stageId: String(command.stageId), staminaCost: cost, team: clone(command.team), event: { schema: 'hon-viet-pve-encounter-event/v1', type: 'PveEncounterAccepted', commandId: command.commandId, mode: command.mode, stageId: String(command.stageId), team: ids, staminaCost: cost } };
}

export function createPveEncounterBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validatePveEncounter(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
