// Owner 22/12/2026: "ulti thì đứng yên thôi hiện tại đang bị bước đi tại chỗ nhìn vô lý e ạ chỉ đứng yên chỉ giáo ra trước còn bỏ
// frame bước đi nhé". During the ultimate Long Kỳ Lệnh Chủ's body only shows the standing / spear-pointing drawings
// (castHold.from .. castHold.frame), never the steps in place before them, and then holds the pointing frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../src/runtime/authored-hero.js', import.meta.url), 'utf8');
const hero = JSON.parse(readFileSync(new URL('../assets/characters/long-ky-lenh-chu/hero.json', import.meta.url), 'utf8'));
const meta = JSON.parse(readFileSync(new URL('../assets/characters/long-ky-lenh-chu/runtime-meta.json', import.meta.url), 'utf8'));

test('Long Ky ultimate body never shows the steps in place', () => {
  const ch = hero.battle.actions.ultimate.castHold;
  assert.ok(ch && ch.from >= 7, 'castHold starts past the stepping drawings (1-6)');
  const start = src.indexOf('function authoredBodyFrame'), end = src.indexOf('\n}', start) + 2;
  const ctx = vm.createContext({ Math, Number, performance: { now: () => 0 } });
  vm.runInContext(src.slice(start, end), ctx);
  const def = { battle: hero.battle, clips: { ultimate: meta.clips.ultimate, idle: meta.clips.idle } };
  const seen = new Set();
  for (let t = 0; t <= 8000; t += 20) seen.add(ctx.authoredBodyFrame(def, { kind: 'ultimate' }, t));
  assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({ length: ch.frame - ch.from + 1 }, (_, i) => ch.from + i));
  assert.equal(ctx.authoredBodyFrame(def, { kind: 'ultimate' }, 8000), ch.frame, 'holds the spear-pointing frame to the end');
});
