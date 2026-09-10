import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const battle = readFileSync(new URL('../battle.html', import.meta.url), 'utf8');

test('L12-B1: loading copy tells the player combat is starting, not a formation/engine lab', () => {
  assert.match(index, /Đang vào trận/);
  assert.match(index, /Đội hình vừa bày sẽ ra sân ngay/);
  assert.doesNotMatch(index, /chỉ thay engine chiến đấu/);
});

test('L12-B2: iframe load hides the veil even when contentDocument is unavailable', () => {
  assert.match(index, /function markBattleDocumentLoaded\(\) \{\s*if \(!activeBattle\) return;/);
  assert.doesNotMatch(index, /function markBattleDocumentLoaded\(\) \{\s*if \(!activeBattle \|\| !frame\.contentDocument\) return;/);
});

test('L12-B3: embedded battle URL forces autostart and a retreat control while loading', () => {
  assert.match(index, /battle\.html\?embedded=1&session=\$\{encodeURIComponent\(sessionId\)}&autostart=1/);
  assert.match(index, /#hvBattleOverlay\.is-loading \.hv-battle-exit\{display:block/);
  assert.match(index, /overlay\.classList\.add\("is-open", "is-loading"\)/);
});

test('L12-B4: embedded battle.html starts combat and reports the URL session even if config parse fails', () => {
  assert.match(battle, /if \(EMBED_CONFIG\.autoStart \|\| EMBEDDED\) setTimeout\(beginBattle, 250\);/);
  assert.match(battle, /sessionId: EMBED_CONFIG\.sessionId \|\| new URLSearchParams\(location\.search\)\.get\("session"\) \|\| ""/);
});
