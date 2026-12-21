// Owner 21/12/2026: "Chỉ màn Bạn bè" — màn Bạn bè chỉ có người chơi thật, bỏ hảo hữu dựng sẵn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');
// 'Cô Phát Thanh' is left out: a hero is named "Cô Phát Thanh Viên Ca Đêm".
const NPC = ['FRIEND_SEEDS', 'Lan Đèn', 'Thợ Rèn Đêm', 'Chủ Tiệm Tạp Hóa', 'Người Gác Cầu', 'Bà Phở', 'lan_den', 'tho_ren_dem', 'friendAddSuggested', 'friendSend\\('];

function friendsSection() {
  const html = read('index.html');
  const a = html.indexOf('/* ---- Bạn Bè ---- */');
  const b = html.indexOf('/* ---- Gia Tộc ---- */');
  assert.ok(a > 0 && b > a, 'friends section found');
  return html.slice(a, b);
}

function sandbox(saved) {
  const ctx = {
    P: { stamina: 10, friends: saved },
    DATA: { daily: { stamCap: 999 } },
    today: () => '2026-12-21',
    persist() {}, refreshResbar() {},
    document: { getElementById: () => ({ innerHTML: '' }) }
  };
  vm.createContext(ctx);
  vm.runInContext(friendsSection(), ctx);
  return ctx;
}

test('index.html has no prebuilt friends', () => {
  const html = read('index.html');
  for (const bad of NPC) assert.doesNotMatch(html, new RegExp(bad), bad);
});

test('an old save with the 4 seeded friends loses them and gets no stamina from them', () => {
  const ctx = sandbox({ list: ['lan_den', 'tho_ren_dem', 'co_phat_thanh', 'chu_tiem'], day: '2026-12-21', sent: [], received: false });
  const f = vm.runInContext('ensureFriends()', ctx);
  assert.equal(f.list, undefined);
  assert.equal(vm.runInContext('friendClaimStamina()', ctx), 0);
  assert.equal(ctx.P.stamina, 10);
});

test('a new player starts with no friends', () => {
  const ctx = sandbox(undefined);
  const f = vm.runInContext('ensureFriends()', ctx);
  assert.equal(f.list, undefined);
  assert.equal(vm.runInContext('friendClaimStamina(0)', ctx), 0);
});

test('stamina gift counts real friends from the server, once a day', () => {
  const ctx = sandbox(undefined);
  assert.equal(vm.runInContext('friendClaimStamina(2)', ctx), 6);
  assert.equal(ctx.P.stamina, 16);
  assert.equal(vm.runInContext('friendClaimStamina(2)', ctx), 0);
  assert.equal(ctx.P.stamina, 16);
  const big = sandbox(undefined);
  assert.equal(vm.runInContext('friendClaimStamina(50)', big), 20);
});

test('the hall gift button uses the server list and says so when offline or empty', () => {
  const ui = read('src/ui/friends-hall-runtime.js');
  assert.match(ui, /friendClaimStamina\(cache\.list\.length\)/);
  assert.match(ui, /if \(cache\.offline\) \{ say\('Đăng nhập để nhận quà từ hảo hữu\.'\)/);
  assert.match(ui, /if \(!cache\.list\.length\) \{ say\('Chưa có hảo hữu\. Mở Thêm bạn bè\.'\)/);
});

test('shipped folded fragment matches the edited runtime', () => {
  const h = read('src/ui/folded/friends-hall-v1-body.html');
  const tag = '<script id="hv-friends-hall-js">';
  const i = h.indexOf(tag) + tag.length;
  assert.equal(h.slice(i, h.indexOf('</script>', i)).trimEnd(), read('src/ui/friends-hall-runtime.js').trimEnd());
});

test('built game carries no prebuilt friends', { skip: !existsSync(join(root, 'dist/index.html')) }, () => {
  const html = read('dist/index.html');
  for (const bad of NPC) assert.doesNotMatch(html, new RegExp(bad), bad);
  assert.match(html, /friendClaimStamina\(cache\.list\.length\)/);
});

// Owner 21/12/2026: "e ko cần chú thích là kết bạn người chơi thật như thế, game thương mại ai lại ghi thế".
test('player-facing text never mentions "real players", "real friends" or NPCs', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const files = ['index.html', 'src/ui/friends-hall-runtime.js', 'src/ui/chat-ink.js', 'src/ui/chat-channels-runtime.js',
    'src/ui/folded/friends-hall-v1-body.html', 'src/ui/folded/forge-skin-a-v1-body.html'];
  for (const f of files) {
    const s = strip(read(f));
    for (const bad of [/người chơi thật/, /hảo hữu thật/, /Không dùng NPC/]) assert.doesNotMatch(s, bad, f + ' ' + bad);
  }
});
