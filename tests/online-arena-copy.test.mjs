import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const context = extra => ({ ...extra, fmt: String });
function section(source, start, finish) {
  const from = source.indexOf(start), to = source.indexOf(finish, from + start.length);
  assert.ok(from >= 0 && to > from, `missing ${start}`);
  return source.slice(from, to);
}

test('Online screen explains maintenance without removing the cloud and leaderboard controls', () => {
  const body = { innerHTML: '', querySelectorAll: () => [] };
  const screen = section(read('index.html'), 'function renderNet(){', '/* ---------- HÀNH TẨU');
  runInNewContext(screen + '\nrenderNet();', context({
    NET: { server: '', user: '' }, netOnline: () => false, netLogout() {}, netPullSave() {}, esc: String,
    document: { getElementById: id => id === 'netBody' ? body : null }
  }));
  assert.match(body.innerHTML, /Đấu hạng với người chơi khác đang bảo trì/);
  assert.match(body.innerHTML, /đối thủ máy và chơi Võ Đài/);
  assert.match(body.innerHTML, /Đẩy bản lưu lên mây/);
  assert.match(body.innerHTML, /Bảng xếp hạng người thật/);
  assert.doesNotMatch(body.innerHTML, /thắng là hoán hạng|PvP đội thật|mong-gioi-server\.js/);
});

for (const file of ['src/ui/arena-runtime.js', 'src/ui/folded/arena-runtime-v1-body.html']) {
  test(`${file}: local rivals still play; online disabled slots promise no rank gain`, () => {
    const root = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    const arena = { rank: 1000, rivalry: {}, rivals: [
      { rank: 900, net: false, name: 'Đối thủ máy' },
      { rank: 800, net: true, name: 'Đối thủ mạng' }
    ] };
    const render = section(read(file), '  function paintPvp(root) {', '\n  function paintPve(root) {');
    runInNewContext(render + '\npaintPvp(root);', context({ root, P: { arena },
      normalizeRivalry: () => ({}), dayNow: () => 0, rivalPower: () => ({}), arenaRivalKey: () => '',
      arenaTeamAvatars: () => '', cost: () => 5
    }));
    assert.match(root.innerHTML, /Hạng đấu máy/);
    assert.match(root.innerHTML, /Đấu hạng online đang bảo trì/);
    const cards = [...root.innerHTML.matchAll(/<article[\s\S]*?<\/article>/g)].map(match => match[0]);
    assert.equal(cards.length, 2);
    assert.match(cards[0], /Thắng lên 100 hạng/);
    assert.match(cards[0], /Khiêu chiến/);
    assert.match(cards[1], /disabled>Bảo trì/);
    assert.doesNotMatch(cards[1], /Thắng lên/);
  });
}
