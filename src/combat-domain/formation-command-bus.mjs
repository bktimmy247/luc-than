import { normalizeFormation, validateFormation } from './formation.mjs';

export function createSaveFormationCommand({ commandId, formation } = {}) {
  return { schema: 'hon-viet-formation-command/v1', type: 'SaveFormation', commandId, formation };
}

export function validateSaveFormation(command, { roster = null } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-formation-command/v1' || command?.type !== 'SaveFormation') return reject('invalid-schema');
  const rawMembers = command.formation?.members || command.formation || [];
  const rawHeroes = rawMembers.map((member) => member.heroId || member.id).filter(Boolean);
  const rawSlots = rawMembers.map((member) => member.slot).filter((slot) => slot != null);
  if (new Set(rawHeroes).size !== rawHeroes.length || new Set(rawSlots).size !== rawSlots.length || rawSlots.some((slot) => !Number.isInteger(slot) || slot < 0 || slot > 5)) return reject('formation-invalid');
  const formation = normalizeFormation(rawMembers, roster);
  if (formation.members.length !== 6) return reject('formation-incomplete', { size: formation.members.length, formation });
  const validation = validateFormation(formation, roster);
  if (!validation.valid) return reject('formation-invalid', { issues: validation.issues, formation });
  return { accepted: true, formation };
}

export function createFormationCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = `${command?.commandId || 'unknown'}`;
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateSaveFormation(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key, event: { schema: 'hon-viet-formation-command-event/v1', type: 'FormationSaved', commandId: command.commandId, formation: result.formation } };
    },
  };
}
