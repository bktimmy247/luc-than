import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src/ui/boot-loader.js'), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
const pick = name => src.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`))[0];

test('Màn tải: atlas có bản trận đấu thì chờ bản trận đấu, idle giữ cả bản gốc cho Sảnh', () => {
  for (const [ua, want] of [['Mozilla/5.0 (X11; Linux x86_64)', 'ready-v1'], ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 'ready-mobile-v1']]) {
    const ctx = { window: { navigator: { userAgent: ua, platform: 'x', maxTouchPoints: 0 } } };
    vm.runInNewContext(pick('battleSet') + '; globalThis.battleSet = battleSet;', ctx);
    const b = 'assets/characters/linh-dong/';
    const ready = { [b + 'idle-atlas.webp']: { desktop: b + 'ready-v1/idle-atlas.webp', mobile: b + 'ready-mobile-v1/idle-atlas.webp' },
      [b + 'basic-atlas.webp']: { desktop: b + 'ready-v1/basic-atlas.webp', mobile: b + 'ready-mobile-v1/basic-atlas.webp' } };
    assert.deepEqual(plain(ctx.battleSet([b + 'idle-atlas.webp', b + 'basic-atlas.webp', b + 'hit.webp'], ready)),
      [b + want + '/idle-atlas.webp', b + 'idle-atlas.webp', b + want + '/basic-atlas.webp', b + 'hit.webp']);
  }
});

test('Màn tải: chỉ chờ đội hình đang ra trận (tối đa 6), không có đội thì lấy tướng đầu', () => {
  const ctx = { P: { squad: [{ id: 'a' }, { id: 'x' }, { id: 'b' }, { id: 'a' }, { id: 'c' }, { id: 'd' }, { id: 'e' }, { id: 'f' }, { id: 'g' }] } };
  vm.runInNewContext(pick('squadIds') + '; globalThis.squadIds = squadIds;', ctx);
  assert.deepEqual(plain(ctx.squadIds(['a', 'b', 'c', 'd', 'e', 'f', 'g'])), ['a', 'b', 'c', 'd', 'e', 'f']);
  ctx.P.squad = [];
  assert.deepEqual(plain(ctx.squadIds(['k', 'l'])), ['k']);
});

test('Màn tải: tướng còn lại chỉ tải ngầm sau khi vào Sảnh, dừng khi đang đánh trận', () => {
  assert.match(src, /el\.remove\(\); scheduleDeferredUI\(\); scheduleBattleWarmup\(profile, warmup, critical\);/);
  assert.match(src, /#hvBattleOverlay\.is-open/);
  assert.match(src, /fetchPriority = 'low'/);
  assert.match(src, /bootAll/, 'còn đường tải hết như cũ bằng ?bootAll=1');
  const fold = readFileSync(join(root, 'src/ui/folded/team-3d-v1-body.html'), 'utf8');
  assert.ok(fold.includes(src), 'bản gập team-3d-v1-body.html giống boot-loader.js');
  assert.ok(fold.includes(readFileSync(join(root, 'src/ui/team-idle.js'), 'utf8')), 'bản gập giống team-idle.js');
});

test('Idle không vẽ lại khi khung hình chưa đổi', () => {
  const idle = readFileSync(join(root, 'src/ui/team-idle.js'), 'utf8');
  assert.match(idle, /if \(f !== paintedFrame && !g\.isContextLost\?\.\(\) && pg\.im\.complete/);
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(html, /if\(frame!==drawnFrame&&image\.complete&&image\.naturalWidth\)\{drawnFrame=frame;/);
});
