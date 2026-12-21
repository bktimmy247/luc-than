// Owner 21/12/2026: "ko chat giả nữa" — chat trong game chỉ hiện người chơi thật.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');
const block = (rel, id) => {
  const h = read(rel);
  const tag = `<script id="${id}">`;
  const i = h.indexOf(tag) + tag.length;
  return h.slice(i, h.indexOf('</script>', i));
};

test('index.html no longer fabricates chat lines or auto replies', () => {
  const html = read('index.html');
  for (const name of ['CHAT_AMBIENT', 'CHAT_REPLIES', 'CHAT_QREPLIES', 'chatAmbient', 'randChannelHero']) {
    assert.doesNotMatch(html, new RegExp(name), name);
  }
  assert.doesNotMatch(html, /nơi cư dân tám chuyện suốt đêm/);
  const send = html.match(/function sendChat\(text\)\{[^\n]*/)[0];
  assert.match(send, /if\(!netOnline\(\)\)/);
  assert.doesNotMatch(send, /setTimeout|chatPush/);
});

test('offline chat screen and hub box show no NPC chatter or fake friends', () => {
  const ink = read('src/ui/chat-ink.js');
  for (const bad of [/CHAT_AMBIENT/, /CHAT_REPLIES/, /FRIEND_SEEDS/, /friendReply/, /randChannelHero/, /Lv\.\$\{/]) {
    assert.doesNotMatch(ink, bad, String(bad));
  }
  assert.match(ink, /Đăng nhập để trò chuyện/);
  // Owner 21/12/2026: no in-game notes about "real players" or NPCs; plain game wording only.
  assert.doesNotMatch(ink, /người chơi thật|NPC/);
  assert.match(ink, /\/api\/chat\?channel=world/);
});

test('online chat shows no made-up level', () => {
  const ch = read('src/ui/chat-channels-runtime.js');
  assert.doesNotMatch(ch, /levelOf/);
  assert.doesNotMatch(ch, /Lv\.\$\{/);
});

test('shipped folded fragments match the edited sources', () => {
  assert.equal(block('src/ui/folded/forge-skin-a-v1-body.html', 'hv-chat-ink-js').trimEnd(), read('src/ui/chat-ink.js').trimEnd());
  assert.equal(block('src/ui/folded/social-broadcast-v1-body.html', 'hv-chat-channels-js').trimEnd(), read('src/ui/chat-channels-runtime.js').trimEnd());
});
