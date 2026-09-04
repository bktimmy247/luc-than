const clone = (value) => JSON.parse(JSON.stringify(value));

export function createDailySignInCommand({ commandId, day, reward } = {}) {
  return { schema: 'hon-viet-signin-command/v1', type: 'DailySignIn', commandId, day, reward };
}

export function validateDailySignIn(command, { day, claimedDay = null, signInDay = 0, streak = 0 } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-signin-command/v1' || command?.type !== 'DailySignIn') return reject('invalid-schema');
  if (command.day !== day) return reject('invalid-day', { day: command.day, expected: day });
  if (claimedDay === day) return reject('already-claimed', { day });
  if (!command.reward || typeof command.reward !== 'object') return reject('missing-reward');
  return { accepted: true, nextSignInDay: Number(signInDay || 0) + 1, nextStreak: Number(streak || 0) + 1, reward: clone(command.reward), event: { schema: 'hon-viet-signin-command-event/v1', type: 'DailySignInAccepted', commandId: command.commandId, day, nextSignInDay: Number(signInDay || 0) + 1, reward: clone(command.reward) } };
}

export function createSignInCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateDailySignIn(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
