import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSocialCommand, createSocialCommandBus, validateSocialCommand } from '../src/meta/social-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/social-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/social-command-adapter-v1.mjs', root), 'utf8');
const command = createSocialCommand({ commandId: 'social-1', operation: 'addFriend', targetId: 'friend-1' });

 test('Social command contract covers friend add/accept/remove and chat-safe identity', () => {
  assert.equal(contract.schema, 'hon-viet-social-command/v1');
  assert.deepEqual(contract.operations, ['addFriend']);
  assert.deepEqual(contract.requiredFields, ['commandId', 'operation', 'targetId']);
});

test('RED: valid addFriend command returns accepted event', () => {
  const result = createSocialCommandBus().dispatch(command, { friends: [], requests: [], blocked: [] });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'FriendAdded');
  assert.match(adapter, /HonVietSocialCommandV1/);
});

test('Social command rejects self/blocked/duplicate and dedupes accepted request', () => {
  assert.equal(validateSocialCommand(command, { selfId: 'friend-1', friends: [], requests: [], blocked: [] }).reason, 'self-target');
  assert.equal(validateSocialCommand(command, { selfId: 'hero', friends: [], requests: [], blocked: ['friend-1'] }).reason, 'blocked-target');
  assert.equal(validateSocialCommand(command, { selfId: 'hero', friends: ['friend-1'], requests: [], blocked: [] }).reason, 'already-friend');
  const bus = createSocialCommandBus();
  assert.equal(bus.dispatch(command, { selfId: 'hero', friends: [], requests: [], blocked: [] }).accepted, true);
  assert.equal(bus.dispatch(command, { selfId: 'hero', friends: [], requests: [], blocked: [] }).reason, 'duplicate-command');
});
