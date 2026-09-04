import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClaimMailCommand, createMailCommandBus, validateClaimMail } from '../src/meta/mail-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/mail-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/mail-command-adapter-v1.mjs', root), 'utf8');
const command = createClaimMailCommand({ commandId: 'mail-1', mailId: 'm1' });
const mails = [{ id: 'm1', claimed: false, reward: { gold: 200 } }];

test('Mail claim contract separates inbox read model from legacy reward persistence', () => {
  assert.equal(contract.schema, 'hon-viet-mail-command/v1');
  assert.deepEqual(contract.requiredFields, ['commandId', 'mailId']);
  assert.equal(contract.acceptedEvent, 'MailClaimed');
});

test('RED: valid mail claim returns reward event', () => {
  const result = createMailCommandBus().dispatch(command, { mails });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { gold: 200 });
  assert.match(adapter, /HonVietMailCommandV1/);
});

test('mail claim rejects unknown/already claimed and dedupes', () => {
  assert.equal(validateClaimMail({ ...command, mailId: 'missing' }, { mails }).reason, 'unknown-mail');
  assert.equal(validateClaimMail(command, { mails: [{ ...mails[0], claimed: true }] }).reason, 'mail-already-claimed');
  const bus = createMailCommandBus();
  assert.equal(bus.dispatch(command, { mails }).accepted, true);
  assert.equal(bus.dispatch(command, { mails }).reason, 'duplicate-command');
});
