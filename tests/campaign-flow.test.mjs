import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const battle = await readFile(new URL('../battle.html', import.meta.url), 'utf8');

test('campaign exposes one current mission instead of a chapter selector', () => {
  const activeOverride = html.slice(html.indexOf('<script id="v3238-reference-campaign-render">'));
  assert.match(html, /className='chrow continuous-mission-card'/);
  assert.match(html, /TIẾP TỤC CHINH CHIẾN/);
  assert.doesNotMatch(activeOverride, /DATA\.chapters\.forEach\(ch=>\{/);
});

test('victory presents distinct confirm and next-stage actions', () => {
  assert.match(battle, /function publishBattleResult\(resultAction="confirm"\)/);
  assert.match(battle, /resultAction: resultAction === "next" \? "next" : "confirm"/);
  assert.match(battle, /data-result-action="confirm"[\s\S]*continueFromBattleResult\("confirm"\)/);
  assert.match(battle, /data-result-action="next"[\s\S]*continueFromBattleResult\("next"\)/);
});

test('campaign advances only when Victory sends the next action', () => {
  assert.match(html, /runBattle\(battleId,\(win,payload=\{\}\)=>\{/);
  assert.match(html, /const resultAction=payload\?\.resultAction==="next"\?"next":"confirm"/);
  assert.match(html, /if\(resultAction==="next"\)\{/);
  assert.match(html, /navTo\('campaign'\)/);
  assert.match(html, /endChapter\(\{referenceLoop:true,autoContinue:resultAction==="next"\}\)/);
});

test('campaign retains independent battles and the 15-round rule', () => {
  assert.match(html, /ST\.mode==='campaign'\) return \{type:'challenge',maxRounds:15\}/);
  assert.match(html, /tối đa 15 hiệp/);
  assert.match(html, /Không có wave hay quân tiếp viện tự động/);
});

test('loss stops the chain and exposes recovery routes', () => {
  assert.match(html, /if\(!win\)\{ navTo\('campaign'\)/);
  assert.match(html, /Đổi đội hình/);
  assert.match(html, /Tăng lực chiến/);
});

test('top-level mobile battle return preserves the same explicit Victory choice', () => {
  const start = html.indexOf('(function consumeBattleReturn()');
  const end = html.indexOf('})();\n})();', start);
  assert.ok(start >= 0 && end > start, 'battle-return bridge must exist');
  const bridge = html.slice(start, end);
  assert.match(bridge, /activeBattle\.onEnd = function \(win, payload = \{\}\)/);
  assert.match(bridge, /const resultAction = payload\?\.resultAction === "next" \? "next" : "confirm"/);
  assert.match(bridge, /if \(resultAction === "next"\)/);
  assert.match(bridge, /navTo\("campaign"\)/);
  assert.match(bridge, /autoContinue: resultAction === "next"/);
});
