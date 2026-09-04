const clone = (value) => JSON.parse(JSON.stringify(value));

export function createUseCombatActionCommand({ commandId, battleId, actorId, action = 'basic', targetId } = {}) {
  return { schema: 'hon-viet-combat-command/v1', type: 'UseCombatAction', commandId, battleId, actorId, action, targetId };
}

export function createSelectCombatTargetCommand({ commandId, battleId, actorId, action = 'basic', targetId } = {}) {
  return { schema: 'hon-viet-combat-command/v1', type: 'SelectCombatTarget', commandId, battleId, actorId, action, targetId };
}

export function validateSelectCombatTarget(command, context = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-combat-command/v1' || command?.type !== 'SelectCombatTarget') return reject('invalid-schema');
  if (!['basic', 'ultimate'].includes(command.action)) return reject('unsupported-action', { action: command.action });
  if (context.phase !== 'move') return reject('invalid-phase', { phase: context.phase });
  if (!command.actorId || command.actorId !== context.currentActorId) return reject('unknown-actor');
  const actor = context.fighters?.find((fighter) => fighter.id === command.actorId);
  const target = context.fighters?.find((fighter) => fighter.id === command.targetId);
  if (!actor || Number(actor.hp ?? 0) <= 0 || actor.dead) return reject('unknown-actor');
  if (!target || Number(target.hp ?? 0) <= 0 || target.dead || target.team === actor.team || !context.legalTargetIds?.includes(target.id)) return reject('invalid-target');
  if (context.targetTeam && target.team !== context.targetTeam) return reject('invalid-target');
  return { accepted: true, actor, target };
}

export function validateUseCombatAction(command, context = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-combat-command/v1' || command?.type !== 'UseCombatAction') return reject('invalid-schema');
  if (!['basic', 'ultimate'].includes(command.action)) return reject('unsupported-action', { action: command.action });
  if (!['move', 'action'].includes(context.phase)) return reject('invalid-phase', { phase: context.phase });
  if (!command.actorId || command.actorId !== context.currentActorId) return reject('unknown-actor');
  const actor = context.fighters?.find((fighter) => fighter.id === command.actorId);
  if (!actor || Number(actor.hp ?? 0) <= 0 || actor.dead) return reject('unknown-actor');
  const target = context.fighters?.find((fighter) => fighter.id === command.targetId);
  if (!target || Number(target.hp ?? 0) <= 0 || target.dead || target.team === actor.team || !context.legalTargetIds?.includes(target.id)) return reject('invalid-target');
  if (context.canUseAction && !context.canUseAction(actor, command.action)) return reject('action-unavailable');
  return { accepted: true, actor, target };
}

export function createCombatCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = `${command?.battleId || 'unknown'}:${command?.commandId || 'unknown'}`;
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const validator = command?.type === 'SelectCombatTarget' ? validateSelectCombatTarget : validateUseCombatAction;
      const result = validator(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return {
        accepted: true,
        key,
        event: {
          schema: 'hon-viet-combat-command-event/v1',
          type: `${command.type}Accepted`,
          commandId: command.commandId,
          battleId: command.battleId,
          actorId: command.actorId,
          targetId: command.targetId,
          action: command.action,
        },
        actor: clone(result.actor),
        target: clone(result.target),
      };
    },
  };
}
