const clone = (value) => JSON.parse(JSON.stringify(value));

export function createClaimMailCommand({ commandId, mailId } = {}) {
  return { schema: 'hon-viet-mail-command/v1', type: 'ClaimMail', commandId, mailId: String(mailId) };
}

export function validateClaimMail(command, { mails = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-mail-command/v1' || command?.type !== 'ClaimMail') return reject('invalid-schema');
  const mail = mails.find((entry) => String(entry.id) === String(command.mailId));
  if (!mail) return reject('unknown-mail', { mailId: command.mailId });
  if (mail.claimed) return reject('mail-already-claimed', { mailId: command.mailId });
  return { accepted: true, mailId: command.mailId, reward: clone(mail.reward || {}), event: { schema: 'hon-viet-mail-command-event/v1', type: 'MailClaimed', commandId: command.commandId, mailId: command.mailId, reward: clone(mail.reward || {}) } };
}

export function createMailCommandBus({ seen = new Set() } = {}) {
  return { dispatch(command, context = {}) { const key = String(command?.commandId || 'unknown'); if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key }; const result = validateClaimMail(command, context); if (!result.accepted) return { ...result, key }; seen.add(key); return { ...result, key }; } };
}
