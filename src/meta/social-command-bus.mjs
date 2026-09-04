const clone = (value) => JSON.parse(JSON.stringify(value));

export function createSocialCommand({ commandId, operation = 'addFriend', targetId } = {}) {
  return { schema: 'hon-viet-social-command/v1', type: 'SocialCommand', commandId, operation, targetId: String(targetId) };
}

export function validateSocialCommand(command, { selfId = null, friends = [], requests = [], blocked = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-social-command/v1' || command?.type !== 'SocialCommand') return reject('invalid-schema');
  if (command.operation !== 'addFriend') return reject('unsupported-operation');
  if (!command.targetId) return reject('missing-target');
  if (command.targetId === selfId) return reject('self-target');
  if (blocked.includes(command.targetId)) return reject('blocked-target');
  if (friends.includes(command.targetId)) return reject('already-friend');
  return { accepted: true, operation: command.operation, targetId: command.targetId, event: { schema: 'hon-viet-social-command-event/v1', type: 'FriendAdded', commandId: command.commandId, targetId: command.targetId } };
}

export function createSocialCommandBus({ seen = new Set() } = {}) {
  return { dispatch(command, context = {}) { const key = String(command?.commandId || 'unknown'); if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key }; const result = validateSocialCommand(command, context); if (!result.accepted) return { ...result, key }; seen.add(key); return { ...result, key, target: clone(result.targetId) }; } };
}
