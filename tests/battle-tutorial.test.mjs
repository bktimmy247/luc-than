import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { patchBattleTutorial, patchBattleShellUrl } from '../scripts/battle-tutorial-v1.mjs';

const root = process.cwd();
const read = (p) => readFileSync(join(root, p), 'utf8');

test('battle-tutorial: module is a plain IIFE (no import/export)', () => {
  const source = read('src/runtime/battle-tutorial-v1.js');
  assert.equal(/^\s*(?:import|export)\s/m.test(source), false);
  assert.equal(source.includes('</script'), false);
  assert.match(source, /window\.__hvBattleTutorial\s*=/);
  assert.match(source, /hv\.battleTutorial\.v1/);
});

test('battle-tutorial: five ordered coach-mark steps', () => {
  const source = read('src/runtime/battle-tutorial-v1.js');
  const ids = [...source.matchAll(/id: "(formation|objective|skills|controls|ready)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['formation', 'objective', 'skills', 'controls', 'ready']);
});

test('battle-tutorial: dist/battle.html gates both beginBattle call sites', () => {
  const html = read('dist/battle.html');
  assert.ok(html.includes('id="hv-battle-tutorial"'), 'script block must be injected');
  assert.equal(html.includes('id="hv-battle-tutorial"'), true);

  // AutoStart path: phải báo battle-ready trước khi mở hướng dẫn, nếu không tấm phủ
  // "Đang vào trận…" của index.html che mất hướng dẫn.
  assert.ok(
    html.includes('if (__hvTut && __hvTut.wanted && __hvTut.wanted()) { __hvNotifyBattleReady(); __hvTut.show(beginBattle); return; }'),
    'autoStart gate missing'
  );
  // Đường bấm nút "Vào trận" (battle.html mở trực tiếp)
  assert.ok(
    html.includes('dom.startButton.addEventListener("click", function () {'),
    'start button gate missing'
  );
  // Không còn chỗ nào gọi beginBattle trần ngay sau khi dựng HUD mà bỏ qua cổng
  assert.equal(html.includes('if (EMBED_CONFIG.autoStart || EMBEDDED) setTimeout(beginBattle, 250);'), false);
});

test('battle-tutorial: index passes ?tutorial=1 once and stores the flag', () => {
  const html = read('dist/index.html');
  assert.ok(html.includes('hv-battle-tutorial: first battle'), 'shell marker missing');
  assert.ok(html.includes('${tutorialSuffix}'), 'url suffix missing');
  assert.ok(html.includes('P.battleTutorial.seen === false'), 'first battle test missing');
  assert.ok(html.includes('battle-tutorial-done'), 'completion handler missing');

  const src = read('index.html');
  assert.ok(src.includes('battleTutorial:{seen:false}'), 'fresh profile must opt in');
  assert.ok(src.includes('if(!p.battleTutorial) p.battleTutorial={seen:true};'), 'old saves must opt out');
});

test('battle-tutorial: patch is idempotent and refuses to guess', () => {
  const html = read('dist/battle.html');
  assert.equal(patchBattleTutorial(html), html, 'second run must be a no-op');

  assert.throws(() => patchBattleTutorial('<html><body></body></html>'), /autoStart|beginBattle/);

  const index = read('dist/index.html');
  assert.equal(patchBattleShellUrl(index), index, 'second index run must be a no-op');
});
