import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const builtHtml = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');

test('campaign opens the Giang Ho Do map and no longer paints the old mission card', () => {
  assert.doesNotMatch(html, /continuous-mission-card/);
  assert.doesNotMatch(html, /TI\u1ebeP T\u1ee4C CHINH CHI\u1ebeN/);
  assert.doesNotMatch(html, /id="chList"/);
  assert.match(html, /function renderCampaign\(\)\{ if\(typeof window!=='undefined'&&window\.HonVietCampMap/);
  assert.match(builtHtml, /HonVietCampMap/);
});

test('Victory choice gates campaign continuation after a win', () => {
  assert.match(builtHtml, /const nextStage=Math\.max\(Number\(P\.campaignStages\[idx\]\)\|\|0,stageIndex\+1\)/);
  assert.match(builtHtml, /P\.campaignStages\[idx\]=nextStage/);
  assert.match(builtHtml, /if\(resultAction==="next"\) setTimeout\(\(\)=>startChapter\(idx,\{continuing:true\}\),360\); else navTo\("campaign"\);/);
  assert.match(builtHtml, /endChapter\(\{referenceLoop:true,autoContinue:resultAction==="next"\}\)/);
});

test('campaign retains independent battles and the 15-round rule', () => {
  assert.match(html, /ST\.mode==='campaign'\) return \{type:'challenge',maxRounds:15\}/);
  assert.match(html, /tối đa 15 hiệp/);
  assert.match(html, /Không có wave hay quân tiếp viện tự động/);
});

test('loss stops the chain and exposes recovery routes', () => {
  assert.match(html, /if\(!win\)\{ navTo\('campaign'\)/);
  assert.match(html, /navTo\('campaign'\); toast\('Ch\u01b0a v\u01b0\u1ee3t qua · có thể thử lại hoặc chỉnh đội hình\.'\)/);
});


test('top-level mobile battle return follows Xác nhận versus Ải sau', () => {
  const start = builtHtml.indexOf('  async function consumeBattleReturn() {');
  const end = builtHtml.indexOf('\n})();', start);
  assert.ok(start >= 0 && end > start, 'battle-return bridge must exist');
  const bridge = builtHtml.slice(start, end);
  assert.match(bridge, /if \(payload\.resultAction === "next"\) setTimeout\(\(\) => startChapter\(idx, \{ continuing: true \}\), 360\);/);
  assert.match(bridge, /else navTo\("campaign"\);/);
  assert.match(bridge, /endChapter\(\{ referenceLoop: true, autoContinue: payload\.resultAction === "next" \}\)/);
  assert.doesNotMatch(bridge, /đang tới nhiệm vụ kế tiếp/);
});
